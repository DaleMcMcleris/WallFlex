import React from 'react';
import { toast } from 'sonner';
import { BarChart3, BookOpen, Download, FileSpreadsheet, Users, Wallet } from 'lucide-react';
import { useDb } from '@/contexts/DbContext';
import { computeLearnerFeeAccount, getLearnerRegisteredSubjectCount } from '@/lib/db/calculations';
import { downloadCSV, downloadExcel, generateTablePDF } from '@/lib/exports';
import { formatCurrency, PAYMENT_METHOD_LABELS } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { PageHeader } from '@/components/ui/table';

export function ReportsPage() {
  const { db, school, selectedYearId } = useDb();

  const enrollmentRows = db.learners
    .filter((l) => l.enrollment_status === 'active')
    .map((l) => ({
      'Admission No': l.admission_number,
      Learner: `${l.first_name} ${l.surname}`,
      Gender: l.gender,
      Grade: db.grades.find((g) => g.id === l.current_grade_id)?.name ?? '',
      Class: db.classes.find((c) => c.id === l.current_class_id)?.name ?? '',
      Subjects: getLearnerRegisteredSubjectCount(db, l.id, selectedYearId || undefined),
      Status: l.enrollment_status,
    }));

  const subjectRows = db.subjects.map((s) => ({
    Code: s.code,
    Subject: s.name,
    Category: s.category,
    'Registered Learners': db.learner_subjects.filter(
      (ls) => ls.subject_id === s.id && ls.status === 'registered',
    ).length,
  }));

  const financeUSDRows = db.learners
    .filter((l) => l.enrollment_status === 'active')
    .map((l) => {
      const a = computeLearnerFeeAccount(db, l.id).by_currency.USD;
      return {
        'Admission No': l.admission_number,
        Learner: `${l.first_name} ${l.surname}`,
        Class: db.classes.find((c) => c.id === l.current_class_id)?.name ?? '',
        'Prev Balance USD': a.previous_balance.toFixed(2),
        'Charged USD': a.total_charged.toFixed(2),
        'Paid USD': a.total_paid.toFixed(2),
        'Credits USD': a.total_credits.toFixed(2),
        'Outstanding USD': a.outstanding_balance.toFixed(2),
      };
    });

  const paymentRows = db.payments
    .filter((p) => !p.is_reversed)
    .map((p) => {
      const l = db.learners.find((x) => x.id === p.learner_id);
      const rcp = db.receipts.find((r) => r.payment_id === p.id);
      return {
        Receipt: rcp?.receipt_number ?? '',
        Date: p.payment_date,
        Learner: l ? `${l.first_name} ${l.surname}` : '',
        Currency: p.currency,
        Amount: p.amount.toFixed(2),
        Method: PAYMENT_METHOD_LABELS[p.payment_method],
        Reference: p.transaction_reference ?? '',
      };
    });

  const academicRows = db.examination_results.map((r) => {
    const l = db.learners.find((x) => x.id === r.learner_id);
    const s = db.subjects.find((x) => x.id === r.subject_id);
    return {
      'Admission No': l?.admission_number ?? '',
      Learner: l ? `${l.first_name} ${l.surname}` : '',
      Subject: s?.name ?? '',
      'Mark (%)': r.percentage ?? '',
      Grade: r.grade_symbol ?? '',
      Status: r.status,
    };
  });

  const reportCards = [
    {
      title: 'Enrollment Summary Report',
      description: 'All active learners with grade, class, gender and subject count.',
      icon: Users,
      rows: enrollmentRows,
      pdf: () =>
        generateTablePDF(
          school,
          'Learner Enrollment Report',
          `${enrollmentRows.length} active learners`,
          ['Adm No', 'Learner', 'Gender', 'Grade', 'Class', 'Subjects', 'Status'],
          enrollmentRows.map((r) => Object.values(r)),
          'WallFlex_Enrollment_Report',
        ),
      name: 'enrollment_report',
    },
    {
      title: 'Subject Enrollment Report',
      description: 'Number of learners registered per subject across all grades.',
      icon: BookOpen,
      rows: subjectRows,
      pdf: () =>
        generateTablePDF(
          school,
          'Subject Registration Report',
          `${subjectRows.length} configured subjects`,
          ['Code', 'Subject', 'Category', 'Registered Learners'],
          subjectRows.map((r) => Object.values(r)),
          'WallFlex_Subject_Report',
        ),
      name: 'subject_enrollment_report',
    },
    {
      title: 'USD Fee Balances Report',
      description: 'Per-learner USD charges, payments, credits and outstanding balance.',
      icon: Wallet,
      rows: financeUSDRows,
      pdf: () =>
        generateTablePDF(
          school,
          'USD Fee Balances Report',
          'Strictly USD currency ledger',
          ['Adm No', 'Learner', 'Class', 'Prev', 'Charged', 'Paid', 'Credits', 'Outstanding'],
          financeUSDRows.map((r) => Object.values(r)),
          'WallFlex_USD_Fee_Balances',
        ),
      name: 'usd_fee_balances',
    },
    {
      title: 'Payment Collection Ledger',
      description: 'Complete chronological log of receipted USD & ZWG payments.',
      icon: BarChart3,
      rows: paymentRows,
      pdf: () =>
        generateTablePDF(
          school,
          'Payment Collection Report',
          `${paymentRows.length} transactions`,
          ['Receipt', 'Date', 'Learner', 'Currency', 'Amount', 'Method', 'Reference'],
          paymentRows.map((r) => Object.values(r)),
          'WallFlex_Payment_Collections',
        ),
      name: 'payment_collections',
    },
    {
      title: 'Academic Results Summary',
      description: 'Recorded assessment marks, grading symbols and publish status.',
      icon: FileSpreadsheet,
      rows: academicRows,
      pdf: () =>
        generateTablePDF(
          school,
          'Academic Performance Summary',
          `${academicRows.length} recorded results`,
          ['Adm No', 'Learner', 'Subject', 'Mark (%)', 'Grade', 'Status'],
          academicRows.map((r) => Object.values(r)),
          'WallFlex_Academic_Summary',
        ),
      name: 'academic_results',
    },
  ];

  return (
    <div>
      <PageHeader
        title="School Reports & Exports"
        description="Generate PDF, Excel (.xlsx), and CSV administrative, subject, financial & academic reports from live data"
      />

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {reportCards.map((rc) => {
          const Icon = rc.icon;
          return (
            <Card key={rc.name} className="flex flex-col">
              <CardHeader>
                <div className="h-9 w-9 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center mb-2">
                  <Icon className="h-4.5 w-4.5" />
                </div>
                <CardTitle>{rc.title}</CardTitle>
                <CardDescription>{rc.description}</CardDescription>
              </CardHeader>
              <CardContent className="mt-auto pt-2 flex flex-wrap gap-2">
                <Button size="sm" onClick={() => { rc.pdf(); toast.success(`${rc.title} PDF downloaded`); }}>
                  <Download className="h-3.5 w-3.5" /> PDF
                </Button>
                <Button variant="outline" size="sm" onClick={() => { downloadExcel(rc.name, rc.title, rc.rows); toast.success('Excel exported'); }}>
                  Excel
                </Button>
                <Button variant="outline" size="sm" onClick={() => { downloadCSV(rc.name, rc.rows); toast.success('CSV exported'); }}>
                  CSV
                </Button>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Live Quick Totals Note */}
      <Card className="mt-6 p-4 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
        <span>
          Total ZWG Payments logged: <strong className="text-slate-900">{formatCurrency(db.payments.filter((p) => !p.is_reversed && p.currency === 'ZWG').reduce((s, p) => s + p.amount, 0), 'ZWG')}</strong>
        </span>
        <span>
          Total USD Payments logged: <strong className="text-slate-900">{formatCurrency(db.payments.filter((p) => !p.is_reversed && p.currency === 'USD').reduce((s, p) => s + p.amount, 0), 'USD')}</strong>
        </span>
      </Card>
    </div>
  );
}
