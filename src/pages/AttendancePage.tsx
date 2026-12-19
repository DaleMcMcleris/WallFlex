import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { AlertTriangle, CalendarCheck, Download, Save } from 'lucide-react';
import { useDb } from '@/contexts/DbContext';
import { useAuth } from '@/contexts/AuthContext';
import { saveClassAttendance } from '@/lib/db/store';
import { generateTablePDF } from '@/lib/exports';
import { todayISO } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input, Select } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { PageHeader, Table, TableBody, TableCell, TableHead, TableHeader, TableRow, TableWrapper } from '@/components/ui/table';
import type { AttendanceStatus } from '@/types/database';

export function AttendancePage() {
  const { db, school, currentAcademicYear, currentTerm } = useDb();
  const { user, hasRole } = useAuth();
  const canMark = hasRole('school_admin', 'teacher');

  const [classId, setClassId] = useState(db.classes[4]?.id ?? db.classes[0]?.id ?? '');
  const [date, setDate] = useState('2026-10-15');
  const [draft, setDraft] = useState<Record<string, { status: AttendanceStatus; reason: string }>>({});

  const classLearners = useMemo(
    () => db.learners.filter((l) => l.current_class_id === classId && l.enrollment_status === 'active'),
    [db.learners, classId],
  );

  useEffect(() => {
    const next: Record<string, { status: AttendanceStatus; reason: string }> = {};
    classLearners.forEach((l) => {
      const existing = db.attendance.find((a) => a.learner_id === l.id && a.attendance_date === date);
      next[l.id] = { status: existing?.status ?? 'present', reason: existing?.reason ?? '' };
    });
    setDraft(next);
  }, [classLearners, db.attendance, date]);

  // Repeated absences monitor (>= 2 absences)
  const repeatedAbsences = useMemo(() => {
    return db.learners
      .filter((l) => l.enrollment_status === 'active')
      .map((l) => {
        const absences = db.attendance.filter((a) => a.learner_id === l.id && a.status === 'absent').length;
        return { learner: l, absences };
      })
      .filter((r) => r.absences >= 2)
      .sort((a, b) => b.absences - a.absences);
  }, [db.learners, db.attendance]);

  const handleSave = () => {
    if (!user || !currentAcademicYear) return;
    try {
      saveClassAttendance(
        user,
        classId,
        date,
        currentAcademicYear.id,
        currentTerm?.id ?? null,
        classLearners.map((l) => ({
          learner_id: l.id,
          status: draft[l.id]?.status ?? 'present',
          reason: draft[l.id]?.reason,
        })),
      );
      toast.success(`Saved attendance for ${classLearners.length} learners on ${date}`);
    } catch (e) {
      toast.error((e as Error).message);
    }
  };

  const handleExportDailyPDF = () => {
    const cls = db.classes.find((c) => c.id === classId);
    generateTablePDF(
      school,
      `Daily Attendance Register — ${cls?.name ?? ''}`,
      `Date: ${date}`,
      ['Admission No.', 'Learner', 'Status', 'Notes'],
      classLearners.map((l) => [
        l.admission_number,
        `${l.first_name} ${l.surname}`,
        (draft[l.id]?.status ?? 'present').toUpperCase(),
        draft[l.id]?.reason ?? '',
      ]),
      `Attendance_${cls?.name ?? 'Class'}_${date}`,
    );
    toast.success('Attendance PDF exported');
  };

  return (
    <div>
      <PageHeader
        title="Attendance Management"
        description="Daily class registers, late/excused tracking & repeated absence monitoring"
        actions={
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={handleExportDailyPDF}>
              <Download className="h-3.5 w-3.5" /> Export PDF
            </Button>
            {canMark && (
              <Button size="sm" onClick={handleSave}>
                <Save className="h-3.5 w-3.5" /> Save Register
              </Button>
            )}
          </div>
        }
      />

      <Tabs defaultValue="mark">
        <TabsList>
          <TabsTrigger value="mark"><CalendarCheck className="h-3.5 w-3.5" /> Daily Register</TabsTrigger>
          <TabsTrigger value="alerts"><AlertTriangle className="h-3.5 w-3.5" /> Repeated Absences ({repeatedAbsences.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="mark">
          <Card>
            <CardHeader className="flex-col sm:flex-row sm:items-center justify-between gap-3 space-y-0">
              <div className="flex flex-wrap items-center gap-2">
                <Select value={classId} onChange={(e) => setClassId(e.target.value)} className="w-52">
                  {db.classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </Select>
                <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="w-44" />
                <Button variant="ghost" size="sm" onClick={() => setDate(todayISO())}>Today</Button>
              </div>
              <div className="text-xs text-slate-500">
                Present: <strong className="text-emerald-700">{Object.values(draft).filter((v) => v.status === 'present').length}</strong> •{' '}
                Absent: <strong className="text-red-700">{Object.values(draft).filter((v) => v.status === 'absent').length}</strong> •{' '}
                Late: <strong className="text-amber-700">{Object.values(draft).filter((v) => v.status === 'late').length}</strong>
              </div>
            </CardHeader>
            <TableWrapper>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Adm No.</TableHead>
                    <TableHead>Learner</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Notes / Reason</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {classLearners.length === 0 ? (
                    <TableRow><TableCell colSpan={4} className="text-center text-xs text-slate-500 py-8">No learners in this class.</TableCell></TableRow>
                  ) : (
                    classLearners.map((l) => {
                      const entry = draft[l.id] ?? { status: 'present', reason: '' };
                      return (
                        <TableRow key={l.id}>
                          <TableCell className="font-mono text-xs">{l.admission_number}</TableCell>
                          <TableCell className="font-medium text-slate-900">
                            <Link to={`/learners/${l.id}`} className="hover:text-blue-600">{l.first_name} {l.surname}</Link>
                          </TableCell>
                          <TableCell>
                            <div className="inline-flex rounded-lg bg-slate-100 p-0.5 gap-0.5">
                              {(['present', 'absent', 'late', 'excused'] as AttendanceStatus[]).map((st) => (
                                <button
                                  key={st}
                                  type="button"
                                  disabled={!canMark}
                                  onClick={() => setDraft((prev) => ({ ...prev, [l.id]: { ...entry, status: st } }))}
                                  className={`px-2.5 py-1 text-[11px] font-medium capitalize rounded-md transition-colors cursor-pointer ${
                                    entry.status === st
                                      ? st === 'present'
                                        ? 'bg-emerald-600 text-white'
                                        : st === 'absent'
                                        ? 'bg-red-600 text-white'
                                        : st === 'late'
                                        ? 'bg-amber-500 text-white'
                                        : 'bg-blue-600 text-white'
                                      : 'text-slate-600 hover:bg-white'
                                  }`}
                                >
                                  {st}
                                </button>
                              ))}
                            </div>
                          </TableCell>
                          <TableCell>
                            <Input
                              disabled={!canMark}
                              value={entry.reason}
                              placeholder="Optional reason..."
                              onChange={(e) => setDraft((prev) => ({ ...prev, [l.id]: { ...entry, reason: e.target.value } }))}
                              className="h-8 text-xs"
                            />
                          </TableCell>
                        </TableRow>
                      );
                    })
                  )}
                </TableBody>
              </Table>
            </TableWrapper>
          </Card>
        </TabsContent>

        <TabsContent value="alerts">
          <Card>
            <CardHeader>
              <CardTitle>Learners with Repeated Absences</CardTitle>
              <CardDescription>Learners recorded absent 2 or more times for follow-up</CardDescription>
            </CardHeader>
            <TableWrapper>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Admission No.</TableHead>
                    <TableHead>Learner</TableHead>
                    <TableHead>Class</TableHead>
                    <TableHead className="text-center">Absent Days</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {repeatedAbsences.length === 0 ? (
                    <TableRow><TableCell colSpan={4} className="text-center text-xs text-slate-500 py-8">No repeated absences detected.</TableCell></TableRow>
                  ) : (
                    repeatedAbsences.map(({ learner, absences }) => {
                      const cls = db.classes.find((c) => c.id === learner.current_class_id);
                      return (
                        <TableRow key={learner.id}>
                          <TableCell className="font-mono text-xs">{learner.admission_number}</TableCell>
                          <TableCell><Link to={`/learners/${learner.id}`} className="font-medium hover:text-blue-600">{learner.first_name} {learner.surname}</Link></TableCell>
                          <TableCell className="text-xs">{cls?.name}</TableCell>
                          <TableCell className="text-center"><Badge variant="red">{absences} absences</Badge></TableCell>
                        </TableRow>
                      );
                    })
                  )}
                </TableBody>
              </Table>
            </TableWrapper>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
