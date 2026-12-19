import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  Cell,
} from 'recharts';
import {
  AlertCircle,
  ArrowRight,
  BookOpen,
  School,
  UserCheck,
  Users,
  Wallet,
} from 'lucide-react';
import { useDb } from '@/contexts/DbContext';
import { useAuth } from '@/contexts/AuthContext';
import { computeSchoolCurrencySummary } from '@/lib/db/calculations';
import { formatCurrency, formatDate, formatDateTime, PAYMENT_METHOD_LABELS } from '@/lib/utils';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { PageHeader, StatCard, Table, TableBody, TableCell, TableHead, TableHeader, TableRow, TableWrapper } from '@/components/ui/table';

export function DashboardPage() {
  const { db, selectedYearId, selectedTermId } = useDb();
  const { user, hasRole } = useAuth();
  const canViewFinance = hasRole('school_admin', 'school_head', 'bursar');

  const stats = useMemo(() => {
    const activeLearners = db.learners.filter(
      (l) => l.enrollment_status === 'active' && !l.archived_at,
    );
    const boys = activeLearners.filter((l) => l.gender === 'male').length;
    const girls = activeLearners.filter((l) => l.gender === 'female').length;
    const teachers = db.teachers.filter((t) => t.is_active).length;
    const classes = db.classes.filter(
      (c) => c.is_active && (!selectedYearId || c.academic_year_id === selectedYearId),
    );
    const totalSubjectRegs = db.learner_subjects.filter(
      (ls) =>
        ls.status === 'registered' &&
        (!selectedYearId || ls.academic_year_id === selectedYearId),
    ).length;

    const filter = {
      academicYearId: selectedYearId || undefined,
      termId: selectedTermId || undefined,
    };
    const usd = computeSchoolCurrencySummary(db, 'USD', filter);
    const zwg = computeSchoolCurrencySummary(db, 'ZWG', filter);

    const byGrade = db.grades
      .slice()
      .sort((a, b) => a.sort_order - b.sort_order)
      .map((g) => ({
        name: g.name,
        learners: activeLearners.filter((l) => l.current_grade_id === g.id).length,
      }))
      .filter((row) => row.learners > 0);

    const byClass = classes.map((c) => {
      const enrolled = activeLearners.filter((l) => l.current_class_id === c.id).length;
      const teacher = db.teachers.find((t) => t.id === c.class_teacher_id);
      return {
        id: c.id,
        name: c.name,
        enrolled,
        capacity: c.capacity,
        teacher: teacher ? `${teacher.first_name} ${teacher.surname}` : 'Unassigned',
      };
    });

    const recentPayments = db.payments
      .filter(
        (p) =>
          !p.is_reversed &&
          (!selectedYearId || p.academic_year_id === selectedYearId) &&
          (!selectedTermId || p.term_id === selectedTermId),
      )
      .slice(0, 6);

    const recentLearners = activeLearners
      .slice()
      .sort((a, b) => b.created_at.localeCompare(a.created_at))
      .slice(0, 5);

    const recentActivity = db.audit_logs.slice(0, 6);

    const termLabel = selectedTermId
      ? db.terms.find((t) => t.id === selectedTermId)?.name ?? 'Selected Term'
      : 'All Terms';
    const yearLabel =
      db.academic_years.find((y) => y.id === selectedYearId)?.name ?? 'Academic Year';

    return {
      totalLearners: activeLearners.length,
      boys,
      girls,
      teachers,
      classesCount: classes.length,
      totalSubjectRegs,
      activeSubjects: db.subjects.filter((s) => s.is_active).length,
      usd,
      zwg,
      byGrade,
      byClass,
      recentPayments,
      recentLearners,
      recentActivity,
      termLabel,
      yearLabel,
    };
  }, [db, selectedYearId, selectedTermId]);

  const BAR_COLORS = ['#2563eb', '#3b82f6', '#1d4ed8', '#0f172a', '#64748b', '#0284c7', '#4f46e5'];

  return (
    <div>
      <PageHeader
        title={`Welcome back, ${user?.full_name.split(' ')[0] ?? 'Administrator'}`}
        description={`Live database summary for ${stats.yearLabel} • ${stats.termLabel}`}
        actions={
          <div className="flex gap-2">
            {hasRole('school_admin') && (
              <Button asChild size="sm">
                <Link to="/learners?register=1">Register Learner</Link>
              </Button>
            )}
            {canViewFinance && (
              <Button asChild variant="outline" size="sm">
                <Link to="/fees?action=pay">Record Payment</Link>
              </Button>
            )}
          </div>
        }
      />

      {/* Core Operational KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatCard
          label="Enrolled Learners"
          value={stats.totalLearners}
          subtext={`${stats.boys} boys • ${stats.girls} girls`}
          icon={Users}
          accent="blue"
        />
        <StatCard
          label="Active Teachers"
          value={stats.teachers}
          subtext={`${stats.classesCount} active classes & streams`}
          icon={UserCheck}
          accent="navy"
        />
        <StatCard
          label="Classes & Streams"
          value={stats.classesCount}
          subtext={`${stats.byGrade.length} active grades/forms`}
          icon={School}
          accent="blue"
        />
        <StatCard
          label="Subject Registrations"
          value={stats.totalSubjectRegs}
          subtext={`Across ${stats.activeSubjects} configured subjects`}
          icon={BookOpen}
          accent="emerald"
        />
      </div>

      {/* Multi-Currency Financial Overview — STRICTLY SEPARATED */}
      {canViewFinance && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-6">
          {[stats.usd, stats.zwg].map((summary) => (
            <Card key={summary.currency}>
              <CardHeader className="flex-row items-center justify-between space-y-0">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <Wallet className="h-4 w-4 text-blue-600" />
                    {summary.currency} Fee Account Overview
                  </CardTitle>
                  <CardDescription>
                    Strictly isolated {summary.currency} ledger — never mixed with other currencies
                  </CardDescription>
                </div>
                <Badge variant={summary.currency === 'USD' ? 'blue' : 'purple'}>
                  {summary.collectionPercent.toFixed(1)}% Collected
                </Badge>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-3 gap-3">
                  <div className="rounded-lg bg-slate-50 border border-slate-100 p-3">
                    <div className="text-[11px] font-medium text-slate-500">Total Billed</div>
                    <div className="mt-1 text-xs sm:text-sm font-semibold text-slate-900 tabular-nums whitespace-nowrap">
                      {formatCurrency(summary.totalExpected, summary.currency)}
                    </div>
                  </div>
                  <div className="rounded-lg bg-emerald-50/70 border border-emerald-100 p-3">
                    <div className="text-[11px] font-medium text-emerald-700">Collected</div>
                    <div className="mt-1 text-xs sm:text-sm font-semibold text-emerald-800 tabular-nums whitespace-nowrap">
                      {formatCurrency(summary.totalCollected, summary.currency)}
                    </div>
                  </div>
                  <div className="rounded-lg bg-amber-50/80 border border-amber-100 p-3">
                    <div className="text-[11px] font-medium text-amber-800">Outstanding</div>
                    <div className="mt-1 text-xs sm:text-sm font-semibold text-amber-900 tabular-nums whitespace-nowrap">
                      {formatCurrency(summary.totalOutstanding, summary.currency)}
                    </div>
                  </div>
                </div>

                {/* Progress Bar */}
                <div>
                  <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-blue-600 transition-all"
                      style={{ width: `${Math.min(100, summary.collectionPercent)}%` }}
                    />
                  </div>
                  <div className="mt-2 flex items-center justify-between text-xs text-slate-500">
                    <span className="flex items-center gap-1">
                      <AlertCircle className="h-3.5 w-3.5 text-amber-600" />
                      <strong className="text-slate-800">{summary.learnersWithBalance}</strong> learners owing
                    </span>
                    <span>
                      <strong className="text-emerald-700">{summary.learnersZeroBalance}</strong> settled (zero balance)
                    </span>
                    {summary.totalCredits > 0 && (
                      <span>Credits: {formatCurrency(summary.totalCredits, summary.currency)}</span>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Charts + Class Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-4 mb-6">
        <Card className="lg:col-span-3">
          <CardHeader className="flex-row items-center justify-between space-y-0">
            <div>
              <CardTitle>Enrollment by Grade / Form</CardTitle>
              <CardDescription>Active learners distributed across configured levels</CardDescription>
            </div>
            <Link to="/classes" className="text-xs font-medium text-blue-600 hover:underline flex items-center gap-1">
              Manage <ArrowRight className="h-3 w-3" />
            </Link>
          </CardHeader>
          <CardContent>
            {stats.byGrade.length === 0 ? (
              <div className="h-60 flex items-center justify-center text-xs text-slate-500">
                No active learners enrolled yet.
              </div>
            ) : (
              <div className="h-60 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={stats.byGrade} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                    <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                    <Tooltip
                      contentStyle={{
                        borderRadius: '8px',
                        border: '1px solid #e2e8f0',
                        fontSize: '12px',
                        boxShadow: '0 4px 12px rgba(15,23,42,0.08)',
                      }}
                    />
                    <Bar dataKey="learners" name="Learners" radius={[6, 6, 0, 0]} maxBarSize={44}>
                      {stats.byGrade.map((_entry, index) => (
                        <Cell key={`cell-${index}`} fill={BAR_COLORS[index % BAR_COLORS.length]} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Class Capacity Overview</CardTitle>
            <CardDescription>Learners per class &amp; assigned teacher</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 max-h-[280px] overflow-y-auto">
            {stats.byClass.map((cls) => {
              const pct = Math.min(100, Math.round((cls.enrolled / cls.capacity) * 100));
              return (
                <div key={cls.id} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-900">{cls.name}</span>
                    <span className="text-slate-500 tabular-nums">
                      {cls.enrolled} / {cls.capacity}
                    </span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-slate-800"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <div className="text-[11px] text-slate-400">Teacher: {cls.teacher}</div>
                </div>
              );
            })}
          </CardContent>
        </Card>
      </div>

      {/* Bottom Tables: Recent Payments & Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
        {canViewFinance && (
          <Card className="lg:col-span-3 overflow-hidden">
            <CardHeader className="flex-row items-center justify-between space-y-0">
              <div>
                <CardTitle>Recent Fee Payments</CardTitle>
                <CardDescription>Latest receipted payments recorded in the ledger</CardDescription>
              </div>
              <Link to="/fees" className="text-xs font-medium text-blue-600 hover:underline flex items-center gap-1">
                View all <ArrowRight className="h-3 w-3" />
              </Link>
            </CardHeader>
            <TableWrapper>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Learner</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Method</TableHead>
                    <TableHead className="text-right">Amount</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {stats.recentPayments.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={4} className="text-center text-xs text-slate-500 py-8">
                        No payments recorded for this period yet.
                      </TableCell>
                    </TableRow>
                  ) : (
                    stats.recentPayments.map((p) => {
                      const learner = db.learners.find((l) => l.id === p.learner_id);
                      return (
                        <TableRow key={p.id}>
                          <TableCell>
                            <Link to={`/learners/${p.learner_id}`} className="font-medium text-slate-900 hover:text-blue-600">
                              {learner ? `${learner.first_name} ${learner.surname}` : 'Unknown'}
                            </Link>
                            <div className="text-[11px] text-slate-500">{learner?.admission_number}</div>
                          </TableCell>
                          <TableCell className="text-xs text-slate-500 whitespace-nowrap">
                            {formatDate(p.payment_date)}
                          </TableCell>
                          <TableCell>
                            <Badge variant="default">{PAYMENT_METHOD_LABELS[p.payment_method]}</Badge>
                          </TableCell>
                          <TableCell className="text-right font-semibold tabular-nums whitespace-nowrap text-emerald-700">
                            {formatCurrency(p.amount, p.currency)}
                          </TableCell>
                        </TableRow>
                      );
                    })
                  )}
                </TableBody>
              </Table>
            </TableWrapper>
          </Card>
        )}

        <Card className={canViewFinance ? 'lg:col-span-2' : 'lg:col-span-5'}>
          <CardHeader>
            <CardTitle>Recent Activity</CardTitle>
            <CardDescription>Audit log of registrations, payments &amp; academic updates</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {stats.recentActivity.length === 0 ? (
              <div className="text-xs text-slate-500 py-6 text-center">No recent activity logged.</div>
            ) : (
              stats.recentActivity.map((log) => (
                <div key={log.id} className="flex gap-3 text-xs border-b border-slate-100 pb-2.5 last:border-0 last:pb-0">
                  <div className="mt-1 h-2 w-2 shrink-0 rounded-full bg-blue-600" />
                  <div className="min-w-0">
                    <div className="text-slate-800 leading-snug">{log.summary}</div>
                    <div className="mt-0.5 text-[11px] text-slate-400">
                      {log.actor_name} • {formatDateTime(log.created_at)}
                    </div>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
