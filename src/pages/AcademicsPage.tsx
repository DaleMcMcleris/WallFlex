import React, { useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { CheckCircle2, GraduationCap, Plus, Save } from 'lucide-react';
import { useDb } from '@/contexts/DbContext';
import { useAuth } from '@/contexts/AuthContext';
import { createAssessment, publishAssessmentResults, saveAssessmentMarks } from '@/lib/db/store';
import { getGradeSymbolForMark } from '@/lib/db/calculations';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input, Label, Select } from '@/components/ui/input';
import { Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { PageHeader, Table, TableBody, TableCell, TableHead, TableHeader, TableRow, TableWrapper } from '@/components/ui/table';

export function AcademicsPage() {
  const { db, currentAcademicYear, currentTerm } = useDb();
  const { user, hasRole } = useAuth();
  const canEdit = hasRole('school_admin', 'teacher');
  const canPublish = hasRole('school_admin', 'school_head');

  const [assessmentId, setAssessmentId] = useState(db.assessments[0]?.id ?? '');
  const [marksDraft, setMarksDraft] = useState<Record<string, { score: string; comment: string }>>({});
  const [newOpen, setNewOpen] = useState(false);

  const [nTitle, setNTitle] = useState('');
  const [nClass, setNClass] = useState(db.classes[4]?.id ?? db.classes[0]?.id ?? '');
  const [nSub, setNSub] = useState(db.subjects[0]?.id ?? '');
  const [nMax, setNMax] = useState('100');
  const [nWeight, setNWeight] = useState('70');

  const activeAssessment = db.assessments.find((a) => a.id === assessmentId);
  const classLearners = useMemo(
    () =>
      activeAssessment
        ? db.learners.filter(
            (l) => l.current_class_id === activeAssessment.class_id && l.enrollment_status === 'active',
          )
        : [],
    [db.learners, activeAssessment],
  );
  const activeClass = db.classes.find((c) => c.id === activeAssessment?.class_id);
  const activeGrade = db.grades.find((g) => g.id === activeClass?.grade_id);

  useEffect(() => {
    if (!activeAssessment) return;
    const next: Record<string, { score: string; comment: string }> = {};
    classLearners.forEach((l) => {
      const existing = db.examination_results.find(
        (r) => r.assessment_id === activeAssessment.id && r.learner_id === l.id,
      );
      next[l.id] = {
        score: existing?.score !== null && existing?.score !== undefined ? String(existing.score) : '',
        comment: existing?.teacher_comment ?? '',
      };
    });
    setMarksDraft(next);
  }, [activeAssessment, classLearners, db.examination_results]);

  const handleSave = (publish = false) => {
    if (!user || !activeAssessment) return;
    try {
      saveAssessmentMarks(
        user,
        activeAssessment.id,
        classLearners.map((l) => ({
          learner_id: l.id,
          score: marksDraft[l.id]?.score !== '' ? Number(marksDraft[l.id]?.score) : null,
          teacher_comment: marksDraft[l.id]?.comment,
        })),
        publish ? 'published' : 'draft',
      );
      toast.success(publish ? 'Marks saved & published' : 'Draft marks saved');
    } catch (e) {
      toast.error((e as Error).message);
    }
  };

  return (
    <div>
      <PageHeader
        title="Academic Performance"
        description="Assessment marks entry, configurable ZIMSEC grading scales & result publication"
        actions={
          canEdit ? (
            <Button size="sm" onClick={() => setNewOpen(true)}>
              <Plus className="h-4 w-4" /> New Assessment
            </Button>
          ) : undefined
        }
      />

      <Card className="mb-5">
        <CardHeader className="flex-col sm:flex-row sm:items-center justify-between gap-3 space-y-0">
          <div className="flex flex-wrap items-center gap-3">
            <Select value={assessmentId} onChange={(e) => setAssessmentId(e.target.value)} className="w-72">
              {db.assessments.map((a) => {
                const c = db.classes.find((x) => x.id === a.class_id);
                return (
                  <option key={a.id} value={a.id}>
                    {a.title} ({c?.name ?? ''})
                  </option>
                );
              })}
            </Select>
            {activeAssessment && (
              <span className="text-xs text-slate-500">
                Max: <strong>{activeAssessment.max_score}</strong> • Weight: <strong>{activeAssessment.weight_percent}%</strong>
              </span>
            )}
          </div>
          <div className="flex gap-2">
            {canEdit && (
              <Button variant="outline" size="sm" onClick={() => handleSave(false)}>
                <Save className="h-3.5 w-3.5" /> Save Marks
              </Button>
            )}
            {canPublish && activeAssessment && (
              <Button
                size="sm"
                onClick={() => {
                  if (!user) return;
                  publishAssessmentResults(user, activeAssessment.id);
                  toast.success('Results published to Parent Portal');
                }}
              >
                <CheckCircle2 className="h-3.5 w-3.5" /> Publish Results
              </Button>
            )}
          </div>
        </CardHeader>

        <TableWrapper>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Adm No.</TableHead>
                <TableHead>Learner</TableHead>
                <TableHead className="w-32">Score (/ {activeAssessment?.max_score ?? 100})</TableHead>
                <TableHead className="w-24 text-center">Grade</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Teacher Comment</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {classLearners.map((l) => {
                const val = marksDraft[l.id] ?? { score: '', comment: '' };
                const num = val.score !== '' ? Number(val.score) : null;
                const pct =
                  num !== null && activeAssessment ? (num / activeAssessment.max_score) * 100 : null;
                const gradeInfo =
                  pct !== null ? getGradeSymbolForMark(db.grading_scales, pct, activeGrade?.stage) : null;
                const existing = db.examination_results.find(
                  (r) => r.assessment_id === activeAssessment?.id && r.learner_id === l.id,
                );
                return (
                  <TableRow key={l.id}>
                    <TableCell className="font-mono text-xs">{l.admission_number}</TableCell>
                    <TableCell className="font-medium text-slate-900">{l.first_name} {l.surname}</TableCell>
                    <TableCell>
                      <Input
                        type="number"
                        min="0"
                        max={activeAssessment?.max_score ?? 100}
                        disabled={!canEdit}
                        value={val.score}
                        onChange={(e) =>
                          setMarksDraft((prev) => ({
                            ...prev,
                            [l.id]: { ...val, score: e.target.value },
                          }))
                        }
                        className="h-8 text-xs tabular-nums"
                      />
                    </TableCell>
                    <TableCell className="text-center">
                      {gradeInfo ? (
                        <Badge variant={gradeInfo.is_pass ? 'green' : 'red'}>{gradeInfo.symbol}</Badge>
                      ) : (
                        <span className="text-xs text-slate-400">—</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant={
                          existing?.status === 'published'
                            ? 'green'
                            : existing?.status === 'draft'
                            ? 'amber'
                            : 'default'
                        }
                        className="capitalize"
                      >
                        {existing?.status ?? 'unrecorded'}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Input
                        disabled={!canEdit}
                        value={val.comment}
                        placeholder="Add subject comment..."
                        onChange={(e) =>
                          setMarksDraft((prev) => ({
                            ...prev,
                            [l.id]: { ...val, comment: e.target.value },
                          }))
                        }
                        className="h-8 text-xs"
                      />
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </TableWrapper>
      </Card>

      {/* Active Grading Scale Reference */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><GraduationCap className="h-4 w-4 text-blue-600" /> Configured Grading Scale</CardTitle>
          <CardDescription>Editable in School Settings — never hardcoded</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-2">
          {db.grading_scales.map((s) => (
            <div key={s.id} className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs">
              <strong className="text-slate-900">{s.symbol}</strong> ({s.min_mark}–{s.max_mark}%) • {s.descriptor}
            </div>
          ))}
        </CardContent>
      </Card>

      <Dialog open={newOpen} onOpenChange={setNewOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>Create Assessment / Examination</DialogTitle></DialogHeader>
          <DialogBody className="space-y-3">
            <div className="space-y-1"><Label>Title</Label><Input value={nTitle} onChange={(e) => setNTitle(e.target.value)} placeholder="e.g. Term 3 Geography Exam" /></div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1"><Label>Class</Label><Select value={nClass} onChange={(e) => setNClass(e.target.value)}>{db.classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</Select></div>
              <div className="space-y-1"><Label>Subject</Label><Select value={nSub} onChange={(e) => setNSub(e.target.value)}>{db.subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</Select></div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1"><Label>Max Score</Label><Input type="number" value={nMax} onChange={(e) => setNMax(e.target.value)} /></div>
              <div className="space-y-1"><Label>Weight (%)</Label><Input type="number" value={nWeight} onChange={(e) => setNWeight(e.target.value)} /></div>
            </div>
          </DialogBody>
          <DialogFooter>
            <Button variant="outline" onClick={() => setNewOpen(false)}>Cancel</Button>
            <Button onClick={() => {
              if (!user || !nTitle || !currentAcademicYear || !currentTerm) return;
              const created = createAssessment(user, { academic_year_id: currentAcademicYear.id, term_id: currentTerm.id, class_id: nClass, subject_id: nSub, title: nTitle, max_score: Number(nMax), weight_percent: Number(nWeight) });
              setAssessmentId(created.id);
              setNTitle('');
              setNewOpen(false);
              toast.success(`Created "${created.title}"`);
            }}>Create</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
