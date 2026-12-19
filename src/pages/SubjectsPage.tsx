import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { AlertTriangle, BookOpen, Plus } from 'lucide-react';
import { useDb } from '@/contexts/DbContext';
import { useAuth } from '@/contexts/AuthContext';
import {
  assignTeacherSubject,
  createOrUpdateSubject,
  registerLearnerSubject,
  toggleGradeSubject,
} from '@/lib/db/store';
import { getLearnerRegisteredSubjectCount } from '@/lib/db/calculations';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input, Label, Select } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { PageHeader, Table, TableBody, TableCell, TableHead, TableHeader, TableRow, TableWrapper } from '@/components/ui/table';

export function SubjectsPage() {
  const { db, currentAcademicYear, currentTerm, selectedYearId } = useDb();
  const { user, hasRole } = useAuth();
  const isAdmin = hasRole('school_admin');
  const yearId = selectedYearId || currentAcademicYear?.id || '';

  const [subModal, setSubModal] = useState(false);
  const [sCode, setSCode] = useState('');
  const [sName, setSName] = useState('');
  const [sCat, setSCat] = useState('Core');
  const [sPrac, setSPrac] = useState(false);

  const [selectedGradeId, setSelectedGradeId] = useState('g-f3');
  const [regLearnerId, setRegLearnerId] = useState('');
  const [regSubjectId, setRegSubjectId] = useState('');

  const [tAssignTeacher, setTAssignTeacher] = useState('');
  const [tAssignSub, setTAssignSub] = useState('');
  const [tAssignClass, setTAssignClass] = useState('');

  // Learners with fewer or more subjects than grade min/max
  const exceptions = useMemo(() => {
    return db.learners
      .filter((l) => l.enrollment_status === 'active')
      .map((l) => {
        const grade = db.grades.find((g) => g.id === l.current_grade_id);
        const count = getLearnerRegisteredSubjectCount(db, l.id, yearId || undefined);
        const status =
          grade && count < grade.min_subjects
            ? 'below'
            : grade && count > grade.max_subjects
            ? 'above'
            : 'ok';
        return { learner: l, grade, count, status };
      })
      .filter((row) => row.status !== 'ok');
  }, [db, yearId]);

  return (
    <div>
      <PageHeader
        title="Subject Registration"
        description="Manage curriculum subjects, compulsory/optional rules, teacher assignments & learner enrollments"
        actions={
          isAdmin ? (
            <Button size="sm" onClick={() => setSubModal(true)}>
              <Plus className="h-4 w-4" /> Create Subject
            </Button>
          ) : undefined
        }
      />

      <Tabs defaultValue="catalog">
        <TabsList>
          <TabsTrigger value="catalog">Subjects ({db.subjects.length})</TabsTrigger>
          <TabsTrigger value="grade-map">Grade Curriculum Rules</TabsTrigger>
          <TabsTrigger value="exceptions">
            Exceptions ({exceptions.length})
          </TabsTrigger>
          <TabsTrigger value="teachers">Teacher Assignments</TabsTrigger>
        </TabsList>

        {/* SUBJECT CATALOG */}
        <TabsContent value="catalog">
          <Card>
            <TableWrapper>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Code</TableHead>
                    <TableHead>Subject Name</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead className="text-center">Registered Learners</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {db.subjects.map((s) => {
                    const enrolledCount = db.learner_subjects.filter(
                      (ls) => ls.subject_id === s.id && ls.status === 'registered' && (!yearId || ls.academic_year_id === yearId),
                    ).length;
                    return (
                      <TableRow key={s.id}>
                        <TableCell className="font-mono text-xs text-slate-500">{s.code}</TableCell>
                        <TableCell className="font-medium text-slate-900 flex items-center gap-2">
                          <BookOpen className="h-3.5 w-3.5 text-blue-600" />
                          {s.name}
                        </TableCell>
                        <TableCell><Badge variant="default">{s.category}</Badge></TableCell>
                        <TableCell className="text-xs text-slate-600">{s.is_practical ? 'Practical' : 'Theory'}</TableCell>
                        <TableCell className="text-center font-semibold tabular-nums">{enrolledCount}</TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </TableWrapper>
          </Card>

          {isAdmin && (
            <Card className="mt-4">
              <CardHeader>
                <CardTitle>Quick Individual Subject Registration</CardTitle>
                <CardDescription>Assign a subject directly to any learner (duplicates are automatically blocked)</CardDescription>
              </CardHeader>
              <CardContent className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <Select value={regLearnerId} onChange={(e) => setRegLearnerId(e.target.value)}>
                  <option value="">Select Learner...</option>
                  {db.learners.filter((l) => l.enrollment_status === 'active').map((l) => (
                    <option key={l.id} value={l.id}>{l.admission_number} — {l.first_name} {l.surname}</option>
                  ))}
                </Select>
                <Select value={regSubjectId} onChange={(e) => setRegSubjectId(e.target.value)}>
                  <option value="">Select Subject...</option>
                  {db.subjects.map((s) => <option key={s.id} value={s.id}>{s.code} — {s.name}</option>)}
                </Select>
                <Button
                  onClick={() => {
                    if (!user || !regLearnerId || !regSubjectId || !yearId) return;
                    try {
                      registerLearnerSubject(user, regLearnerId, regSubjectId, yearId, currentTerm?.id);
                      toast.success('Subject registered');
                      setRegSubjectId('');
                    } catch (e) { toast.error((e as Error).message); }
                  }}
                >
                  Register Subject
                </Button>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        {/* GRADE CURRICULUM MAPPING */}
        <TabsContent value="grade-map">
          <Card>
            <CardHeader className="flex-row items-center justify-between space-y-0">
              <div>
                <CardTitle>Grade &amp; Form Subject Rules</CardTitle>
                <CardDescription>Configure compulsory vs. optional subjects per level</CardDescription>
              </div>
              <Select value={selectedGradeId} onChange={(e) => setSelectedGradeId(e.target.value)} className="w-44">
                {db.grades.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
              </Select>
            </CardHeader>
            <TableWrapper>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Subject</TableHead>
                    <TableHead>Assigned</TableHead>
                    <TableHead>Requirement</TableHead>
                    {isAdmin && <TableHead className="text-right">Configure</TableHead>}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {db.subjects.map((s) => {
                    const mapping = db.grade_subjects.find((gs) => gs.grade_id === selectedGradeId && gs.subject_id === s.id);
                    return (
                      <TableRow key={s.id}>
                        <TableCell className="font-medium text-slate-900">{s.name} <span className="text-xs text-slate-400 font-mono">({s.code})</span></TableCell>
                        <TableCell>
                          <Badge variant={mapping ? 'green' : 'default'}>{mapping ? 'Assigned' : 'Not Assigned'}</Badge>
                        </TableCell>
                        <TableCell>
                          {mapping ? (
                            <Badge variant={mapping.is_compulsory ? 'blue' : 'purple'}>
                              {mapping.is_compulsory ? 'Compulsory' : 'Optional'}
                            </Badge>
                          ) : '—'}
                        </TableCell>
                        {isAdmin && (
                          <TableCell className="text-right space-x-2">
                            {mapping ? (
                              <>
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => {
                                    if (!user) return;
                                    toggleGradeSubject(user, selectedGradeId, s.id, !mapping.is_compulsory);
                                    toast.success('Updated subject rule');
                                  }}
                                >
                                  Make {mapping.is_compulsory ? 'Optional' : 'Compulsory'}
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  className="text-red-600"
                                  onClick={() => {
                                    if (!user) return;
                                    toggleGradeSubject(user, selectedGradeId, s.id, false, true);
                                    toast.success('Removed from grade');
                                  }}
                                >
                                  Remove
                                </Button>
                              </>
                            ) : (
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => {
                                  if (!user) return;
                                  toggleGradeSubject(user, selectedGradeId, s.id, true);
                                  toast.success('Added as compulsory');
                                }}
                              >
                                Assign
                              </Button>
                            )}
                          </TableCell>
                        )}
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </TableWrapper>
          </Card>
        </TabsContent>

        {/* SUBJECT REGISTRATION EXCEPTIONS */}
        <TabsContent value="exceptions">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 text-amber-600" />
                Learners Outside Expected Subject Count
              </CardTitle>
              <CardDescription>
                Flags learners taking fewer or more subjects than configured for their grade/form
              </CardDescription>
            </CardHeader>
            <TableWrapper>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Admission No.</TableHead>
                    <TableHead>Learner</TableHead>
                    <TableHead>Grade</TableHead>
                    <TableHead className="text-center">Registered</TableHead>
                    <TableHead className="text-center">Expected Range</TableHead>
                    <TableHead>Flag</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {exceptions.length === 0 ? (
                    <TableRow><TableCell colSpan={6} className="text-center text-xs text-emerald-700 py-8">All active learners meet their grade's subject count requirements.</TableCell></TableRow>
                  ) : (
                    exceptions.map(({ learner, grade, count, status }) => (
                      <TableRow key={learner.id}>
                        <TableCell className="font-mono text-xs">{learner.admission_number}</TableCell>
                        <TableCell>
                          <Link to={`/learners/${learner.id}`} className="font-medium text-slate-900 hover:text-blue-600">
                            {learner.first_name} {learner.surname}
                          </Link>
                        </TableCell>
                        <TableCell className="text-xs">{grade?.name}</TableCell>
                        <TableCell className="text-center font-semibold tabular-nums">{count}</TableCell>
                        <TableCell className="text-center text-xs text-slate-500">{grade?.min_subjects} – {grade?.max_subjects}</TableCell>
                        <TableCell>
                          <Badge variant={status === 'below' ? 'amber' : 'red'}>
                            {status === 'below' ? 'Too Few Subjects' : 'Exceeds Limit'}
                          </Badge>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </TableWrapper>
          </Card>
        </TabsContent>

        {/* TEACHER ASSIGNMENTS */}
        <TabsContent value="teachers" className="space-y-4">
          {isAdmin && (
            <Card>
              <CardHeader><CardTitle>Assign Teacher to Subject &amp; Class</CardTitle></CardHeader>
              <CardContent className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <Select value={tAssignTeacher} onChange={(e) => setTAssignTeacher(e.target.value)}>
                  <option value="">Select Teacher...</option>
                  {db.teachers.map((t) => <option key={t.id} value={t.id}>{t.first_name} {t.surname}</option>)}
                </Select>
                <Select value={tAssignSub} onChange={(e) => setTAssignSub(e.target.value)}>
                  <option value="">Select Subject...</option>
                  {db.subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                </Select>
                <Select value={tAssignClass} onChange={(e) => setTAssignClass(e.target.value)}>
                  <option value="">Select Class...</option>
                  {db.classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </Select>
                <Button onClick={() => {
                  if (!user || !tAssignTeacher || !tAssignSub || !tAssignClass || !currentAcademicYear) return;
                  try {
                    assignTeacherSubject(user, tAssignTeacher, tAssignSub, tAssignClass, currentAcademicYear.id);
                    toast.success('Teacher assigned');
                  } catch (e) { toast.error((e as Error).message); }
                }}>Assign</Button>
              </CardContent>
            </Card>
          )}
          <Card>
            <TableWrapper>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Teacher</TableHead>
                    <TableHead>Subject</TableHead>
                    <TableHead>Class</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {db.teacher_subjects.map((ts) => {
                    const t = db.teachers.find((x) => x.id === ts.teacher_id);
                    const s = db.subjects.find((x) => x.id === ts.subject_id);
                    const c = db.classes.find((x) => x.id === ts.class_id);
                    return (
                      <TableRow key={ts.id}>
                        <TableCell className="font-medium">{t ? `${t.first_name} ${t.surname}` : '—'}</TableCell>
                        <TableCell>{s?.name ?? '—'}</TableCell>
                        <TableCell><Badge variant="blue">{c?.name ?? '—'}</Badge></TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </TableWrapper>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Create Subject Modal */}
      <Dialog open={subModal} onOpenChange={setSubModal}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>Create Subject</DialogTitle></DialogHeader>
          <DialogBody className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1"><Label>Subject Code</Label><Input value={sCode} onChange={(e) => setSCode(e.target.value)} placeholder="4008" /></div>
              <div className="space-y-1">
                <Label>Category</Label>
                <Select value={sCat} onChange={(e) => setSCat(e.target.value)}>
                  <option value="Core">Core</option>
                  <option value="Languages">Languages</option>
                  <option value="Sciences">Sciences</option>
                  <option value="Humanities">Humanities</option>
                  <option value="Commercials">Commercials</option>
                  <option value="Technology">Technology</option>
                  <option value="Practicals">Practicals</option>
                </Select>
              </div>
            </div>
            <div className="space-y-1"><Label>Subject Name</Label><Input value={sName} onChange={(e) => setSName(e.target.value)} placeholder="e.g. Ndebele" /></div>
            <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
              <input type="checkbox" checked={sPrac} onChange={(e) => setSPrac(e.target.checked)} />
              Practical subject (incurs lab/practical fees where configured)
            </label>
          </DialogBody>
          <DialogFooter>
            <Button variant="outline" onClick={() => setSubModal(false)}>Cancel</Button>
            <Button onClick={() => {
              if (!user || !sCode || !sName) return;
              try {
                createOrUpdateSubject(user, { code: sCode, name: sName, category: sCat, is_practical: sPrac, is_active: true });
                toast.success(`Created subject ${sName}`);
                setSCode(''); setSName(''); setSubModal(false);
              } catch (e) { toast.error((e as Error).message); }
            }}>Save Subject</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
