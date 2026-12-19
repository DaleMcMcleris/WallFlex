import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { Download, Plus, Printer, School } from 'lucide-react';
import { useDb } from '@/contexts/DbContext';
import { useAuth } from '@/contexts/AuthContext';
import { createAcademicYear, createClass, createGrade, createTeacher, createTerm } from '@/lib/db/store';
import { computeLearnerFeeAccount, getLearnerRegisteredSubjectCount } from '@/lib/db/calculations';
import { generateTablePDF } from '@/lib/exports';
import { formatCurrency, STAGE_LABELS } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input, Label, Select } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { PageHeader, Table, TableBody, TableCell, TableHead, TableHeader, TableRow, TableWrapper } from '@/components/ui/table';
import type { StageLevel } from '@/types/database';

export function ClassesPage() {
  const { db, school, currentAcademicYear, selectedYearId } = useDb();
  const { user, hasRole } = useAuth();
  const isAdmin = hasRole('school_admin');

  const [selectedClassId, setSelectedClassId] = useState(db.classes[4]?.id ?? db.classes[0]?.id ?? '');
  const [gradeModal, setGradeModal] = useState(false);
  const [classModal, setClassModal] = useState(false);
  const [yearModal, setYearModal] = useState(false);
  const [termModal, setTermModal] = useState(false);
  const [teacherModal, setTeacherModal] = useState(false);

  // Forms state
  const [gName, setGName] = useState('');
  const [gCode, setGCode] = useState('');
  const [gStage, setGStage] = useState<StageLevel>('lower_secondary');
  const [gMin, setGMin] = useState('6');
  const [gMax, setGMax] = useState('10');

  const [cName, setCName] = useState('');
  const [cStream, setCStream] = useState('');
  const [cGrade, setCGrade] = useState(db.grades[0]?.id ?? '');
  const [cTeacher, setCTeacher] = useState('');
  const [cCap, setCCap] = useState('38');
  const [cRoom, setCRoom] = useState('');

  const [yName, setYName] = useState('');
  const [yStart, setYStart] = useState('2027-01-12');
  const [yEnd, setYEnd] = useState('2027-12-03');

  const [tName, setTName] = useState('Term 1');
  const [tNum, setTNum] = useState('1');
  const [tStart, setTStart] = useState('2027-01-12');
  const [tEnd, setTEnd] = useState('2027-04-02');

  const [empNo, setEmpNo] = useState('');
  const [tfn, setTfn] = useState('');
  const [tsn, setTsn] = useState('');
  const [tSpec, setTSpec] = useState('');
  const [tPhone, setTPhone] = useState('');

  const selectedClass = db.classes.find((c) => c.id === selectedClassId);
  const classLearners = db.learners.filter(
    (l) => l.current_class_id === selectedClassId && l.enrollment_status === 'active',
  );

  const exportRegisterPDF = () => {
    if (!selectedClass) return;
    const rows = classLearners.map((l) => {
      const subIds = db.learner_subjects
        .filter((ls) => ls.learner_id === l.id && ls.status === 'registered')
        .map((ls) => db.subjects.find((s) => s.id === ls.subject_id)?.name ?? '');
      const acct = computeLearnerFeeAccount(db, l.id);
      const statusText =
        acct.by_currency.USD.outstanding_balance > 0 || acct.by_currency.ZWG.outstanding_balance > 0
          ? `Owing (${formatCurrency(acct.by_currency.USD.outstanding_balance, 'USD')})`
          : 'Settled';
      return [
        l.admission_number,
        `${l.first_name} ${l.surname}`,
        l.gender,
        subIds.join(', '),
        subIds.length,
        statusText,
        l.enrollment_status,
      ];
    });
    generateTablePDF(
      school,
      `Class Register — ${selectedClass.name}`,
      `${classLearners.length} active learners`,
      ['Adm No.', 'Learner Name', 'Gender', 'Registered Subjects', 'Count', 'Fee Status', 'Status'],
      rows,
      `Class_Register_${selectedClass.name.replace(/\s+/g, '_')}`,
    );
    toast.success('Class register PDF downloaded');
  };

  return (
    <div>
      <PageHeader
        title="Grades, Classes & Teachers"
        description="Configurable academic structure supporting ECD, Primary, and Forms 1–6"
        actions={
          isAdmin ? (
            <>
              <Button variant="outline" size="sm" onClick={() => setGradeModal(true)}>
                <Plus className="h-3.5 w-3.5" /> Grade / Form
              </Button>
              <Button size="sm" onClick={() => setClassModal(true)}>
                <Plus className="h-3.5 w-3.5" /> Class / Stream
              </Button>
            </>
          ) : undefined
        }
      />

      <Tabs defaultValue="register">
        <TabsList>
          <TabsTrigger value="register">Class Register</TabsTrigger>
          <TabsTrigger value="classes">All Classes ({db.classes.length})</TabsTrigger>
          <TabsTrigger value="grades">Grades / Forms ({db.grades.length})</TabsTrigger>
          <TabsTrigger value="teachers">Teachers ({db.teachers.length})</TabsTrigger>
          <TabsTrigger value="calendar">Academic Years &amp; Terms</TabsTrigger>
        </TabsList>

        {/* CLASS REGISTER */}
        <TabsContent value="register">
          <Card>
            <CardHeader className="flex-col sm:flex-row sm:items-center justify-between gap-3 space-y-0">
              <div className="flex items-center gap-3">
                <Select
                  value={selectedClassId}
                  onChange={(e) => setSelectedClassId(e.target.value)}
                  className="w-56"
                  aria-label="Select class register"
                >
                  {db.classes.map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </Select>
                <span className="text-xs text-slate-500">
                  {classLearners.length} / {selectedClass?.capacity ?? 0} learners
                </span>
              </div>
              <div className="flex gap-2 no-print">
                <Button variant="outline" size="sm" onClick={() => window.print()}>
                  <Printer className="h-3.5 w-3.5" /> Print
                </Button>
                <Button size="sm" onClick={exportRegisterPDF}>
                  <Download className="h-3.5 w-3.5" /> Export PDF
                </Button>
              </div>
            </CardHeader>
            <TableWrapper>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Admission No.</TableHead>
                    <TableHead>Learner Name</TableHead>
                    <TableHead>Gender</TableHead>
                    <TableHead>Registered Subjects</TableHead>
                    <TableHead className="text-center">Count</TableHead>
                    <TableHead>Fee Status</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {classLearners.length === 0 ? (
                    <TableRow><TableCell colSpan={7} className="text-center text-xs text-slate-500 py-8">No learners assigned to this class.</TableCell></TableRow>
                  ) : (
                    classLearners.map((l) => {
                      const regs = db.learner_subjects.filter(
                        (ls) => ls.learner_id === l.id && ls.status === 'registered' && (!selectedYearId || ls.academic_year_id === selectedYearId),
                      );
                      const names = regs.map((r) => db.subjects.find((s) => s.id === r.subject_id)?.name).filter(Boolean);
                      const acct = computeLearnerFeeAccount(db, l.id);
                      const owing = acct.by_currency.USD.outstanding_balance > 0 || acct.by_currency.ZWG.outstanding_balance > 0;
                      return (
                        <TableRow key={l.id}>
                          <TableCell className="font-mono text-xs">{l.admission_number}</TableCell>
                          <TableCell>
                            <Link to={`/learners/${l.id}`} className="font-medium text-slate-900 hover:text-blue-600">
                              {l.first_name} {l.surname}
                            </Link>
                          </TableCell>
                          <TableCell className="capitalize text-xs">{l.gender}</TableCell>
                          <TableCell className="text-xs text-slate-600 max-w-xs truncate" title={names.join(', ')}>
                            {names.join(', ') || 'None'}
                          </TableCell>
                          <TableCell className="text-center">
                            <Badge variant="blue">{regs.length}</Badge>
                          </TableCell>
                          <TableCell>
                            <Badge variant={owing ? 'amber' : 'green'}>
                              {owing ? 'Balance Owing' : 'Settled'}
                            </Badge>
                          </TableCell>
                          <TableCell><Badge variant="green" className="capitalize">{l.enrollment_status}</Badge></TableCell>
                        </TableRow>
                      );
                    })
                  )}
                </TableBody>
              </Table>
            </TableWrapper>
          </Card>
        </TabsContent>

        {/* ALL CLASSES */}
        <TabsContent value="classes">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {db.classes.map((c) => {
              const grade = db.grades.find((g) => g.id === c.grade_id);
              const teacher = db.teachers.find((t) => t.id === c.class_teacher_id);
              const count = db.learners.filter((l) => l.current_class_id === c.id && l.enrollment_status === 'active').length;
              return (
                <Card key={c.id}>
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <CardTitle className="flex items-center gap-2"><School className="h-4 w-4 text-blue-600" />{c.name}</CardTitle>
                      <Badge variant="blue">{grade?.name}</Badge>
                    </div>
                    <CardDescription>Room: {c.room ?? '—'} • Stream: {c.stream ?? 'Default'}</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-3 text-xs">
                    <div className="flex justify-between"><span className="text-slate-500">Class Teacher</span><span className="font-medium text-slate-900">{teacher ? `${teacher.first_name} ${teacher.surname}` : 'Unassigned'}</span></div>
                    <div className="flex justify-between"><span className="text-slate-500">Enrolled / Capacity</span><span className="font-semibold tabular-nums">{count} / {c.capacity}</span></div>
                    <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                      <div className="h-full bg-blue-600" style={{ width: `${Math.min(100, (count / c.capacity) * 100)}%` }} />
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </TabsContent>

        {/* GRADES / FORMS */}
        <TabsContent value="grades">
          <Card>
            <TableWrapper>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Code</TableHead>
                    <TableHead>Grade / Form</TableHead>
                    <TableHead>Stage</TableHead>
                    <TableHead>Expected Subjects</TableHead>
                    <TableHead className="text-center">Active Learners</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {db.grades
                    .slice()
                    .sort((a, b) => a.sort_order - b.sort_order)
                    .map((g) => (
                      <TableRow key={g.id}>
                        <TableCell className="font-mono text-xs">{g.code}</TableCell>
                        <TableCell className="font-medium text-slate-900">{g.name}</TableCell>
                        <TableCell><Badge variant="default">{STAGE_LABELS[g.stage]}</Badge></TableCell>
                        <TableCell className="text-xs text-slate-600">{g.min_subjects} – {g.max_subjects} subjects</TableCell>
                        <TableCell className="text-center font-semibold tabular-nums">
                          {db.learners.filter((l) => l.current_grade_id === g.id && l.enrollment_status === 'active').length}
                        </TableCell>
                      </TableRow>
                    ))}
                </TableBody>
              </Table>
            </TableWrapper>
          </Card>
        </TabsContent>

        {/* TEACHERS */}
        <TabsContent value="teachers">
          <Card>
            <CardHeader className="flex-row items-center justify-between space-y-0">
              <CardTitle>Teaching Staff</CardTitle>
              {isAdmin && (
                <Button size="sm" onClick={() => setTeacherModal(true)}>
                  <Plus className="h-3.5 w-3.5" /> Add Teacher
                </Button>
              )}
            </CardHeader>
            <TableWrapper>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Emp No.</TableHead>
                    <TableHead>Name</TableHead>
                    <TableHead>Specialization</TableHead>
                    <TableHead>Phone</TableHead>
                    <TableHead>Qualification</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {db.teachers.map((t) => (
                    <TableRow key={t.id}>
                      <TableCell className="font-mono text-xs">{t.employee_number}</TableCell>
                      <TableCell className="font-medium text-slate-900">{t.first_name} {t.surname}</TableCell>
                      <TableCell className="text-xs text-slate-600">{t.specialization ?? '—'}</TableCell>
                      <TableCell className="text-xs">{t.phone ?? '—'}</TableCell>
                      <TableCell className="text-xs text-slate-500">{t.qualification ?? '—'}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableWrapper>
          </Card>
        </TabsContent>

        {/* ACADEMIC YEARS & TERMS */}
        <TabsContent value="calendar" className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Card>
            <CardHeader className="flex-row items-center justify-between space-y-0">
              <CardTitle>Academic Years</CardTitle>
              {isAdmin && <Button variant="outline" size="sm" onClick={() => setYearModal(true)}><Plus className="h-3.5 w-3.5" /> Add Year</Button>}
            </CardHeader>
            <CardContent className="space-y-2">
              {db.academic_years.map((y) => (
                <div key={y.id} className="flex items-center justify-between rounded-lg border border-slate-100 p-3 text-xs">
                  <div>
                    <div className="font-semibold text-slate-900">{y.name}</div>
                    <div className="text-slate-500">{y.start_date} → {y.end_date}</div>
                  </div>
                  {y.is_current && <Badge variant="green">Current</Badge>}
                </div>
              ))}
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex-row items-center justify-between space-y-0">
              <CardTitle>Terms</CardTitle>
              {isAdmin && <Button variant="outline" size="sm" onClick={() => setTermModal(true)}><Plus className="h-3.5 w-3.5" /> Add Term</Button>}
            </CardHeader>
            <CardContent className="space-y-2">
              {db.terms.map((t) => (
                <div key={t.id} className="flex items-center justify-between rounded-lg border border-slate-100 p-3 text-xs">
                  <div>
                    <div className="font-semibold text-slate-900">{t.name}</div>
                    <div className="text-slate-500">{t.start_date} → {t.end_date}</div>
                  </div>
                  {t.is_current && <Badge variant="green">Current</Badge>}
                </div>
              ))}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Modals */}
      <Dialog open={gradeModal} onOpenChange={setGradeModal}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>Add Grade / Form</DialogTitle></DialogHeader>
          <DialogBody className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1"><Label>Name</Label><Input value={gName} onChange={(e) => setGName(e.target.value)} placeholder="e.g. Form 2" /></div>
              <div className="space-y-1"><Label>Code</Label><Input value={gCode} onChange={(e) => setGCode(e.target.value)} placeholder="F2" /></div>
            </div>
            <div className="space-y-1">
              <Label>School Stage</Label>
              <Select value={gStage} onChange={(e) => setGStage(e.target.value as StageLevel)}>
                {Object.entries(STAGE_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1"><Label>Min Subjects</Label><Input type="number" value={gMin} onChange={(e) => setGMin(e.target.value)} /></div>
              <div className="space-y-1"><Label>Max Subjects</Label><Input type="number" value={gMax} onChange={(e) => setGMax(e.target.value)} /></div>
            </div>
          </DialogBody>
          <DialogFooter>
            <Button variant="outline" onClick={() => setGradeModal(false)}>Cancel</Button>
            <Button onClick={() => {
              if (!user || !gName || !gCode) return;
              try {
                createGrade(user, { name: gName, code: gCode, stage: gStage, sort_order: db.grades.length + 1, min_subjects: Number(gMin), max_subjects: Number(gMax), is_active: true });
                toast.success(`Added ${gName}`);
                setGName(''); setGCode(''); setGradeModal(false);
              } catch (e) { toast.error((e as Error).message); }
            }}>Save Grade</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={classModal} onOpenChange={setClassModal}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>Create Class / Stream</DialogTitle></DialogHeader>
          <DialogBody className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1"><Label>Class Name</Label><Input value={cName} onChange={(e) => setCName(e.target.value)} placeholder="Form 3C" /></div>
              <div className="space-y-1"><Label>Stream</Label><Input value={cStream} onChange={(e) => setCStream(e.target.value)} placeholder="C / East" /></div>
            </div>
            <div className="space-y-1">
              <Label>Grade / Form</Label>
              <Select value={cGrade} onChange={(e) => setCGrade(e.target.value)}>
                {db.grades.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1"><Label>Capacity</Label><Input type="number" value={cCap} onChange={(e) => setCCap(e.target.value)} /></div>
              <div className="space-y-1"><Label>Room</Label><Input value={cRoom} onChange={(e) => setCRoom(e.target.value)} placeholder="S203" /></div>
            </div>
            <div className="space-y-1">
              <Label>Class Teacher</Label>
              <Select value={cTeacher} onChange={(e) => setCTeacher(e.target.value)}>
                <option value="">Unassigned</option>
                {db.teachers.map((t) => <option key={t.id} value={t.id}>{t.first_name} {t.surname}</option>)}
              </Select>
            </div>
          </DialogBody>
          <DialogFooter>
            <Button variant="outline" onClick={() => setClassModal(false)}>Cancel</Button>
            <Button onClick={() => {
              if (!user || !cName || !currentAcademicYear) return;
              try {
                createClass(user, { academic_year_id: currentAcademicYear.id, grade_id: cGrade, name: cName, stream: cStream, room: cRoom, capacity: Number(cCap), class_teacher_id: cTeacher || null, is_active: true });
                toast.success(`Created class ${cName}`);
                setCName(''); setClassModal(false);
              } catch (e) { toast.error((e as Error).message); }
            }}>Save Class</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={teacherModal} onOpenChange={setTeacherModal}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>Add Teacher</DialogTitle></DialogHeader>
          <DialogBody className="space-y-3">
            <div className="space-y-1"><Label>Employee Number</Label><Input value={empNo} onChange={(e) => setEmpNo(e.target.value)} placeholder="EMP-007" /></div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1"><Label>First Name</Label><Input value={tfn} onChange={(e) => setTfn(e.target.value)} /></div>
              <div className="space-y-1"><Label>Surname</Label><Input value={tsn} onChange={(e) => setTsn(e.target.value)} /></div>
            </div>
            <div className="space-y-1"><Label>Specialization</Label><Input value={tSpec} onChange={(e) => setTSpec(e.target.value)} /></div>
            <div className="space-y-1"><Label>Phone</Label><Input value={tPhone} onChange={(e) => setTPhone(e.target.value)} /></div>
          </DialogBody>
          <DialogFooter>
            <Button variant="outline" onClick={() => setTeacherModal(false)}>Cancel</Button>
            <Button onClick={() => {
              if (!user || !tfn || !tsn || !empNo) return;
              createTeacher(user, { employee_number: empNo, first_name: tfn, surname: tsn, specialization: tSpec, phone: tPhone, is_active: true });
              toast.success('Teacher added');
              setTeacherModal(false);
            }}>Save Teacher</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={yearModal} onOpenChange={setYearModal}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle>Add Academic Year</DialogTitle></DialogHeader>
          <DialogBody className="space-y-3">
            <div className="space-y-1"><Label>Name</Label><Input value={yName} onChange={(e) => setYName(e.target.value)} placeholder="2027 Academic Year" /></div>
            <div className="space-y-1"><Label>Start Date</Label><Input type="date" value={yStart} onChange={(e) => setYStart(e.target.value)} /></div>
            <div className="space-y-1"><Label>End Date</Label><Input type="date" value={yEnd} onChange={(e) => setYEnd(e.target.value)} /></div>
          </DialogBody>
          <DialogFooter>
            <Button variant="outline" onClick={() => setYearModal(false)}>Cancel</Button>
            <Button onClick={() => {
              if (!user || !yName) return;
              createAcademicYear(user, { name: yName, start_date: yStart, end_date: yEnd, is_current: false });
              toast.success(`Added ${yName}`); setYearModal(false);
            }}>Save Year</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={termModal} onOpenChange={setTermModal}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle>Add Term</DialogTitle></DialogHeader>
          <DialogBody className="space-y-3">
            <div className="space-y-1"><Label>Term Name</Label><Input value={tName} onChange={(e) => setTName(e.target.value)} /></div>
            <div className="space-y-1"><Label>Term Number</Label><Input type="number" value={tNum} onChange={(e) => setTNum(e.target.value)} /></div>
            <div className="space-y-1"><Label>Start Date</Label><Input type="date" value={tStart} onChange={(e) => setTStart(e.target.value)} /></div>
            <div className="space-y-1"><Label>End Date</Label><Input type="date" value={tEnd} onChange={(e) => setTEnd(e.target.value)} /></div>
          </DialogBody>
          <DialogFooter>
            <Button variant="outline" onClick={() => setTermModal(false)}>Cancel</Button>
            <Button onClick={() => {
              if (!user || !currentAcademicYear) return;
              createTerm(user, { academic_year_id: currentAcademicYear.id, name: tName, term_number: Number(tNum), start_date: tStart, end_date: tEnd, is_current: false });
              toast.success(`Added ${tName}`); setTermModal(false);
            }}>Save Term</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
