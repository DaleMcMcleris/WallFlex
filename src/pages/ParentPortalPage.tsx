import React, { useMemo, useState } from 'react';
import { Bell, BookOpen, CalendarCheck, GraduationCap, Receipt as ReceiptIcon, Wallet } from 'lucide-react';
import { useDb } from '@/contexts/DbContext';
import { useAuth } from '@/contexts/AuthContext';
import { computeLearnerFeeAccount } from '@/lib/db/calculations';
import { formatCurrency, formatDate, getInitials, PAYMENT_METHOD_LABELS } from '@/lib/utils';
import { ReceiptDialog } from '@/components/ReceiptDialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { PageHeader, Table, TableBody, TableCell, TableHead, TableHeader, TableRow, TableWrapper } from '@/components/ui/table';
import type { Receipt } from '@/types/database';

export function ParentPortalPage() {
  const { db } = useDb();
  const { user, hasRole } = useAuth();
  const [activeReceipt, setActiveReceipt] = useState<Receipt | null>(null);

  // Admins preview Grace Moyo's linked family; parents strictly see ONLY their own linked learners
  const guardianId = user?.guardian_id ?? (hasRole('school_admin') ? 'gd-1' : null);
  const guardian = db.guardians.find((g) => g.id === guardianId);

  const linkedLearners = useMemo(() => {
    if (!guardianId) return [];
    const ids = db.learner_guardians
      .filter((lg) => lg.guardian_id === guardianId)
      .map((lg) => lg.learner_id);
    return db.learners.filter((l) => ids.includes(l.id));
  }, [db.learner_guardians, db.learners, guardianId]);

  const [selectedId, setSelectedId] = useState(linkedLearners[0]?.id ?? '');
  const learner = linkedLearners.find((l) => l.id === selectedId) ?? linkedLearners[0];

  const visibleAnnouncements = db.announcements.filter((a) => a.audience.includes('parent'));

  if (!learner) {
    return (
      <Card className="p-10 text-center">
        <p className="text-sm text-slate-600">No learners are currently linked to this parent/guardian account.</p>
      </Card>
    );
  }

  const cls = db.classes.find((c) => c.id === learner.current_class_id);
  const grade = db.grades.find((g) => g.id === learner.current_grade_id);
  const feeAccount = computeLearnerFeeAccount(db, learner.id);
  const subjects = db.learner_subjects.filter((ls) => ls.learner_id === learner.id && ls.status === 'registered');
  const payments = db.payments.filter((p) => p.learner_id === learner.id && !p.is_reversed);
  const receipts = db.receipts.filter((r) => r.learner_id === learner.id);
  const attendance = db.attendance.filter((a) => a.learner_id === learner.id);
  // Parents ONLY see published results!
  const publishedResults = db.examination_results.filter(
    (r) => r.learner_id === learner.id && r.status === 'published',
  );

  return (
    <div className="space-y-5">
      <PageHeader
        title={`Parent & Guardian Portal`}
        description={`Signed in as ${guardian?.full_name ?? user?.full_name} • Viewing ${linkedLearners.length} linked learner${linkedLearners.length === 1 ? '' : 's'}`}
      />

      {/* Sibling Switcher */}
      <div className="flex flex-wrap gap-2">
        {linkedLearners.map((l) => {
          const c = db.classes.find((x) => x.id === l.current_class_id);
          const active = l.id === learner.id;
          return (
            <button
              key={l.id}
              onClick={() => setSelectedId(l.id)}
              className={`flex items-center gap-3 rounded-xl border px-4 py-2.5 text-left transition-all cursor-pointer ${
                active
                  ? 'border-blue-600 bg-blue-50/70 shadow-xs'
                  : 'border-slate-200 bg-white hover:border-slate-300'
              }`}
            >
              <div className="h-9 w-9 rounded-full bg-slate-900 text-white text-xs font-semibold flex items-center justify-center">
                {getInitials(`${l.first_name} ${l.surname}`)}
              </div>
              <div>
                <div className="text-xs font-semibold text-slate-900">{l.first_name} {l.surname}</div>
                <div className="text-[11px] text-slate-500">{l.admission_number} • {c?.name}</div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="p-4">
          <div className="flex items-center gap-2 text-xs text-slate-500"><Wallet className="h-3.5 w-3.5 text-blue-600" /> USD Balance</div>
          <div className={`mt-1 text-xl font-semibold tabular-nums ${feeAccount.by_currency.USD.outstanding_balance > 0 ? 'text-amber-700' : 'text-emerald-700'}`}>
            {formatCurrency(feeAccount.by_currency.USD.outstanding_balance, 'USD')}
          </div>
          <div className="text-[11px] text-slate-400 mt-1">
            Paid: {formatCurrency(feeAccount.by_currency.USD.total_paid, 'USD')} of {formatCurrency(feeAccount.by_currency.USD.total_charged + feeAccount.by_currency.USD.previous_balance, 'USD')}
          </div>
        </Card>
        <Card className="p-4">
          <div className="flex items-center gap-2 text-xs text-slate-500"><Wallet className="h-3.5 w-3.5 text-indigo-600" /> ZWG Balance</div>
          <div className={`mt-1 text-xl font-semibold tabular-nums ${feeAccount.by_currency.ZWG.outstanding_balance > 0 ? 'text-amber-700' : 'text-emerald-700'}`}>
            {formatCurrency(feeAccount.by_currency.ZWG.outstanding_balance, 'ZWG')}
          </div>
          <div className="text-[11px] text-slate-400 mt-1">
            Paid: {formatCurrency(feeAccount.by_currency.ZWG.total_paid, 'ZWG')}
          </div>
        </Card>
        <Card className="p-4">
          <div className="flex items-center gap-2 text-xs text-slate-500"><BookOpen className="h-3.5 w-3.5 text-emerald-600" /> Registered Subjects</div>
          <div className="mt-1 text-xl font-semibold text-slate-900 tabular-nums">{subjects.length} subjects</div>
          <div className="text-[11px] text-slate-400 mt-1">{cls?.name} ({grade?.name})</div>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Registered Subjects */}
        <Card>
          <CardHeader><CardTitle className="flex items-center gap-2"><BookOpen className="h-4 w-4 text-blue-600" /> Registered Subjects ({subjects.length})</CardTitle></CardHeader>
          <CardContent className="flex flex-wrap gap-2">
            {subjects.map((reg) => {
              const sub = db.subjects.find((s) => s.id === reg.subject_id);
              return <Badge key={reg.id} variant="blue">{sub?.name}</Badge>;
            })}
          </CardContent>
        </Card>

        {/* Attendance Snapshot */}
        <Card>
          <CardHeader><CardTitle className="flex items-center gap-2"><CalendarCheck className="h-4 w-4 text-emerald-600" /> Recent Attendance</CardTitle></CardHeader>
          <CardContent className="text-xs space-y-1.5">
            {attendance.length === 0 ? (
              <p className="text-slate-500">No attendance recorded yet.</p>
            ) : (
              attendance.slice(0, 5).map((a) => (
                <div key={a.id} className="flex justify-between py-1 border-b border-slate-100 last:border-0">
                  <span>{formatDate(a.attendance_date)}</span>
                  <Badge variant={a.status === 'present' ? 'green' : a.status === 'absent' ? 'red' : 'amber'} className="capitalize">{a.status}</Badge>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>

      {/* Payment History & Receipts */}
      <Card>
        <CardHeader>
          <CardTitle>Payment History &amp; Receipts</CardTitle>
          <CardDescription>Click any receipt to preview, print, or download PDF</CardDescription>
        </CardHeader>
        <TableWrapper>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Receipt</TableHead>
                <TableHead>Date</TableHead>
                <TableHead>Method</TableHead>
                <TableHead className="text-right">Amount</TableHead>
                <TableHead className="text-right">Receipt</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {payments.map((p) => {
                const rcp = receipts.find((r) => r.payment_id === p.id);
                return (
                  <TableRow key={p.id}>
                    <TableCell className="font-mono text-xs">{rcp?.receipt_number ?? '—'}</TableCell>
                    <TableCell className="text-xs">{formatDate(p.payment_date)}</TableCell>
                    <TableCell><Badge>{PAYMENT_METHOD_LABELS[p.payment_method]}</Badge></TableCell>
                    <TableCell className="text-right font-semibold text-emerald-700 tabular-nums">{formatCurrency(p.amount, p.currency)}</TableCell>
                    <TableCell className="text-right">
                      {rcp && (
                        <Button variant="outline" size="sm" onClick={() => setActiveReceipt(rcp)}>
                          <ReceiptIcon className="h-3.5 w-3.5" /> View
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </TableWrapper>
      </Card>

      {/* Published Report Card */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><GraduationCap className="h-4 w-4 text-blue-600" /> Published Academic Results</CardTitle>
          <CardDescription>Only officially published term results are visible to parents</CardDescription>
        </CardHeader>
        <TableWrapper>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Subject</TableHead>
                <TableHead>Mark (%)</TableHead>
                <TableHead>Grade</TableHead>
                <TableHead>Comment</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {publishedResults.length === 0 ? (
                <TableRow><TableCell colSpan={4} className="text-center text-xs text-slate-500 py-6">No results published yet.</TableCell></TableRow>
              ) : (
                publishedResults.map((r) => {
                  const sub = db.subjects.find((s) => s.id === r.subject_id);
                  return (
                    <TableRow key={r.id}>
                      <TableCell className="font-medium">{sub?.name}</TableCell>
                      <TableCell className="tabular-nums font-semibold">{r.percentage}%</TableCell>
                      <TableCell><Badge variant="green">{r.grade_symbol}</Badge></TableCell>
                      <TableCell className="text-xs text-slate-600">{r.teacher_comment ?? '—'}</TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </TableWrapper>
      </Card>

      {/* Announcements */}
      <Card>
        <CardHeader><CardTitle className="flex items-center gap-2"><Bell className="h-4 w-4 text-blue-600" /> School Announcements</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          {visibleAnnouncements.map((a) => (
            <div key={a.id} className="rounded-lg border border-slate-100 bg-slate-50/70 p-3.5">
              <div className="text-xs font-semibold text-slate-900">{a.title}</div>
              <p className="text-xs text-slate-600 mt-1 leading-relaxed">{a.body}</p>
            </div>
          ))}
        </CardContent>
      </Card>

      <ReceiptDialog receipt={activeReceipt} open={!!activeReceipt} onOpenChange={(o) => !o && setActiveReceipt(null)} />
    </div>
  );
}
