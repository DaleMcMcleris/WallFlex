import React, { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import {
  ArrowLeft,
  BookOpen,
  CalendarCheck,
  Download,
  GraduationCap,
  Lock,
  Plus,
  Receipt as ReceiptIcon,
  ShieldAlert,
  Trash2,
  User,
  Wallet,
} from 'lucide-react';
import { useDb } from '@/contexts/DbContext';
import { useAuth } from '@/contexts/AuthContext';
import {
  changeLearnerPlacement,
  dropLearnerSubject,
  recordPayment,
  registerLearnerSubject,
  updateLearner,
} from '@/lib/db/store';
import { computeLearnerFeeAccount } from '@/lib/db/calculations';
import { generateFeeStatementPDF, generateTablePDF } from '@/lib/exports';
import { formatCurrency, formatDate, getInitials, PAYMENT_METHOD_LABELS, todayISO } from '@/lib/utils';
import { ReceiptDialog } from '@/components/ReceiptDialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input, Label, Select, Textarea } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, TableWrapper } from '@/components/ui/table';
import type { CurrencyCode, PaymentMethod, Receipt } from '@/types/database';

export function LearnerProfilePage() {
  const { id } = useParams<{ id: string }>();
  const { db, school, currentAcademicYear, currentTerm, selectedYearId } = useDb();
  const { user, hasRole } = useAuth();

  const learner = db.learners.find((l) => l.id === id);
  const isAdmin = hasRole('school_admin');
  const canSeeSensitive = hasRole('school_admin', 'school_head');
  const canRecordFees = hasRole('school_admin', 'bursar');
  const canViewFinance = hasRole('school_admin', 'school_head', 'bursar', 'parent');

  const [addSubOpen, setAddSubOpen] = useState(false);
  const [newSubjectId, setNewSubjectId] = useState('');
  const [payOpen, setPayOpen] = useState(false);
  const [payCurrency, setPayCurrency] = useState<CurrencyCode>('USD');
  const [payAmount, setPayAmount] = useState('');
  const [payMethod, setPayMethod] = useState<PaymentMethod>('ecocash');
  const [payRef, setPayRef] = useState('');
  const [payPayer, setPayPayer] = useState('');
  const [activeReceipt, setActiveReceipt] = useState<Receipt | null>(null);

  const [placementOpen, setPlacementOpen] = useState(false);
  const [placementAction, setPlacementAction] = useState<'promote' | 'transfer' | 'withdraw' | 'archive'>('transfer');
  const [targetGradeId, setTargetGradeId] = useState('');
  const [targetClassId, setTargetClassId] = useState('');
  const [placementReason, setPlacementReason] = useState('');

  const [editNotesOpen, setEditNotesOpen] = useState(false);
  const [medInput, setMedInput] = useState('');
  const [senInput, setSenInput] = useState('');

  // Parent ownership check
  const isParentBlocked = useMemo(() => {
    if (!user || !learner) return false;
    if (user.roles.every((r) => r === 'parent')) {
      return !db.learner_guardians.some(
        (lg) => lg.learner_id === learner.id && lg.guardian_id === user.guardian_id,
      );
    }
    return false;
  }, [user, learner, db.learner_guardians]);

  if (!learner) {
    return (
      <div className="py-16 text-center">
        <p className="text-sm text-slate-600">Learner record not found.</p>
        <Button asChild variant="outline" size="sm" className="mt-4">
          <Link to="/learners">Back to Learners</Link>
        </Button>
      </div>
    );
  }

  if (isParentBlocked) {
    return (
      <Card className="p-8 text-center">
        <ShieldAlert className="h-8 w-8 text-red-500 mx-auto mb-2" />
        <h2 className="text-base font-semibold text-slate-900">Access Restricted</h2>
        <p className="text-xs text-slate-500 mt-1">
          Parents and guardians may only view records for learners linked to their account.
        </p>
      </Card>
    );
  }

  const grade = db.grades.find((g) => g.id === learner.current_grade_id);
  const cls = db.classes.find((c) => c.id === learner.current_class_id);
  const yearId = selectedYearId || currentAcademicYear?.id || '';

  const allSubjectRegs = db.learner_subjects.filter(
    (ls) => ls.learner_id === learner.id && (!yearId || ls.academic_year_id === yearId),
  );
  const activeSubjectRegs = allSubjectRegs.filter((ls) => ls.status === 'registered');
  const historicalSubjectRegs = allSubjectRegs.filter((ls) => ls.status !== 'registered');

  const availableSubjects = db.subjects.filter(
    (s) => s.is_active && !activeSubjectRegs.some((r) => r.subject_id === s.id),
  );

  const feeAccount = computeLearnerFeeAccount(db, learner.id);
  const invoices = db.learner_invoices.filter((i) => i.learner_id === learner.id);
  const payments = db.payments.filter((p) => p.learner_id === learner.id);
  const credits = db.credit_notes.filter((c) => c.learner_id === learner.id);
  const receipts = db.receipts.filter((r) => r.learner_id === learner.id);

  const guardianLinks = db.learner_guardians.filter((lg) => lg.learner_id === learner.id);
  const attendanceRows = db.attendance
    .filter((a) => a.learner_id === learner.id)
    .sort((a, b) => b.attendance_date.localeCompare(a.attendance_date));
  const attCounts = {
    present: attendanceRows.filter((a) => a.status === 'present').length,
    absent: attendanceRows.filter((a) => a.status === 'absent').length,
    late: attendanceRows.filter((a) => a.status === 'late').length,
    excused: attendanceRows.filter((a) => a.status === 'excused').length,
  };

  const results = db.examination_results.filter((r) => {
    if (r.learner_id !== learner.id) return false;
    if (user?.roles.every((role) => role === 'parent') && r.status !== 'published') return false;
    return true;
  });

  const sensitiveNotes = canSeeSensitive
    ? db.learner_sensitive_notes.find((n) => n.learner_id === learner.id)
    : undefined;

  const enrollmentHistory = db.enrollments
    .filter((e) => e.learner_id === learner.id)
    .sort((a, b) => b.enrollment_date.localeCompare(a.enrollment_date));

  const handleAddSubject = () => {
    if (!user || !newSubjectId || !yearId) return;
    try {
      registerLearnerSubject(user, learner.id, newSubjectId, yearId, currentTerm?.id);
      toast.success('Subject registered successfully');
      setNewSubjectId('');
      setAddSubOpen(false);
    } catch (err) {
      toast.error((err as Error).message);
    }
  };

  const handleDropSubject = (regId: string, subName: string) => {
    if (!user) return;
    try {
      dropLearnerSubject(user, regId, todayISO(), 'Subject change');
      toast.success(`Dropped ${subName} (historical record retained)`);
    } catch (err) {
      toast.error((err as Error).message);
    }
  };

  const handleRecordPayment = () => {
    if (!user || !currentAcademicYear || !currentTerm) return;
    const amt = Number(payAmount);
    if (!amt || amt <= 0) {
      toast.error('Enter a valid positive amount.');
      return;
    }
    try {
      const linkedInv = invoices.find((i) => i.currency === payCurrency && i.status !== 'paid' && i.status !== 'void');
      const res = recordPayment(user, {
        learner_id: learner.id,
        academic_year_id: currentAcademicYear.id,
        term_id: currentTerm.id,
        payment_date: todayISO(),
        amount: amt,
        currency: payCurrency,
        payment_method: payMethod,
        transaction_reference: payRef,
        payer_name: payPayer || 'Parent / Guardian',
        invoice_id: linkedInv?.id ?? null,
      });
      toast.success(`Payment recorded — Receipt ${res.receipt.receipt_number}`);
      setPayOpen(false);
      setPayAmount('');
      setPayRef('');
      setActiveReceipt(res.receipt);
    } catch (err) {
      toast.error((err as Error).message);
    }
  };

  const handlePlacement = () => {
    if (!user) return;
    try {
      changeLearnerPlacement(user, learner.id, placementAction, {
        targetGradeId: targetGradeId || learner.current_grade_id || undefined,
        targetClassId: targetClassId || learner.current_class_id || undefined,
        reason: placementReason,
      });
      toast.success(`Learner placement updated (${placementAction})`);
      setPlacementOpen(false);
      setPlacementReason('');
    } catch (err) {
      toast.error((err as Error).message);
    }
  };

  const handleDownloadStatement = (currency: CurrencyCode) => {
    const summary = feeAccount.by_currency[currency];
    const statementRows: Array<{ date: string; ref: string; description: string; debit: string; credit: string }> = [];
    invoices
      .filter((i) => i.currency === currency && i.status !== 'void')
      .forEach((i) => {
        if (i.previous_balance > 0) {
          statementRows.push({
            date: i.issue_date,
            ref: i.invoice_number,
            description: 'Previous Balance Brought Forward',
            debit: formatCurrency(i.previous_balance, currency),
            credit: '—',
          });
        }
        statementRows.push({
          date: i.issue_date,
          ref: i.invoice_number,
          description: `Term Invoice (${i.items.map((x) => x.description).join(', ')})`,
          debit: formatCurrency(i.total_amount, currency),
          credit: '—',
        });
      });
    payments
      .filter((p) => p.currency === currency && !p.is_reversed)
      .forEach((p) => {
        const rcp = receipts.find((r) => r.payment_id === p.id);
        statementRows.push({
          date: p.payment_date,
          ref: rcp?.receipt_number ?? p.transaction_reference ?? 'PMT',
          description: `Payment (${PAYMENT_METHOD_LABELS[p.payment_method]})`,
          debit: '—',
          credit: formatCurrency(p.amount, currency),
        });
      });
    credits
      .filter((c) => c.currency === currency)
      .forEach((c) => {
        statementRows.push({
          date: c.approved_at.slice(0, 10),
          ref: c.credit_note_number,
          description: `Credit Note: ${c.reason}`,
          debit: '—',
          credit: formatCurrency(c.amount, currency),
        });
      });
    statementRows.sort((a, b) => a.date.localeCompare(b.date));
    generateFeeStatementPDF(
      school,
      `${learner.first_name} ${learner.surname}`,
      learner.admission_number,
      cls?.name ?? 'Unassigned',
      currency,
      summary,
      statementRows,
    );
    toast.success(`Downloaded ${currency} fee statement PDF`);
  };

  const handleDownloadReportCard = () => {
    const rows = results.map((r) => {
      const sub = db.subjects.find((s) => s.id === r.subject_id);
      return [
        sub?.code ?? '—',
        sub?.name ?? 'Subject',
        r.percentage !== null ? `${r.percentage}%` : '—',
        r.grade_symbol ?? '—',
        r.teacher_comment ?? '',
      ];
    });
    generateTablePDF(
      school,
      `Termly Academic Report Card — ${learner.first_name} ${learner.surname}`,
      `Admission No: ${learner.admission_number}  •  Class: ${cls?.name ?? ''} (${grade?.name ?? ''})`,
      ['Code', 'Subject', 'Mark (%)', 'Grade', 'Teacher Comment'],
      rows,
      `Report_Card_${learner.admission_number}`,
    );
    toast.success('Report card PDF downloaded');
  };

  return (
    <div className="space-y-5">
      <div className="no-print">
        <Link to="/learners" className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-900">
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Learners
        </Link>
      </div>

      {/* Hero Profile Header */}
      <Card className="p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="h-14 w-14 rounded-2xl bg-slate-900 text-white flex items-center justify-center text-lg font-semibold shrink-0">
              {getInitials(`${learner.first_name} ${learner.surname}`)}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl font-semibold text-slate-900 tracking-tight">
                  {learner.first_name} {learner.surname}
                </h1>
                <Badge variant={learner.enrollment_status === 'active' ? 'green' : 'default'} className="capitalize">
                  {learner.enrollment_status}
                </Badge>
              </div>
              <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
                <span className="font-mono font-medium text-slate-700">{learner.admission_number}</span>
                <span>•</span>
                <span>{cls?.name ?? 'Unassigned'} ({grade?.name ?? ''})</span>
                <span>•</span>
                <span className="capitalize">{learner.gender}</span>
                <span>•</span>
                <span>DOB: {formatDate(learner.date_of_birth)}</span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-2 no-print">
            {canRecordFees && (
              <Button size="sm" onClick={() => setPayOpen(true)}>
                <Wallet className="h-3.5 w-3.5" /> Record Payment
              </Button>
            )}
            {isAdmin && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setTargetGradeId(learner.current_grade_id ?? '');
                  setTargetClassId(learner.current_class_id ?? '');
                  setPlacementOpen(true);
                }}
              >
                Promote / Transfer / Status
              </Button>
            )}
          </div>
        </div>

        {/* Quick Answer Strip (Core Objectives!) */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mt-5 pt-4 border-t border-slate-100">
          <div className="rounded-lg bg-slate-50 p-3">
            <div className="text-[11px] text-slate-500">Registered Subjects</div>
            <div className="text-lg font-semibold text-slate-900 mt-0.5 tabular-nums">
              {activeSubjectRegs.length}
              {grade && <span className="text-xs font-normal text-slate-500"> (min {grade.min_subjects})</span>}
            </div>
          </div>
          {canViewFinance && (
            <>
              <div className="rounded-lg bg-slate-50 p-3">
                <div className="text-[11px] text-slate-500">USD Outstanding Balance</div>
                <div className={`text-lg font-semibold mt-0.5 tabular-nums ${feeAccount.by_currency.USD.outstanding_balance > 0 ? 'text-amber-700' : 'text-emerald-700'}`}>
                  {formatCurrency(feeAccount.by_currency.USD.outstanding_balance, 'USD')}
                </div>
              </div>
              <div className="rounded-lg bg-slate-50 p-3">
                <div className="text-[11px] text-slate-500">ZWG Outstanding Balance</div>
                <div className={`text-lg font-semibold mt-0.5 tabular-nums ${feeAccount.by_currency.ZWG.outstanding_balance > 0 ? 'text-amber-700' : 'text-emerald-700'}`}>
                  {formatCurrency(feeAccount.by_currency.ZWG.outstanding_balance, 'ZWG')}
                </div>
              </div>
            </>
          )}
          <div className="rounded-lg bg-slate-50 p-3">
            <div className="text-[11px] text-slate-500">Attendance Rate</div>
            <div className="text-lg font-semibold text-slate-900 mt-0.5 tabular-nums">
              {attendanceRows.length > 0
                ? `${Math.round(((attCounts.present + attCounts.late + attCounts.excused) / attendanceRows.length) * 100)}%`
                : '—'}
            </div>
          </div>
        </div>
      </Card>

      {/* Tabs */}
      <Tabs defaultValue="subjects">
        <TabsList>
          <TabsTrigger value="subjects"><BookOpen className="h-3.5 w-3.5" /> Subjects ({activeSubjectRegs.length})</TabsTrigger>
          {canViewFinance && <TabsTrigger value="fees"><Wallet className="h-3.5 w-3.5" /> Fee Account</TabsTrigger>}
          <TabsTrigger value="guardians"><User className="h-3.5 w-3.5" /> Guardians ({guardianLinks.length})</TabsTrigger>
          <TabsTrigger value="attendance"><CalendarCheck className="h-3.5 w-3.5" /> Attendance</TabsTrigger>
          <TabsTrigger value="academics"><GraduationCap className="h-3.5 w-3.5" /> Academics</TabsTrigger>
          <TabsTrigger value="details"><Lock className="h-3.5 w-3.5" /> Details &amp; History</TabsTrigger>
        </TabsList>

        {/* SUBJECTS TAB */}
        <TabsContent value="subjects">
          <Card>
            <CardHeader className="flex-row items-center justify-between space-y-0">
              <div>
                <CardTitle>Individual Subject Registration</CardTitle>
                <CardDescription>
                  Total registered subjects: <strong className="text-slate-900">{activeSubjectRegs.length}</strong>
                  {grade && activeSubjectRegs.length < grade.min_subjects && (
                    <span className="ml-2 text-amber-700 font-medium">
                      • Below minimum ({grade.min_subjects}) expected for {grade.name}
                    </span>
                  )}
                </CardDescription>
              </div>
              {isAdmin && (
                <Button size="sm" onClick={() => setAddSubOpen(true)}>
                  <Plus className="h-3.5 w-3.5" /> Add Subject
                </Button>
              )}
            </CardHeader>
            <TableWrapper>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Code</TableHead>
                    <TableHead>Subject</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead>Effective Date</TableHead>
                    <TableHead>Status</TableHead>
                    {isAdmin && <TableHead className="text-right">Action</TableHead>}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {activeSubjectRegs.map((reg) => {
                    const sub = db.subjects.find((s) => s.id === reg.subject_id);
                    return (
                      <TableRow key={reg.id}>
                        <TableCell className="font-mono text-xs text-slate-500">{sub?.code}</TableCell>
                        <TableCell className="font-medium text-slate-900">{sub?.name}</TableCell>
                        <TableCell className="text-xs text-slate-600">{sub?.category}</TableCell>
                        <TableCell className="text-xs text-slate-500">{formatDate(reg.effective_from)}</TableCell>
                        <TableCell><Badge variant="green">Registered</Badge></TableCell>
                        {isAdmin && (
                          <TableCell className="text-right">
                            <Button
                              variant="ghost"
                              size="sm"
                              className="text-red-600 hover:bg-red-50 hover:text-red-700"
                              onClick={() => handleDropSubject(reg.id, sub?.name ?? 'subject')}
                            >
                              <Trash2 className="h-3.5 w-3.5" /> Drop
                            </Button>
                          </TableCell>
                        )}
                      </TableRow>
                    );
                  })}
                  {activeSubjectRegs.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center text-xs text-slate-500 py-8">
                        No subjects registered yet.
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </TableWrapper>
            <div className="px-5 py-3 border-t border-slate-100 bg-slate-50/70 flex items-center justify-between text-xs font-semibold text-slate-900">
              <span>Total registered subjects</span>
              <span className="tabular-nums">{activeSubjectRegs.length}</span>
            </div>

            {historicalSubjectRegs.length > 0 && (
              <div className="px-5 py-4 border-t border-slate-200">
                <h4 className="text-xs font-semibold text-slate-600 mb-2">Historical / Dropped Subjects</h4>
                <div className="flex flex-wrap gap-2">
                  {historicalSubjectRegs.map((reg) => {
                    const sub = db.subjects.find((s) => s.id === reg.subject_id);
                    return (
                      <Badge key={reg.id} variant="default">
                        {sub?.name} — Dropped {formatDate(reg.effective_to)}
                      </Badge>
                    );
                  })}
                </div>
              </div>
            )}
          </Card>
        </TabsContent>

        {/* FEES TAB (Strictly Separated USD & ZWG) */}
        {canViewFinance && (
          <TabsContent value="fees" className="space-y-4">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {(['USD', 'ZWG'] as CurrencyCode[]).map((cur) => {
                const s = feeAccount.by_currency[cur];
                return (
                  <Card key={cur}>
                    <CardHeader className="flex-row items-center justify-between space-y-0">
                      <div>
                        <CardTitle>{cur} Financial Account</CardTitle>
                        <CardDescription>
                          Prev + Charges − Payments − Credits = Balance
                        </CardDescription>
                      </div>
                      <Button variant="outline" size="sm" onClick={() => handleDownloadStatement(cur)}>
                        <Download className="h-3.5 w-3.5" /> Statement PDF
                      </Button>
                    </CardHeader>
                    <CardContent className="space-y-2 text-xs">
                      <div className="flex justify-between py-1 border-b border-slate-100">
                        <span className="text-slate-500">Previous outstanding balance</span>
                        <span className="font-medium tabular-nums">{formatCurrency(s.previous_balance, cur)}</span>
                      </div>
                      <div className="flex justify-between py-1 border-b border-slate-100">
                        <span className="text-slate-500">Total fees charged</span>
                        <span className="font-medium tabular-nums">{formatCurrency(s.total_charged, cur)}</span>
                      </div>
                      <div className="flex justify-between py-1 border-b border-slate-100">
                        <span className="text-slate-500">Total payments received</span>
                        <span className="font-medium text-emerald-700 tabular-nums">− {formatCurrency(s.total_paid, cur)}</span>
                      </div>
                      <div className="flex justify-between py-1 border-b border-slate-100">
                        <span className="text-slate-500">Approved discounts / credits</span>
                        <span className="font-medium text-blue-700 tabular-nums">− {formatCurrency(s.total_credits, cur)}</span>
                      </div>
                      <div className="flex justify-between pt-2 text-sm font-semibold">
                        <span className="text-slate-900">Current Outstanding Balance ({cur})</span>
                        <span className={`tabular-nums ${s.outstanding_balance > 0 ? 'text-amber-700' : 'text-emerald-700'}`}>
                          {formatCurrency(s.outstanding_balance, cur)}
                        </span>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>

            <Card>
              <CardHeader>
                <CardTitle>Payment &amp; Receipt History</CardTitle>
              </CardHeader>
              <TableWrapper>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Receipt</TableHead>
                      <TableHead>Date</TableHead>
                      <TableHead>Method</TableHead>
                      <TableHead>Reference</TableHead>
                      <TableHead className="text-right">Amount</TableHead>
                      <TableHead className="text-right">Receipt PDF</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {payments.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={6} className="text-center text-xs text-slate-500 py-6">
                          No payments recorded yet.
                        </TableCell>
                      </TableRow>
                    ) : (
                      payments.map((p) => {
                        const rcp = receipts.find((r) => r.payment_id === p.id);
                        return (
                          <TableRow key={p.id}>
                            <TableCell className="font-mono text-xs">{rcp?.receipt_number ?? '—'}</TableCell>
                            <TableCell className="text-xs">{formatDate(p.payment_date)}</TableCell>
                            <TableCell><Badge>{PAYMENT_METHOD_LABELS[p.payment_method]}</Badge></TableCell>
                            <TableCell className="font-mono text-xs text-slate-500">{p.transaction_reference ?? '—'}</TableCell>
                            <TableCell className="text-right font-semibold tabular-nums text-emerald-700">
                              {formatCurrency(p.amount, p.currency)}
                            </TableCell>
                            <TableCell className="text-right">
                              {rcp && (
                                <Button variant="outline" size="sm" onClick={() => setActiveReceipt(rcp)}>
                                  <ReceiptIcon className="h-3.5 w-3.5" /> View
                                </Button>
                              )}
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
        )}

        {/* GUARDIANS TAB */}
        <TabsContent value="guardians">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {guardianLinks.map((link) => {
              const g = db.guardians.find((x) => x.id === link.guardian_id);
              if (!g) return null;
              const siblings = db.learner_guardians
                .filter((lg) => lg.guardian_id === g.id && lg.learner_id !== learner.id)
                .map((lg) => db.learners.find((l) => l.id === lg.learner_id))
                .filter(Boolean);
              return (
                <Card key={link.id}>
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <CardTitle>{g.full_name}</CardTitle>
                      <Badge variant="blue">{link.relationship}</Badge>
                    </div>
                    <CardDescription>{g.occupation ?? 'Parent / Guardian'}</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-2 text-xs">
                    <div className="flex justify-between"><span className="text-slate-500">Phone</span><span className="font-medium">{g.phone}</span></div>
                    <div className="flex justify-between"><span className="text-slate-500">Alt Phone</span><span className="font-medium">{g.alternative_phone ?? '—'}</span></div>
                    <div className="flex justify-between"><span className="text-slate-500">Email</span><span className="font-medium">{g.email ?? '—'}</span></div>
                    <div className="flex justify-between"><span className="text-slate-500">Emergency</span><span className="font-medium">{g.emergency_contact ?? '—'}</span></div>
                    <div className="flex justify-between"><span className="text-slate-500">Address</span><span className="font-medium text-right">{g.residential_address ?? '—'}</span></div>
                    {siblings.length > 0 && (
                      <div className="pt-2 border-t border-slate-100">
                        <span className="text-slate-500 block mb-1">Other linked learners (siblings):</span>
                        <div className="flex flex-wrap gap-1.5">
                          {siblings.map((sib) => sib && (
                            <Link key={sib.id} to={`/learners/${sib.id}`}>
                              <Badge variant="purple">{sib.first_name} {sib.surname}</Badge>
                            </Link>
                          ))}
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>
              );
            })}
            {guardianLinks.length === 0 && (
              <Card className="p-8 text-center text-xs text-slate-500">No guardians linked yet.</Card>
            )}
          </div>
        </TabsContent>

        {/* ATTENDANCE TAB */}
        <TabsContent value="attendance">
          <Card>
            <CardHeader>
              <CardTitle>Attendance History</CardTitle>
              <CardDescription>
                Present: {attCounts.present} • Late: {attCounts.late} • Excused: {attCounts.excused} • Absent: {attCounts.absent}
              </CardDescription>
            </CardHeader>
            <TableWrapper>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Date</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Reason / Notes</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {attendanceRows.length === 0 ? (
                    <TableRow><TableCell colSpan={3} className="text-center text-xs text-slate-500 py-6">No attendance records yet.</TableCell></TableRow>
                  ) : (
                    attendanceRows.map((a) => (
                      <TableRow key={a.id}>
                        <TableCell className="text-xs font-medium">{formatDate(a.attendance_date)}</TableCell>
                        <TableCell>
                          <Badge variant={a.status === 'present' ? 'green' : a.status === 'absent' ? 'red' : a.status === 'late' ? 'amber' : 'blue'} className="capitalize">
                            {a.status}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-xs text-slate-500">{a.reason ?? '—'}</TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </TableWrapper>
          </Card>
        </TabsContent>

        {/* ACADEMICS TAB */}
        <TabsContent value="academics">
          <Card>
            <CardHeader className="flex-row items-center justify-between space-y-0">
              <div>
                <CardTitle>Academic Performance Records</CardTitle>
                <CardDescription>Marks, configurable grades &amp; termly report card</CardDescription>
              </div>
              <Button variant="outline" size="sm" onClick={handleDownloadReportCard} disabled={results.length === 0}>
                <Download className="h-3.5 w-3.5" /> Report Card PDF
              </Button>
            </CardHeader>
            <TableWrapper>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Subject</TableHead>
                    <TableHead>Mark (%)</TableHead>
                    <TableHead>Grade</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Teacher Comment</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {results.length === 0 ? (
                    <TableRow><TableCell colSpan={5} className="text-center text-xs text-slate-500 py-6">No examination results recorded yet.</TableCell></TableRow>
                  ) : (
                    results.map((r) => {
                      const sub = db.subjects.find((s) => s.id === r.subject_id);
                      return (
                        <TableRow key={r.id}>
                          <TableCell className="font-medium text-slate-900">{sub?.name}</TableCell>
                          <TableCell className="tabular-nums font-semibold">{r.percentage ?? '—'}%</TableCell>
                          <TableCell><Badge variant="blue">{r.grade_symbol ?? '—'}</Badge></TableCell>
                          <TableCell><Badge variant={r.status === 'published' ? 'green' : 'amber'} className="capitalize">{r.status}</Badge></TableCell>
                          <TableCell className="text-xs text-slate-600">{r.teacher_comment ?? '—'}</TableCell>
                        </TableRow>
                      );
                    })
                  )}
                </TableBody>
              </Table>
            </TableWrapper>
          </Card>
        </TabsContent>

        {/* DETAILS & RESTRICTED NOTES TAB */}
        <TabsContent value="details" className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <Card>
              <CardHeader>
                <CardTitle>Personal &amp; Enrollment History</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-xs">
                <div className="flex justify-between"><span className="text-slate-500">Nationality</span><span>{learner.nationality ?? 'Zimbabwean'}</span></div>
                <div className="flex justify-between"><span className="text-slate-500">Admission Date</span><span>{formatDate(learner.admission_date)}</span></div>
                <div className="flex justify-between"><span className="text-slate-500">Previous School</span><span>{learner.previous_school ?? '—'}</span></div>
                <div className="flex justify-between"><span className="text-slate-500">Address</span><span className="text-right">{learner.residential_address ?? '—'}</span></div>
                <div className="pt-3 border-t border-slate-100">
                  <div className="font-semibold text-slate-700 mb-2">Class Placement History</div>
                  {enrollmentHistory.map((e) => {
                    const ec = db.classes.find((c) => c.id === e.class_id);
                    const ey = db.academic_years.find((y) => y.id === e.academic_year_id);
                    return (
                      <div key={e.id} className="flex justify-between py-1 text-[11px] border-b border-slate-50 last:border-0">
                        <span>{ec?.name} ({ey?.name})</span>
                        <span className="capitalize text-slate-500">{e.status} • {formatDate(e.enrollment_date)}</span>
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>

            {canSeeSensitive ? (
              <Card className="border-amber-200/80">
                <CardHeader className="flex-row items-center justify-between space-y-0">
                  <div>
                    <CardTitle className="flex items-center gap-1.5 text-amber-900">
                      <Lock className="h-3.5 w-3.5" /> Restricted Medical &amp; SEN Notes
                    </CardTitle>
                    <CardDescription>Visible only to School Administrator &amp; School Head</CardDescription>
                  </div>
                  {isAdmin && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setMedInput(sensitiveNotes?.medical_information ?? '');
                        setSenInput(sensitiveNotes?.special_education_notes ?? '');
                        setEditNotesOpen(true);
                      }}
                    >
                      Edit
                    </Button>
                  )}
                </CardHeader>
                <CardContent className="space-y-3 text-xs">
                  <div>
                    <div className="font-medium text-slate-500">Medical Information</div>
                    <p className="mt-1 text-slate-800">{sensitiveNotes?.medical_information || 'None recorded.'}</p>
                  </div>
                  <div>
                    <div className="font-medium text-slate-500">Allergies</div>
                    <p className="mt-1 text-slate-800">{sensitiveNotes?.allergies || 'None recorded.'}</p>
                  </div>
                  <div>
                    <div className="font-medium text-slate-500">Special Educational Support Notes</div>
                    <p className="mt-1 text-slate-800">{sensitiveNotes?.special_education_notes || 'None recorded.'}</p>
                  </div>
                </CardContent>
              </Card>
            ) : (
              <Card className="p-6 flex items-center gap-3 text-xs text-slate-500">
                <Lock className="h-5 w-5 text-slate-400 shrink-0" />
                Medical and Special Educational Support notes are restricted to School Administrators and School Heads.
              </Card>
            )}
          </div>
        </TabsContent>
      </Tabs>

      {/* Add Subject Modal */}
      <Dialog open={addSubOpen} onOpenChange={setAddSubOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Register Subject for {learner.first_name}</DialogTitle>
            <DialogDescription>Duplicate active registrations are automatically prevented.</DialogDescription>
          </DialogHeader>
          <DialogBody className="space-y-3">
            <Label htmlFor="add-sub">Select Subject</Label>
            <Select id="add-sub" value={newSubjectId} onChange={(e) => setNewSubjectId(e.target.value)}>
              <option value="">— Choose a subject —</option>
              {availableSubjects.map((s) => (
                <option key={s.id} value={s.id}>{s.code} — {s.name} ({s.category})</option>
              ))}
            </Select>
          </DialogBody>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAddSubOpen(false)}>Cancel</Button>
            <Button onClick={handleAddSubject} disabled={!newSubjectId}>Register Subject</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Quick Payment Modal */}
      <Dialog open={payOpen} onOpenChange={setPayOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Record Payment — {learner.first_name} {learner.surname}</DialogTitle>
            <DialogDescription>
              USD Bal: {formatCurrency(feeAccount.by_currency.USD.outstanding_balance, 'USD')} • ZWG Bal: {formatCurrency(feeAccount.by_currency.ZWG.outstanding_balance, 'ZWG')}
            </DialogDescription>
          </DialogHeader>
          <DialogBody className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label>Currency</Label>
                <Select value={payCurrency} onChange={(e) => setPayCurrency(e.target.value as CurrencyCode)}>
                  <option value="USD">USD</option>
                  <option value="ZWG">ZWG</option>
                </Select>
              </div>
              <div className="space-y-1">
                <Label>Amount Received</Label>
                <Input type="number" min="0" step="0.01" value={payAmount} onChange={(e) => setPayAmount(e.target.value)} placeholder="0.00" />
              </div>
            </div>
            <div className="space-y-1">
              <Label>Payment Method</Label>
              <Select value={payMethod} onChange={(e) => setPayMethod(e.target.value as PaymentMethod)}>
                <option value="cash">Cash</option>
                <option value="ecocash">EcoCash</option>
                <option value="bank_transfer">Bank Transfer</option>
                <option value="innbucks">InnBucks</option>
                <option value="onemoney">OneMoney</option>
                <option value="other">Other</option>
              </Select>
            </div>
            <div className="space-y-1">
              <Label>Transaction Reference</Label>
              <Input value={payRef} onChange={(e) => setPayRef(e.target.value)} placeholder="e.g. EC261015.0912.A104" />
            </div>
            <div className="space-y-1">
              <Label>Payer Name</Label>
              <Input value={payPayer} onChange={(e) => setPayPayer(e.target.value)} placeholder="Parent / Guardian name" />
            </div>
          </DialogBody>
          <DialogFooter>
            <Button variant="outline" onClick={() => setPayOpen(false)}>Cancel</Button>
            <Button onClick={handleRecordPayment}>Record &amp; Issue Receipt</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Placement Dialog */}
      <Dialog open={placementOpen} onOpenChange={setPlacementOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Update Learner Placement / Status</DialogTitle>
            <DialogDescription>Historical enrollments and financial records are preserved.</DialogDescription>
          </DialogHeader>
          <DialogBody className="space-y-3">
            <div className="space-y-1">
              <Label>Action</Label>
              <Select value={placementAction} onChange={(e) => setPlacementAction(e.target.value as typeof placementAction)}>
                <option value="transfer">Transfer Class / Stream</option>
                <option value="promote">Promote to Next Grade</option>
                <option value="withdraw">Withdraw Learner</option>
                <option value="archive">Archive Former Learner</option>
              </Select>
            </div>
            {(placementAction === 'transfer' || placementAction === 'promote') && (
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label>Target Grade</Label>
                  <Select value={targetGradeId} onChange={(e) => setTargetGradeId(e.target.value)}>
                    {db.grades.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
                  </Select>
                </div>
                <div className="space-y-1">
                  <Label>Target Class</Label>
                  <Select value={targetClassId} onChange={(e) => setTargetClassId(e.target.value)}>
                    {db.classes.filter((c) => !targetGradeId || c.grade_id === targetGradeId).map((c) => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </Select>
                </div>
              </div>
            )}
            <div className="space-y-1">
              <Label>Reason / Remarks</Label>
              <Textarea value={placementReason} onChange={(e) => setPlacementReason(e.target.value)} />
            </div>
          </DialogBody>
          <DialogFooter>
            <Button variant="outline" onClick={() => setPlacementOpen(false)}>Cancel</Button>
            <Button onClick={handlePlacement}>Confirm Update</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Sensitive Notes */}
      <Dialog open={editNotesOpen} onOpenChange={setEditNotesOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Edit Restricted Medical &amp; SEN Notes</DialogTitle>
          </DialogHeader>
          <DialogBody className="space-y-3">
            <div className="space-y-1">
              <Label>Medical Information</Label>
              <Textarea value={medInput} onChange={(e) => setMedInput(e.target.value)} />
            </div>
            <div className="space-y-1">
              <Label>Special Educational Support Notes</Label>
              <Textarea value={senInput} onChange={(e) => setSenInput(e.target.value)} />
            </div>
          </DialogBody>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditNotesOpen(false)}>Cancel</Button>
            <Button
              onClick={() => {
                if (!user) return;
                updateLearner(user, learner.id, {}, { medical_information: medInput, special_education_notes: senInput });
                toast.success('Restricted notes saved');
                setEditNotesOpen(false);
              }}
            >
              Save Notes
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ReceiptDialog receipt={activeReceipt} open={!!activeReceipt} onOpenChange={(o) => !o && setActiveReceipt(null)} />
    </div>
  );
}
