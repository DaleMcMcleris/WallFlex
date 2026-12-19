import React, { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import {
  ChevronLeft,
  ChevronRight,
  Download,
  Plus,
  Search,
  Upload,
  Users,
} from 'lucide-react';
import { useDb } from '@/contexts/DbContext';
import { useAuth } from '@/contexts/AuthContext';
import { bulkImportLearners, registerLearner } from '@/lib/db/store';
import { computeLearnerFeeAccount, getLearnerRegisteredSubjectCount } from '@/lib/db/calculations';
import { downloadCSV, downloadExcel, parseImportFile } from '@/lib/exports';
import { formatCurrency, todayISO } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { Input, Label, Select, Textarea } from '@/components/ui/input';
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  EmptyState,
  PageHeader,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  TableWrapper,
} from '@/components/ui/table';

const learnerSchema = z.object({
  admission_number: z.string().optional(),
  first_name: z.string().min(1, 'First name is required'),
  middle_name: z.string().optional(),
  surname: z.string().min(1, 'Surname is required'),
  date_of_birth: z.string().min(1, 'Date of birth is required'),
  gender: z.enum(['male', 'female']),
  nationality: z.string().optional(),
  residential_address: z.string().optional(),
  admission_date: z.string().min(1),
  previous_school: z.string().optional(),
  current_academic_year_id: z.string().min(1, 'Academic year is required'),
  current_term_id: z.string().min(1, 'Term is required'),
  current_grade_id: z.string().min(1, 'Grade/Form is required'),
  current_class_id: z.string().min(1, 'Class is required'),
  guardian_id: z.string().optional(),
  guardian_full_name: z.string().optional(),
  guardian_relationship: z.string().optional(),
  guardian_phone: z.string().optional(),
  guardian_email: z.string().optional(),
  guardian_emergency_contact: z.string().optional(),
  medical_information: z.string().optional(),
  allergies: z.string().optional(),
  special_education_notes: z.string().optional(),
  admin_notes: z.string().optional(),
  auto_register_compulsory_subjects: z.boolean().default(true),
});

type LearnerFormValues = z.infer<typeof learnerSchema>;

const PAGE_SIZE = 12;

