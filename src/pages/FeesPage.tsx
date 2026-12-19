import React, { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import {
  AlertCircle,
  ArrowRightLeft,
  Download,
  FilePlus2,
  Plus,
  Receipt as ReceiptIcon,
  Trash2,
  Wallet,
} from 'lucide-react';
import { useDb } from '@/contexts/DbContext';
import { useAuth } from '@/contexts/AuthContext';
import {
  createFeeCategory,
  createFeeStructure,
  createLearnerInvoice,
  issueCreditNote,
  recordExchangeRate,
  recordPayment,
  removeFeeCategory,
} from '@/lib/db/store';
import { computeLearnerFeeAccount, computeSchoolCurrencySummary } from '@/lib/db/calculations';
import { downloadCSV, generateTablePDF } from '@/lib/exports';
import { formatCurrency, formatDate, PAYMENT_METHOD_LABELS, todayISO } from '@/lib/utils';
import { ReceiptDialog } from '@/components/ReceiptDialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input, Label, Select, Textarea } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogBody, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { PageHeader, Table, TableBody, TableCell, TableHead, TableHeader, TableRow, TableWrapper } from '@/components/ui/table';
import type { CurrencyCode, PaymentMethod, Receipt } from '@/types/database';

export function FeesPage() {
  const { db, school, currentAcademicYear, currentTerm, selectedYearId, selectedTermId } = useDb();
  const { user, hasRole } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const canWrite = hasRole('school_admin', 'bursar');

  const [currencyTab, setCurrencyTab] = useState<CurrencyCode>('USD');
  const [balanceFilter, setBalanceFilter] = useState<'all' | 'owing' | 'zero'>('all');
  const [search, setSearch] = useState('');

  // Dialogs
  const [payOpen, setPayOpen] = useState(false);
  const [invOpen, setInvOpen] = useState(false);
  const [catOpen, setCatOpen] = useState(false);
  const [structOpen, setStructOpen] = useState(false);
  const [creditOpen, setCreditOpen] = useState(false);
  const [fxOpen, setFxOpen] = useState(false);
  const [activeReceipt, setActiveReceipt] = useState<Receipt | null>(null);

  // Payment form state
  const [pLearner, setPLearner] = useState('');
  const [pCurrency, setPCurrency] = useState<CurrencyCode>('USD');
  const [pAmount, setPAmount] = useState('');
  const [pDate, setPDate] = useState(todayISO());
  const [pMethod, setPMethod] = useState<PaymentMethod>('ecocash');
  const [pRef, setPRef] = useState('');
  const [pPayer, setPPayer] = useState('');
  const [pAlloc, setPAlloc] = useState('General School Fees');
  const [pOrigCurr, setPOrigCurr] = useState<CurrencyCode>('USD');
  const [pOrigAmt, setPOrigAmt] = useState('');
  const [pFxRate, setPFxRate] = useState('');

  // Invoice form state
  const [iLearner, setILearner] = useState('');
  const [iCurrency, setICurrency] = useState<CurrencyCode>('USD');
  const [iPrevBal, setIPrevBal] = useState('0');
  const [iDesc, setIDesc] = useState('Term 3 Tuition Fees');
  const [iAmt, setIAmt] = useState('');
  const [iCat, setICat] = useState(db.fee_categories[0]?.id ?? '');
  const [iDue, setIDue] = useState('');

  // Category / Structure / Credit / FX state
  const [catName, setCatName] = useState('');
  const [catCode, setCatCode] = useState('');
  const [catMand, setCatMand] = useState(true);

  const [fsGrade, setFsGrade] = useState(db.grades[0]?.id ?? '');
  const [fsCat, setFsCat] = useState(db.fee_categories[0]?.id ?? '');
  const [fsCurrency, setFsCurrency] = useState<CurrencyCode>('USD');
  const [fsAmt, setFsAmt] = useState('');

  const [cnLearner, setCnLearner] = useState('');
  const [cnCurrency, setCnCurrency] = useState<CurrencyCode>('USD');
  const [cnAmt, setCnAmt] = useState('');
  const [cnReason, setCnReason] = useState('');

  const [fxRate, setFxRate] = useState('27.40');
  const [fxSource, setFxSource] = useState('RBZ Interbank Rate');

  useEffect(() => {
    if (searchParams.get('action') === 'pay' && canWrite) {
      setPayOpen(true);
      searchParams.delete('action');
      setSearchParams(searchParams, { replace: true });
    }
  }, [searchParams, setSearchParams, canWrite]);

  const filter = useMemo(
    () => ({ academicYearId: selectedYearId || undefined, termId: selectedTermId || undefined }),
    [selectedYearId, selectedTermId],
  );
  const usdSum = useMemo(() => computeSchoolCurrencySummary(db, 'USD', filter), [db, filter]);
  const zwgSum = useMemo(() => computeSchoolCurrencySummary(db, 'ZWG', filter), [db, filter]);

  const learnerAccounts = useMemo(() => {
    return db.learners
      .filter((l) => l.enrollment_status === 'active')
      .map((l) => {
        const acct = computeLearnerFeeAccount(db, l.id, filter).by_currency[currencyTab];
        const cls = db.classes.find((c) => c.id === l.current_class_id);
        return { learner: l, cls, acct };
      })
      .filter((row) => {
        if (search.trim()) {
          const q = search.toLowerCase();
          if (
            !`${row.learner.first_name} ${row.learner.surname}`.toLowerCase().includes(q) &&
            !row.learner.admission_number.toLowerCase().includes(q)
          ) {
            return false;
          }
        }
        if (balanceFilter === 'owing') return row.acct.outstanding_balance > 0.005;
        if (balanceFilter === 'zero')
          return (row.acct.total_charged > 0 || row.acct.total_paid > 0) && row.acct.outstanding_balance <= 0.005;
        return true;
      });
  }, [db, filter, currencyTab, balanceFilter, search]);

  const filteredPayments = db.payments.filter(
    (p) => (!selectedYearId || p.academic_year_id === selectedYearId) && (!selectedTermId || p.term_id === selectedTermId),
  );

  // Payment method summary (separated by currency!)
  const methodSummary = useMemo(() => {
    const map = new Map<string, { method: PaymentMethod; currency: CurrencyCode; count: number; total: number }>();
    filteredPayments
      .filter((p) => !p.is_reversed)
      .forEach((p) => {
        const k = `${p.payment_method}_${p.currency}`;
        const cur = map.get(k) ?? { method: p.payment_method, currency: p.currency, count: 0, total: 0 };
        cur.count++;
        cur.total += p.amount;
        map.set(k, cur);
      });
    return Array.from(map.values());
  }, [filteredPayments]);

  const handleRecordPayment = () => {
    if (!user || !pLearner || !currentAcademicYear || !currentTerm) {
      toast.error('Please select a learner.');
      return;
    }
    const amt = Number(pAmount);
    if (!amt || amt <= 0) {
      toast.error('Enter a valid amount greater than 0.');
      return;
    }
    try {
      const inv = db.learner_invoices.find(
        (i) => i.learner_id === pLearner && i.currency === pCurrency && i.status !== 'paid' && i.status !== 'void',
      );
      const res = recordPayment(user, {
        learner_id: pLearner,
        academic_year_id: selectedYearId || currentAcademicYear.id,
        term_id: selectedTermId || currentTerm.id,
        payment_date: pDate,
        amount: amt,
        currency: pCurrency,
        payment_method: pMethod,
        transaction_reference: pRef,
        payer_name: pPayer,
        fee_allocation_label: pAlloc,
        invoice_id: inv?.id ?? null,
        original_currency: pOrigCurr,
        original_amount: pOrigAmt ? Number(pOrigAmt) : amt,
        exchange_rate_used: pOrigCurr !== pCurrency && pFxRate ? Number(pFxRate) : null,
      });
      toast.success(`Payment recorded — Receipt ${res.receipt.receipt_number}`);
      setPayOpen(false);
      setPAmount(''); setPRef(''); setPOrigAmt(''); setPFxRate('');
      setActiveReceipt(res.receipt);
    } catch (e) {
      toast.error((e as Error).message);
    }
  };

  const exportOutstandingPDF = () => {
    const owing = learnerAccounts.filter((r) => r.acct.outstanding_balance > 0.005);
    generateTablePDF(
      school,
      `Outstanding Fees Report (${currencyTab})`,
      `${owing.length} learners with outstanding ${currencyTab} balances`,
      ['Adm No.', 'Learner', 'Class', 'Prev Bal', 'Charged', 'Paid', 'Credits', 'Outstanding'],
      owing.map((r) => [
        r.learner.admission_number,
        `${r.learner.first_name} ${r.learner.surname}`,
        r.cls?.name ?? '—',
        formatCurrency(r.acct.previous_balance, currencyTab),
        formatCurrency(r.acct.total_charged, currencyTab),
        formatCurrency(r.acct.total_paid, currencyTab),
        formatCurrency(r.acct.total_credits, currencyTab),
        formatCurrency(r.acct.outstanding_balance, currencyTab),
      ]),
      `Outstanding_Fees_${currencyTab}`,
    );
    toast.success(`Exported ${currencyTab} outstanding fees PDF`);
  };

  return (
    <div>
      <PageHeader
        title="School Fees & Receipting"
        description="Strictly separated USD & ZWG ledgers, configurable fee categories, invoicing, payments & receipts"
        actions={
          canWrite ? (
            <>
              <Button variant="outline" size="sm" onClick={() => setCreditOpen(true)}>
                Credit Note
              </Button>
              <Button variant="outline" size="sm" onClick={() => setInvOpen(true)}>
                <FilePlus2 className="h-3.5 w-3.5" /> New Invoice
              </Button>
              <Button size="sm" onClick={() => setPayOpen(true)}>
                <Wallet className="h-3.5 w-3.5" /> Record Payment
              </Button>
            </>
          ) : undefined
        }
      />

      {/* Separated Currency Summary Strip */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-5">
        {[usdSum, zwgSum].map((s) => (
          <Card key={s.currency} className="p-4">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <Badge variant={s.currency === 'USD' ? 'blue' : 'purple'}>{s.currency} Ledger</Badge>
                <span className="text-xs text-slate-500">{s.collectionPercent.toFixed(1)}% collected</span>
              </div>
              <span className="text-xs text-slate-500">
                <strong className="text-amber-700">{s.learnersWithBalance}</strong> owing •{' '}
                <strong className="text-emerald-700">{s.learnersZeroBalance}</strong> zero bal
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2 text-xs">
              <div>
                <div className="text-slate-500">Total Billed</div>
                <div className="font-semibold text-sm text-slate-900 tabular-nums">{formatCurrency(s.totalExpected, s.currency)}</div>
              </div>
              <div>
                <div className="text-slate-500">Total Collected</div>
                <div className="font-semibold text-sm text-emerald-700 tabular-nums">{formatCurrency(s.totalCollected, s.currency)}</div>
              </div>
              <div>
                <div className="text-slate-500">Outstanding</div>
                <div className="font-semibold text-sm text-amber-700 tabular-nums">{formatCurrency(s.totalOutstanding, s.currency)}</div>
              </div>
            </div>
          </Card>
        ))}
      </div>

      <Tabs defaultValue="accounts">
        <TabsList>
          <TabsTrigger value="accounts">Learner Fee Accounts</TabsTrigger>
          <TabsTrigger value="payments">Payments &amp; Receipts ({filteredPayments.length})</TabsTrigger>
          <TabsTrigger value="structures">Fee Structures &amp; Categories</TabsTrigger>
          <TabsTrigger value="methods">Collection Summary &amp; FX</TabsTrigger>
        </TabsList>

        {/* LEARNER FEE ACCOUNTS */}
        <TabsContent value="accounts">
          <Card>
            <CardHeader className="flex-col sm:flex-row sm:items-center justify-between gap-3 space-y-0">
              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex rounded-lg bg-slate-100 p-0.5">
                  {(['USD', 'ZWG'] as CurrencyCode[]).map((cur) => (
                    <button
                      key={cur}
                      onClick={() => setCurrencyTab(cur)}
                      className={`px-3 py-1 text-xs font-semibold rounded-md cursor-pointer ${
                        currencyTab === cur ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500'
                      }`}
                    >
                      {cur}
                    </button>
                  ))}
                </div>
                <Select value={balanceFilter} onChange={(e) => setBalanceFilter(e.target.value as typeof balanceFilter)} className="w-40">
                  <option value="all">All Learners</option>
                  <option value="owing">With Balance Owing</option>
                  <option value="zero">Zero Balance (Settled)</option>
                </Select>
                <Input
                  placeholder="Search learner..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-48"
                />
              </div>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    downloadCSV(
                      `fee_balances_${currencyTab}`,
                      learnerAccounts.map((r) => ({
                        'Admission No': r.learner.admission_number,
                        Learner: `${r.learner.first_name} ${r.learner.surname}`,
                        Class: r.cls?.name ?? '',
                        Currency: currencyTab,
                        'Prev Balance': r.acct.previous_balance.toFixed(2),
                        Charged: r.acct.total_charged.toFixed(2),
                        Paid: r.acct.total_paid.toFixed(2),
                        Credits: r.acct.total_credits.toFixed(2),
                        Outstanding: r.acct.outstanding_balance.toFixed(2),
                      })),
                    )
                  }
                >
                  <Download className="h-3.5 w-3.5" /> CSV
                </Button>
                <Button variant="outline" size="sm" onClick={exportOutstandingPDF}>
                  <Download className="h-3.5 w-3.5" /> Outstanding PDF
                </Button>
              </div>
            </CardHeader>
            <TableWrapper>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Admission No.</TableHead>
                    <TableHead>Learner</TableHead>
                    <TableHead>Class</TableHead>
                    <TableHead className="text-right">Prev Bal</TableHead>
                    <TableHead className="text-right">Charged</TableHead>
                    <TableHead className="text-right">Paid</TableHead>
                    <TableHead className="text-right">Credits</TableHead>
                    <TableHead className="text-right">Outstanding ({currencyTab})</TableHead>
                    {canWrite && <TableHead className="text-right">Action</TableHead>}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {learnerAccounts.map(({ learner, cls, acct }) => (
                    <TableRow key={learner.id}>
                      <TableCell className="font-mono text-xs">{learner.admission_number}</TableCell>
                      <TableCell>
                        <Link to={`/learners/${learner.id}`} className="font-medium text-slate-900 hover:text-blue-600">
                          {learner.first_name} {learner.surname}
                        </Link>
                      </TableCell>
                      <TableCell className="text-xs text-slate-600">{cls?.name ?? '—'}</TableCell>
                      <TableCell className="text-right text-xs tabular-nums">{formatCurrency(acct.previous_balance, currencyTab)}</TableCell>
                      <TableCell className="text-right text-xs tabular-nums">{formatCurrency(acct.total_charged, currencyTab)}</TableCell>
                      <TableCell className="text-right text-xs tabular-nums text-emerald-700">{formatCurrency(acct.total_paid, currencyTab)}</TableCell>
                      <TableCell className="text-right text-xs tabular-nums text-blue-700">{formatCurrency(acct.total_credits, currencyTab)}</TableCell>
                      <TableCell className={`text-right text-xs font-semibold tabular-nums ${acct.outstanding_balance > 0 ? 'text-amber-700' : 'text-emerald-700'}`}>
                        {formatCurrency(acct.outstanding_balance, currencyTab)}
                      </TableCell>
                      {canWrite && (
                        <TableCell className="text-right">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              setPLearner(learner.id);
                              setPCurrency(currencyTab);
                              setPOrigCurr(currencyTab);
                              setPayOpen(true);
                            }}
                          >
                            Pay
                          </Button>
                        </TableCell>
                      )}
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableWrapper>
          </Card>
        </TabsContent>

        {/* PAYMENTS & RECEIPTS */}
        <TabsContent value="payments">
          <Card>
            <TableWrapper>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Receipt No.</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Learner</TableHead>
                    <TableHead>Method</TableHead>
                    <TableHead>Reference</TableHead>
                    <TableHead>Recorded By</TableHead>
                    <TableHead className="text-right">Amount</TableHead>
                    <TableHead className="text-right">Receipt</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredPayments.map((p) => {
                    const learner = db.learners.find((l) => l.id === p.learner_id);
                    const rcp = db.receipts.find((r) => r.payment_id === p.id);
                    return (
                      <TableRow key={p.id}>
                        <TableCell className="font-mono text-xs">{rcp?.receipt_number ?? '—'}</TableCell>
                        <TableCell className="text-xs whitespace-nowrap">{formatDate(p.payment_date)}</TableCell>
                        <TableCell>
                          <Link to={`/learners/${p.learner_id}`} className="font-medium text-slate-900 hover:text-blue-600">
                            {learner ? `${learner.first_name} ${learner.surname}` : '—'}
                          </Link>
                        </TableCell>
                        <TableCell><Badge>{PAYMENT_METHOD_LABELS[p.payment_method]}</Badge></TableCell>
                        <TableCell className="font-mono text-xs text-slate-500">{p.transaction_reference ?? '—'}</TableCell>
                        <TableCell className="text-xs text-slate-500">{p.recorded_by_name ?? 'Staff'}</TableCell>
                        <TableCell className="text-right font-semibold tabular-nums whitespace-nowrap text-emerald-700">
                          {formatCurrency(p.amount, p.currency)}
                        </TableCell>
                        <TableCell className="text-right">
                          {rcp && (
                            <Button variant="outline" size="sm" onClick={() => setActiveReceipt(rcp)}>
                              <ReceiptIcon className="h-3.5 w-3.5" /> View / Print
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
        </TabsContent>

        {/* FEE STRUCTURES & CATEGORIES */}
        <TabsContent value="structures" className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <Card>
            <CardHeader className="flex-row items-center justify-between space-y-0">
              <CardTitle>Fee Categories</CardTitle>
              {canWrite && <Button size="sm" variant="outline" onClick={() => setCatOpen(true)}><Plus className="h-3.5 w-3.5" /> Add Category</Button>}
            </CardHeader>
            <CardContent className="space-y-2">
              {db.fee_categories.filter((c) => c.is_active).map((fc) => (
                <div key={fc.id} className="flex items-center justify-between rounded-lg border border-slate-100 p-3 text-xs">
                  <div>
                    <div className="font-semibold text-slate-900">{fc.name} <span className="font-mono text-slate-400">({fc.code})</span></div>
                    <Badge variant={fc.is_mandatory ? 'blue' : 'default'} className="mt-1">
                      {fc.is_mandatory ? 'Mandatory' : 'Optional'}
                    </Badge>
                  </div>
                  {canWrite && (
                    <Button variant="ghost" size="sm" className="text-red-600" onClick={() => { if (!user) return; removeFeeCategory(user, fc.id); toast.success('Category updated'); }}>
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  )}
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex-row items-center justify-between space-y-0">
              <CardTitle>Configured Fee Structures</CardTitle>
              {canWrite && <Button size="sm" variant="outline" onClick={() => setStructOpen(true)}><Plus className="h-3.5 w-3.5" /> Add Rule</Button>}
            </CardHeader>
            <TableWrapper>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Grade</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead className="text-right">Amount</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {db.fee_structures.map((fs) => {
                    const g = db.grades.find((x) => x.id === fs.grade_id);
                    const fc = db.fee_categories.find((x) => x.id === fs.fee_category_id);
                    return (
                      <TableRow key={fs.id}>
                        <TableCell className="text-xs font-medium">{g?.name ?? 'All Grades'}</TableCell>
                        <TableCell className="text-xs">{fc?.name ?? 'Fee'}</TableCell>
                        <TableCell className="text-right font-semibold tabular-nums">
                          {formatCurrency(fs.amount, fs.currency)}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </TableWrapper>
          </Card>
        </TabsContent>

        {/* COLLECTION SUMMARY & FX */}
        <TabsContent value="methods" className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <Card>
            <CardHeader>
              <CardTitle>Payment Method Breakdown</CardTitle>
              <CardDescription>Aggregated separately per currency</CardDescription>
            </CardHeader>
            <TableWrapper>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Method</TableHead>
                    <TableHead>Currency</TableHead>
                    <TableHead className="text-center">Transactions</TableHead>
                    <TableHead className="text-right">Total</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {methodSummary.map((m) => (
                    <TableRow key={`${m.method}_${m.currency}`}>
                      <TableCell className="font-medium">{PAYMENT_METHOD_LABELS[m.method]}</TableCell>
                      <TableCell><Badge variant={m.currency === 'USD' ? 'blue' : 'purple'}>{m.currency}</Badge></TableCell>
                      <TableCell className="text-center tabular-nums">{m.count}</TableCell>
                      <TableCell className="text-right font-semibold tabular-nums">{formatCurrency(m.total, m.currency)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableWrapper>
          </Card>

          <Card>
            <CardHeader className="flex-row items-center justify-between space-y-0">
              <div>
                <CardTitle className="flex items-center gap-2"><ArrowRightLeft className="h-4 w-4 text-blue-600" /> Exchange Rate Audit Log</CardTitle>
                <CardDescription>Historical payments are never altered when rates change</CardDescription>
              </div>
              {canWrite && <Button size="sm" variant="outline" onClick={() => setFxOpen(true)}>Log Rate</Button>}
            </CardHeader>
            <TableWrapper>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Date</TableHead>
                    <TableHead>Rate (1 USD = ZWG)</TableHead>
                    <TableHead>Source</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {db.exchange_rates.map((r) => (
                    <TableRow key={r.id}>
                      <TableCell className="text-xs">{formatDate(r.effective_date)}</TableCell>
                      <TableCell className="font-semibold tabular-nums">1 USD = {r.rate.toFixed(2)} ZWG</TableCell>
                      <TableCell className="text-xs text-slate-500">{r.source ?? '—'}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableWrapper>
          </Card>
        </TabsContent>
      </Tabs>

      {/* RECORD PAYMENT MODAL */}
      <Dialog open={payOpen} onOpenChange={setPayOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Record School Fee Payment</DialogTitle>
            <DialogDescription>Automatically allocates funds, computes updated balance in the payment currency, and generates an official receipt.</DialogDescription>
          </DialogHeader>
          <DialogBody className="space-y-3">
            <div className="space-y-1">
              <Label>Learner *</Label>
              <Select value={pLearner} onChange={(e) => setPLearner(e.target.value)}>
                <option value="">— Select learner —</option>
                {db.learners.filter((l) => l.enrollment_status === 'active').map((l) => (
                  <option key={l.id} value={l.id}>{l.admission_number} — {l.first_name} {l.surname}</option>
                ))}
              </Select>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-1">
                <Label>Account Currency</Label>
                <Select value={pCurrency} onChange={(e) => { const c = e.target.value as CurrencyCode; setPCurrency(c); setPOrigCurr(c); }}>
                  <option value="USD">USD</option>
                  <option value="ZWG">ZWG</option>
                </Select>
              </div>
              <div className="space-y-1">
                <Label>Amount Applied *</Label>
                <Input type="number" step="0.01" min="0" value={pAmount} onChange={(e) => setPAmount(e.target.value)} placeholder="0.00" />
              </div>
              <div className="space-y-1">
                <Label>Payment Date</Label>
                <Input type="date" value={pDate} onChange={(e) => setPDate(e.target.value)} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label>Payment Method</Label>
                <Select value={pMethod} onChange={(e) => setPMethod(e.target.value as PaymentMethod)}>
                  <option value="cash">Cash</option>
                  <option value="ecocash">EcoCash</option>
                  <option value="bank_transfer">Bank Transfer</option>
                  <option value="innbucks">InnBucks</option>
                  <option value="onemoney">OneMoney</option>
                  <option value="cheque">Cheque</option>
                  <option value="other">Other</option>
                </Select>
              </div>
              <div className="space-y-1">
                <Label>Transaction Reference</Label>
                <Input value={pRef} onChange={(e) => setPRef(e.target.value)} placeholder="EC / Bank Ref / Till No." />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label>Payer Name</Label>
                <Input value={pPayer} onChange={(e) => setPPayer(e.target.value)} placeholder="Parent / Guardian" />
              </div>
              <div className="space-y-1">
                <Label>Fee Allocation</Label>
                <Input value={pAlloc} onChange={(e) => setPAlloc(e.target.value)} />
              </div>
            </div>
            <div className="rounded-lg bg-slate-50 border border-slate-200 p-3 space-y-2">
              <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-600">
                <AlertCircle className="h-3.5 w-3.5 text-blue-600" />
                Optional: Paid in a different currency? Store exact original amount &amp; FX rate:
              </div>
              <div className="grid grid-cols-3 gap-2">
                <Select value={pOrigCurr} onChange={(e) => setPOrigCurr(e.target.value as CurrencyCode)}>
                  <option value="USD">Paid USD</option>
                  <option value="ZWG">Paid ZWG</option>
                </Select>
                <Input placeholder="Original amt" type="number" step="0.01" value={pOrigAmt} onChange={(e) => setPOrigAmt(e.target.value)} />
                <Input placeholder="Rate used" type="number" step="0.01" value={pFxRate} onChange={(e) => setPFxRate(e.target.value)} />
              </div>
            </div>
          </DialogBody>
          <DialogFooter>
            <Button variant="outline" onClick={() => setPayOpen(false)}>Cancel</Button>
            <Button onClick={handleRecordPayment}>Record Payment &amp; Print Receipt</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* INVOICE MODAL */}
      <Dialog open={invOpen} onOpenChange={setInvOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>Generate Learner Invoice</DialogTitle></DialogHeader>
          <DialogBody className="space-y-3">
            <div className="space-y-1">
              <Label>Learner</Label>
              <Select value={iLearner} onChange={(e) => setILearner(e.target.value)}>
                <option value="">— Select learner —</option>
                {db.learners.filter((l) => l.enrollment_status === 'active').map((l) => (
                  <option key={l.id} value={l.id}>{l.admission_number} — {l.first_name} {l.surname}</option>
                ))}
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label>Currency</Label>
                <Select value={iCurrency} onChange={(e) => setICurrency(e.target.value as CurrencyCode)}>
                  <option value="USD">USD</option>
                  <option value="ZWG">ZWG</option>
                </Select>
              </div>
              <div className="space-y-1">
                <Label>Previous Balance</Label>
                <Input type="number" step="0.01" value={iPrevBal} onChange={(e) => setIPrevBal(e.target.value)} />
              </div>
            </div>
            <div className="space-y-1">
              <Label>Fee Category</Label>
              <Select value={iCat} onChange={(e) => setICat(e.target.value)}>
                {db.fee_categories.filter((c) => c.is_active).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1"><Label>Description</Label><Input value={iDesc} onChange={(e) => setIDesc(e.target.value)} /></div>
              <div className="space-y-1"><Label>Amount</Label><Input type="number" step="0.01" value={iAmt} onChange={(e) => setIAmt(e.target.value)} /></div>
            </div>
            <div className="space-y-1"><Label>Due Date</Label><Input type="date" value={iDue} onChange={(e) => setIDue(e.target.value)} /></div>
          </DialogBody>
          <DialogFooter>
            <Button variant="outline" onClick={() => setInvOpen(false)}>Cancel</Button>
            <Button onClick={() => {
              if (!user || !iLearner || !iAmt || !currentAcademicYear || !currentTerm) return;
              try {
                const inv = createLearnerInvoice(user, {
                  learner_id: iLearner,
                  academic_year_id: selectedYearId || currentAcademicYear.id,
                  term_id: selectedTermId || currentTerm.id,
                  currency: iCurrency,
                  previous_balance: Number(iPrevBal || 0),
                  due_date: iDue || undefined,
                  items: [{ fee_category_id: iCat, description: iDesc, quantity: 1, unit_amount: Number(iAmt) }],
                });
                toast.success(`Issued invoice ${inv.invoice_number}`);
                setInvOpen(false); setIAmt('');
              } catch (e) { toast.error((e as Error).message); }
            }}>Issue Invoice</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* CREDIT NOTE */}
      <Dialog open={creditOpen} onOpenChange={setCreditOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>Approve Credit Note / Discount</DialogTitle></DialogHeader>
          <DialogBody className="space-y-3">
            <div className="space-y-1">
              <Label>Learner</Label>
              <Select value={cnLearner} onChange={(e) => setCnLearner(e.target.value)}>
                <option value="">— Select learner —</option>
                {db.learners.map((l) => <option key={l.id} value={l.id}>{l.admission_number} — {l.first_name} {l.surname}</option>)}
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label>Currency</Label>
                <Select value={cnCurrency} onChange={(e) => setCnCurrency(e.target.value as CurrencyCode)}>
                  <option value="USD">USD</option><option value="ZWG">ZWG</option>
                </Select>
              </div>
              <div className="space-y-1"><Label>Amount</Label><Input type="number" step="0.01" value={cnAmt} onChange={(e) => setCnAmt(e.target.value)} /></div>
            </div>
            <div className="space-y-1"><Label>Approval Reason</Label><Textarea value={cnReason} onChange={(e) => setCnReason(e.target.value)} placeholder="Scholarship, sibling discount, bursary adjustment..." /></div>
          </DialogBody>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCreditOpen(false)}>Cancel</Button>
            <Button onClick={() => {
              if (!user || !cnLearner || !cnAmt || !cnReason || !currentAcademicYear || !currentTerm) return;
              issueCreditNote(user, { learner_id: cnLearner, academic_year_id: currentAcademicYear.id, term_id: currentTerm.id, currency: cnCurrency, amount: Number(cnAmt), reason: cnReason });
              toast.success('Credit note approved'); setCreditOpen(false); setCnAmt(''); setCnReason('');
            }}>Approve Credit</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* CATEGORY / STRUCTURE / FX MODALS */}
      <Dialog open={catOpen} onOpenChange={setCatOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle>Add Fee Category</DialogTitle></DialogHeader>
          <DialogBody className="space-y-3">
            <div className="space-y-1"><Label>Name</Label><Input value={catName} onChange={(e) => setCatName(e.target.value)} placeholder="e.g. Science Lab Fee" /></div>
            <div className="space-y-1"><Label>Code</Label><Input value={catCode} onChange={(e) => setCatCode(e.target.value)} placeholder="LAB_FEE" /></div>
            <label className="flex items-center gap-2 text-xs"><input type="checkbox" checked={catMand} onChange={(e) => setCatMand(e.target.checked)} /> Mandatory for applicable learners</label>
          </DialogBody>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCatOpen(false)}>Cancel</Button>
            <Button onClick={() => {
              if (!user || !catName || !catCode) return;
              try {
                createFeeCategory(user, { name: catName, code: catCode.toUpperCase(), is_mandatory: catMand, is_active: true });
                toast.success('Fee category added'); setCatOpen(false); setCatName(''); setCatCode('');
              } catch (e) { toast.error((e as Error).message); }
            }}>Save</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={structOpen} onOpenChange={setStructOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle>Add Fee Structure Rule</DialogTitle></DialogHeader>
          <DialogBody className="space-y-3">
            <div className="space-y-1"><Label>Grade / Form</Label><Select value={fsGrade} onChange={(e) => setFsGrade(e.target.value)}>{db.grades.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}</Select></div>
            <div className="space-y-1"><Label>Category</Label><Select value={fsCat} onChange={(e) => setFsCat(e.target.value)}>{db.fee_categories.filter((c) => c.is_active).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</Select></div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1"><Label>Currency</Label><Select value={fsCurrency} onChange={(e) => setFsCurrency(e.target.value as CurrencyCode)}><option value="USD">USD</option><option value="ZWG">ZWG</option></Select></div>
              <div className="space-y-1"><Label>Amount</Label><Input type="number" step="0.01" value={fsAmt} onChange={(e) => setFsAmt(e.target.value)} /></div>
            </div>
          </DialogBody>
          <DialogFooter>
            <Button variant="outline" onClick={() => setStructOpen(false)}>Cancel</Button>
            <Button onClick={() => {
              if (!user || !fsAmt || !currentAcademicYear || !currentTerm) return;
              createFeeStructure(user, { academic_year_id: currentAcademicYear.id, term_id: currentTerm.id, grade_id: fsGrade, fee_category_id: fsCat, currency: fsCurrency, amount: Number(fsAmt), is_active: true });
              toast.success('Fee structure saved'); setStructOpen(false); setFsAmt('');
            }}>Save</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={fxOpen} onOpenChange={setFxOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle>Log Exchange Rate</DialogTitle></DialogHeader>
          <DialogBody className="space-y-3">
            <div className="space-y-1"><Label>1 USD = ZWG</Label><Input type="number" step="0.01" value={fxRate} onChange={(e) => setFxRate(e.target.value)} /></div>
            <div className="space-y-1"><Label>Source / Reference</Label><Input value={fxSource} onChange={(e) => setFxSource(e.target.value)} /></div>
          </DialogBody>
          <DialogFooter>
            <Button variant="outline" onClick={() => setFxOpen(false)}>Cancel</Button>
            <Button onClick={() => {
              if (!user) return;
              recordExchangeRate(user, { base_currency: 'USD', quote_currency: 'ZWG', rate: Number(fxRate), effective_date: todayISO(), source: fxSource });
              toast.success('Exchange rate recorded (historical payments unchanged)'); setFxOpen(false);
            }}>Save Rate</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ReceiptDialog receipt={activeReceipt} open={!!activeReceipt} onOpenChange={(o) => !o && setActiveReceipt(null)} />
    </div>
  );
}