export function LearnersPage() {
  const { db, currentAcademicYear, currentTerm, selectedYearId } = useDb();
  const { user, hasRole } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  const [query, setQuery] = useState('');
  const [gradeFilter, setGradeFilter] = useState('');
  const [classFilter, setClassFilter] = useState('');
  const [genderFilter, setGenderFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('active');
  const [page, setPage] = useState(1);

  const [regOpen, setRegOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [importClassId, setImportClassId] = useState(db.classes[0]?.id ?? '');
  const [importFile, setImportFile] = useState<File | null>(null);
  const [importing, setImporting] = useState(false);

  const isAdmin = hasRole('school_admin');
  const canViewFinance = hasRole('school_admin', 'school_head', 'bursar');

  useEffect(() => {
    if (searchParams.get('register') === '1' && isAdmin) {
      setRegOpen(true);
      searchParams.delete('register');
      setSearchParams(searchParams, { replace: true });
    }
  }, [searchParams, setSearchParams, isAdmin]);

  const form = useForm<LearnerFormValues>({
    resolver: zodResolver(learnerSchema),
    defaultValues: {
      gender: 'male',
      nationality: 'Zimbabwean',
      admission_date: todayISO(),
      current_academic_year_id: currentAcademicYear?.id ?? '',
      current_term_id: currentTerm?.id ?? '',
      current_grade_id: db.grades[0]?.id ?? '',
      current_class_id: db.classes[0]?.id ?? '',
      guardian_relationship: 'Mother',
      auto_register_compulsory_subjects: true,
    },
  });

  const watchedGrade = form.watch('current_grade_id');
  const filteredClassesForForm = db.classes.filter((c) => !watchedGrade || c.grade_id === watchedGrade);

  // Scoped learners (teachers only see their assigned classes if teacher-only role)
  const visibleLearners = useMemo(() => {
    const teacherOnly = user?.roles.length === 1 && user.roles[0] === 'teacher';
    let allowedClassIds: Set<string> | null = null;
    if (teacherOnly && user?.teacher_id) {
      allowedClassIds = new Set<string>();
      db.classes
        .filter((c) => c.class_teacher_id === user.teacher_id)
        .forEach((c) => allowedClassIds!.add(c.id));
      db.teacher_subjects
        .filter((ts) => ts.teacher_id === user.teacher_id)
        .forEach((ts) => allowedClassIds!.add(ts.class_id));
    }

    return db.learners.filter((l) => {
      if (allowedClassIds && (!l.current_class_id || !allowedClassIds.has(l.current_class_id))) {
        return false;
      }
      if (statusFilter && l.enrollment_status !== statusFilter) return false;
      if (gradeFilter && l.current_grade_id !== gradeFilter) return false;
      if (classFilter && l.current_class_id !== classFilter) return false;
      if (genderFilter && l.gender !== genderFilter) return false;
      const q = query.trim().toLowerCase();
      if (q) {
        const match =
          `${l.first_name} ${l.surname}`.toLowerCase().includes(q) ||
          l.admission_number.toLowerCase().includes(q);
        if (!match) return false;
      }
      return true;
    });
  }, [db.learners, db.classes, db.teacher_subjects, user, statusFilter, gradeFilter, classFilter, genderFilter, query]);

  const totalPages = Math.max(1, Math.ceil(visibleLearners.length / PAGE_SIZE));
  const paginated = visibleLearners.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const onSubmit = (values: LearnerFormValues) => {
    if (!user) return;
    try {
      const created = registerLearner(user, values);
      toast.success(`Registered ${created.first_name} ${created.surname} (${created.admission_number})`);
      form.reset({
        gender: 'male',
        nationality: 'Zimbabwean',
        admission_date: todayISO(),
        current_academic_year_id: currentAcademicYear?.id ?? '',
        current_term_id: currentTerm?.id ?? '',
        current_grade_id: values.current_grade_id,
        current_class_id: values.current_class_id,
        guardian_relationship: 'Mother',
        auto_register_compulsory_subjects: true,
      });
      setRegOpen(false);
    } catch (err) {
      toast.error((err as Error).message);
    }
  };

  const handleExport = (type: 'csv' | 'xlsx') => {
    const rows = visibleLearners.map((l) => {
      const grade = db.grades.find((g) => g.id === l.current_grade_id)?.name ?? '';
      const cls = db.classes.find((c) => c.id === l.current_class_id)?.name ?? '';
      const subCount = getLearnerRegisteredSubjectCount(db, l.id, selectedYearId || undefined);
      const acct = computeLearnerFeeAccount(db, l.id);
      return {
        'Admission Number': l.admission_number,
        'First Name': l.first_name,
        Surname: l.surname,
        Gender: l.gender,
        'Date of Birth': l.date_of_birth,
        Grade: grade,
        Class: cls,
        'Registered Subjects': subCount,
        'USD Balance': acct.by_currency.USD.outstanding_balance.toFixed(2),
        'ZWG Balance': acct.by_currency.ZWG.outstanding_balance.toFixed(2),
        Status: l.enrollment_status,
      };
    });
    if (type === 'csv') downloadCSV('wallflex_learners', rows);
    else downloadExcel('wallflex_learners', 'Learners', rows);
    toast.success(`Exported ${rows.length} learners to ${type.toUpperCase()}`);
  };

  const handleImport = async () => {
    if (!importFile || !user || !importClassId) return;
    setImporting(true);
    try {
      const rows = await parseImportFile(importFile);
      const cls = db.classes.find((c) => c.id === importClassId);
      if (!cls || !currentAcademicYear || !currentTerm) {
        throw new Error('Select a valid target class first.');
      }
      const res = bulkImportLearners(user, rows, {
        academicYearId: currentAcademicYear.id,
        termId: currentTerm.id,
        gradeId: cls.grade_id,
        classId: cls.id,
      });
      toast.success(`Imported ${res.imported} learners${res.errors.length ? ` (${res.errors.length} skipped)` : ''}`);
      if (res.errors.length) {
        toast.warning(res.errors[0]);
      }
      setImportOpen(false);
      setImportFile(null);
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setImporting(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="Learner Management"
        description={`${visibleLearners.length} learner${visibleLearners.length === 1 ? '' : 's'} matching current filters`}
        actions={
          <>
            <Button variant="outline" size="sm" onClick={() => handleExport('csv')}>
              <Download className="h-3.5 w-3.5" /> CSV
            </Button>
            <Button variant="outline" size="sm" onClick={() => handleExport('xlsx')}>
              <Download className="h-3.5 w-3.5" /> Excel
            </Button>
            {isAdmin && (
              <>
                <Button variant="outline" size="sm" onClick={() => setImportOpen(true)}>
                  <Upload className="h-3.5 w-3.5" /> Import
                </Button>
                <Button size="sm" onClick={() => setRegOpen(true)}>
                  <Plus className="h-4 w-4" /> Register Learner
                </Button>
              </>
            )}
          </>
        }
      />

      {/* Filter Bar */}
      <Card className="mb-4 p-3.5">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
          <div className="relative lg:col-span-2">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input
              placeholder="Search name or admission number..."
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setPage(1);
              }}
              className="pl-9"
            />
          </div>
          <Select
            aria-label="Filter by grade"
            value={gradeFilter}
            onChange={(e) => {
              setGradeFilter(e.target.value);
              setClassFilter('');
              setPage(1);
            }}
          >
            <option value="">All Grades / Forms</option>
            {db.grades.map((g) => (
              <option key={g.id} value={g.id}>{g.name}</option>
            ))}
          </Select>
          <Select
            aria-label="Filter by class"
            value={classFilter}
            onChange={(e) => {
              setClassFilter(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All Classes</option>
            {db.classes
              .filter((c) => !gradeFilter || c.grade_id === gradeFilter)
              .map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
          </Select>
          <div className="flex gap-2">
            <Select
              aria-label="Filter by gender"
              value={genderFilter}
              onChange={(e) => {
                setGenderFilter(e.target.value);
                setPage(1);
              }}
            >
              <option value="">All</option>
              <option value="male">Boys</option>
              <option value="female">Girls</option>
            </Select>
            <Select
              aria-label="Filter by enrollment status"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
            >
              <option value="active">Active</option>
              <option value="transferred">Transferred</option>
              <option value="withdrawn">Withdrawn</option>
              <option value="archived">Archived</option>
              <option value="">All Status</option>
            </Select>
          </div>
        </div>
      </Card>

      {/* Learners Table */}
      <Card className="overflow-hidden">
        {paginated.length === 0 ? (
          <EmptyState
            icon={Users}
            title="No learners found"
            description="Try adjusting your filters or register a new learner to get started."
            action={
              isAdmin ? (
                <Button size="sm" onClick={() => setRegOpen(true)}>
                  <Plus className="h-4 w-4" /> Register Learner
                </Button>
              ) : undefined
            }
          />
        ) : (
          <>
            <TableWrapper>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Admission No.</TableHead>
                    <TableHead>Learner</TableHead>
                    <TableHead>Gender</TableHead>
                    <TableHead>Grade / Class</TableHead>
                    <TableHead className="text-center">Subjects</TableHead>
                    {canViewFinance && <TableHead className="text-right">USD Balance</TableHead>}
                    {canViewFinance && <TableHead className="text-right">ZWG Balance</TableHead>}
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Profile</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {paginated.map((l) => {
                    const grade = db.grades.find((g) => g.id === l.current_grade_id);
                    const cls = db.classes.find((c) => c.id === l.current_class_id);
                    const subCount = getLearnerRegisteredSubjectCount(db, l.id, selectedYearId || undefined);
                    const belowMin = grade && subCount < grade.min_subjects;
                    const acct = computeLearnerFeeAccount(db, l.id);
                    const usdBal = acct.by_currency.USD.outstanding_balance;
                    const zwgBal = acct.by_currency.ZWG.outstanding_balance;

                    return (
                      <TableRow key={l.id}>
                        <TableCell className="font-mono text-xs font-medium text-slate-600 whitespace-nowrap">
                          {l.admission_number}
                        </TableCell>
                        <TableCell>
                          <Link
                            to={`/learners/${l.id}`}
                            className="font-medium text-slate-900 hover:text-blue-600 transition-colors"
                          >
                            {l.first_name} {l.surname}
                          </Link>
                          <div className="text-[11px] text-slate-500">DOB: {l.date_of_birth}</div>
                        </TableCell>
                        <TableCell className="capitalize text-xs text-slate-600">{l.gender}</TableCell>
                        <TableCell className="whitespace-nowrap">
                          <div className="text-xs font-medium text-slate-800">{cls?.name ?? '—'}</div>
                          <div className="text-[11px] text-slate-500">{grade?.name ?? ''}</div>
                        </TableCell>
                        <TableCell className="text-center">
                          <Badge variant={belowMin ? 'amber' : 'blue'}>
                            {subCount} {subCount === 1 ? 'subject' : 'subjects'}
                          </Badge>
                        </TableCell>
                        {canViewFinance && (
                          <TableCell
                            className={`text-right text-xs font-semibold tabular-nums whitespace-nowrap ${
                              usdBal > 0 ? 'text-amber-700' : 'text-emerald-700'
                            }`}
                          >
                            {formatCurrency(usdBal, 'USD')}
                          </TableCell>
                        )}
                        {canViewFinance && (
                          <TableCell
                            className={`text-right text-xs font-semibold tabular-nums whitespace-nowrap ${
                              zwgBal > 0 ? 'text-amber-700' : 'text-slate-500'
                            }`}
                          >
                            {formatCurrency(zwgBal, 'ZWG')}
                          </TableCell>
                        )}
                        <TableCell>
                          <Badge
                            variant={
                              l.enrollment_status === 'active'
                                ? 'green'
                                : l.enrollment_status === 'withdrawn'
                                ? 'red'
                                : 'default'
                            }
                            className="capitalize"
                          >
                            {l.enrollment_status}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          <Button asChild variant="outline" size="sm">
                            <Link to={`/learners/${l.id}`}>Open</Link>
                          </Button>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </TableWrapper>

            {/* Pagination */}
            <div className="flex items-center justify-between border-t border-slate-100 px-4 py-3 text-xs text-slate-500">
              <span>
                Showing {(page - 1) * PAGE_SIZE + 1}–{Math.min(page * PAGE_SIZE, visibleLearners.length)} of {visibleLearners.length}
              </span>
              <div className="flex items-center gap-1.5">
                <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
                  <ChevronLeft className="h-3.5 w-3.5" /> Prev
                </Button>
                <span className="px-2 font-medium text-slate-700">
                  {page} / {totalPages}
                </span>
                <Button variant="outline" size="sm" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)}>
                  Next <ChevronRight className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
          </>
        )}
      </Card>

      {/* Register Learner Modal */}
      <Dialog open={regOpen} onOpenChange={setRegOpen}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>Register New Learner</DialogTitle>
            <DialogDescription>
              Create a permanent learner record with class placement, guardian linkage, and optional compulsory subject enrollment.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={form.handleSubmit(onSubmit)}>
            <DialogBody className="space-y-5">
              {/* Personal Info */}
              <div>
                <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-3">
                  1. Personal Information
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="space-y-1">
                    <Label htmlFor="adm">Admission Number (optional)</Label>
                    <Input id="adm" placeholder="Auto-generated" {...form.register('admission_number')} />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="fn">First Name *</Label>
                    <Input id="fn" {...form.register('first_name')} />
                    {form.formState.errors.first_name && (
                      <p className="text-[11px] text-red-600">{form.formState.errors.first_name.message}</p>
                    )}
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="sn">Surname *</Label>
                    <Input id="sn" {...form.register('surname')} />
                    {form.formState.errors.surname && (
                      <p className="text-[11px] text-red-600">{form.formState.errors.surname.message}</p>
                    )}
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="dob">Date of Birth *</Label>
                    <Input id="dob" type="date" {...form.register('date_of_birth')} />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="gen">Gender *</Label>
                    <Select id="gen" {...form.register('gender')}>
                      <option value="male">Male</option>
                      <option value="female">Female</option>
                    </Select>
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="nat">Nationality</Label>
                    <Input id="nat" {...form.register('nationality')} />
                  </div>
                  <div className="space-y-1 sm:col-span-2">
                    <Label htmlFor="addr">Residential Address</Label>
                    <Input id="addr" placeholder="Street address, suburb, city" {...form.register('residential_address')} />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="prev">Previous School</Label>
                    <Input id="prev" {...form.register('previous_school')} />
                  </div>
                </div>
              </div>

              {/* School Placement */}
              <div className="border-t border-slate-100 pt-4">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-3">
                  2. School Placement
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                  <div className="space-y-1">
                    <Label htmlFor="yr">Academic Year *</Label>
                    <Select id="yr" {...form.register('current_academic_year_id')}>
                      {db.academic_years.map((y) => (
                        <option key={y.id} value={y.id}>{y.name}</option>
                      ))}
                    </Select>
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="tm">Term *</Label>
                    <Select id="tm" {...form.register('current_term_id')}>
                      {db.terms.map((t) => (
                        <option key={t.id} value={t.id}>{t.name}</option>
                      ))}
                    </Select>
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="gr">Grade / Form *</Label>
                    <Select
                      id="gr"
                      {...form.register('current_grade_id')}
                      onChange={(e) => {
                        form.setValue('current_grade_id', e.target.value);
                        const firstCls = db.classes.find((c) => c.grade_id === e.target.value);
                        if (firstCls) form.setValue('current_class_id', firstCls.id);
                      }}
                    >
                      {db.grades.map((g) => (
                        <option key={g.id} value={g.id}>{g.name}</option>
                      ))}
                    </Select>
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="cl">Class / Stream *</Label>
                    <Select id="cl" {...form.register('current_class_id')}>
                      {filteredClassesForForm.map((c) => (
                        <option key={c.id} value={c.id}>{c.name}</option>
                      ))}
                    </Select>
                  </div>
                </div>
                <label className="mt-3 flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    className="rounded border-slate-300 text-blue-600"
                    {...form.register('auto_register_compulsory_subjects')}
                  />
                  Automatically register compulsory subjects configured for this grade
                </label>
              </div>

              {/* Parent / Guardian */}
              <div className="border-t border-slate-100 pt-4">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-3">
                  3. Parent / Guardian Information
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1 sm:col-span-2">
                    <Label htmlFor="eg">Link Existing Guardian (for siblings)</Label>
                    <Select id="eg" {...form.register('guardian_id')}>
                      <option value="">— Create new guardian below —</option>
                      {db.guardians.map((g) => (
                        <option key={g.id} value={g.id}>{g.full_name} ({g.phone})</option>
                      ))}
                    </Select>
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="gn">Guardian Full Name</Label>
                    <Input id="gn" {...form.register('guardian_full_name')} />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="grel">Relationship</Label>
                    <Input id="grel" placeholder="Mother / Father / Aunt / Guardian" {...form.register('guardian_relationship')} />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="gp">Phone Number</Label>
                    <Input id="gp" placeholder="+263 77 ..." {...form.register('guardian_phone')} />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="ge">Email (optional)</Label>
                    <Input id="ge" type="email" {...form.register('guardian_email')} />
                  </div>
                </div>
              </div>

              {/* Restricted Medical / SEN */}
              <div className="border-t border-slate-100 pt-4">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-3">
                  4. Restricted Medical &amp; Special Support Notes
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <Label htmlFor="med">Medical Information (Admin &amp; Head only)</Label>
                    <Textarea id="med" {...form.register('medical_information')} />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="sen">Special Educational Support Notes</Label>
                    <Textarea id="sen" {...form.register('special_education_notes')} />
                  </div>
                </div>
              </div>
            </DialogBody>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setRegOpen(false)}>
                Cancel
              </Button>
              <Button type="submit">Register Learner</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Import CSV / Excel Modal */}
      <Dialog open={importOpen} onOpenChange={setImportOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Import Learners (CSV / Excel)</DialogTitle>
            <DialogDescription>
              Upload a .csv, .xlsx, or .xls file with columns: <code className="font-mono">first_name, surname, gender, date_of_birth, guardian_name, guardian_phone</code>.
            </DialogDescription>
          </DialogHeader>
          <DialogBody className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="imp-cls">Target Class for Imported Learners</Label>
              <Select id="imp-cls" value={importClassId} onChange={(e) => setImportClassId(e.target.value)}>
                {db.classes.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="imp-file">Spreadsheet File</Label>
              <Input
                id="imp-file"
                type="file"
                accept=".csv,.xlsx,.xls"
                onChange={(e) => setImportFile(e.target.files?.[0] ?? null)}
              />
            </div>
          </DialogBody>
          <DialogFooter>
            <Button variant="outline" onClick={() => setImportOpen(false)}>Cancel</Button>
            <Button disabled={!importFile || importing} onClick={handleImport}>
              {importing ? 'Importing...' : 'Import Learners'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
