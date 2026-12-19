import type {
  CurrencyCode,
  CurrencyFeeSummary,
  GradingScale,
  LearnerFeeAccount,
  WallFlexDatabase,
} from '@/types/database';

/**
 * Computes a single learner's fee account STRICTLY separated by currency (USD vs ZWG).
 * Formula: Outstanding balance = Previous balance + New charges - Payments - Approved credits.
 * Currencies are NEVER combined automatically.
 */
export function computeLearnerFeeAccount(
  db: WallFlexDatabase,
  learnerId: string,
  filter?: { academicYearId?: string; termId?: string },
): LearnerFeeAccount {
  const currencies: CurrencyCode[] = ['USD', 'ZWG'];
  const by_currency = {} as Record<CurrencyCode, CurrencyFeeSummary>;

  for (const currency of currencies) {
    const invoices = db.learner_invoices.filter(
      (i) =>
        i.learner_id === learnerId &&
        i.currency === currency &&
        i.status !== 'void' &&
        (!filter?.academicYearId || i.academic_year_id === filter.academicYearId) &&
        (!filter?.termId || i.term_id === filter.termId),
    );
    const payments = db.payments.filter(
      (p) =>
        p.learner_id === learnerId &&
        p.currency === currency &&
        !p.is_reversed &&
        (!filter?.academicYearId || p.academic_year_id === filter.academicYearId) &&
        (!filter?.termId || p.term_id === filter.termId),
    );
    const credits = db.credit_notes.filter(
      (c) =>
        c.learner_id === learnerId &&
        c.currency === currency &&
        (!filter?.academicYearId || c.academic_year_id === filter.academicYearId) &&
        (!filter?.termId || c.term_id === filter.termId),
    );

    const previous_balance = round2(invoices.reduce((s, i) => s + Number(i.previous_balance || 0), 0));
    const total_charged = round2(invoices.reduce((s, i) => s + Number(i.total_amount || 0), 0));
    const total_paid = round2(payments.reduce((s, p) => s + Number(p.amount || 0), 0));
    const total_credits = round2(credits.reduce((s, c) => s + Number(c.amount || 0), 0));
    const outstanding_balance = round2(previous_balance + total_charged - total_paid - total_credits);

    by_currency[currency] = {
      currency,
      previous_balance,
      total_charged,
      total_paid,
      total_credits,
      outstanding_balance,
    };
  }

  return { learner_id: learnerId, by_currency };
}

export function computeSchoolCurrencySummary(
  db: WallFlexDatabase,
  currency: CurrencyCode,
  filter?: { academicYearId?: string; termId?: string },
) {
  const invoices = db.learner_invoices.filter(
    (i) =>
      i.currency === currency &&
      i.status !== 'void' &&
      (!filter?.academicYearId || i.academic_year_id === filter.academicYearId) &&
      (!filter?.termId || i.term_id === filter.termId),
  );
  const payments = db.payments.filter(
    (p) =>
      p.currency === currency &&
      !p.is_reversed &&
      (!filter?.academicYearId || p.academic_year_id === filter.academicYearId) &&
      (!filter?.termId || p.term_id === filter.termId),
  );
  const credits = db.credit_notes.filter(
    (c) =>
      c.currency === currency &&
      (!filter?.academicYearId || c.academic_year_id === filter.academicYearId) &&
      (!filter?.termId || c.term_id === filter.termId),
  );

  const previousBalance = round2(invoices.reduce((s, i) => s + Number(i.previous_balance || 0), 0));
  const totalCharged = round2(invoices.reduce((s, i) => s + Number(i.total_amount || 0), 0));
  const totalExpected = round2(previousBalance + totalCharged);
  const totalCollected = round2(payments.reduce((s, p) => s + Number(p.amount || 0), 0));
  const totalCredits = round2(credits.reduce((s, c) => s + Number(c.amount || 0), 0));
  const totalOutstanding = round2(Math.max(0, totalExpected - totalCollected - totalCredits));
  const netExpectedAfterCredits = Math.max(0, totalExpected - totalCredits);
  const collectionPercent =
    netExpectedAfterCredits > 0
      ? Math.min(100, round2((totalCollected / netExpectedAfterCredits) * 100))
      : 0;

  // Count distinct active learners with positive outstanding balance in this currency
  const activeLearnerIds = new Set(
    db.learners.filter((l) => l.enrollment_status === 'active' && !l.archived_at).map((l) => l.id),
  );
  let learnersWithBalance = 0;
  let learnersZeroBalance = 0;
  for (const lid of activeLearnerIds) {
    const acct = computeLearnerFeeAccount(db, lid, filter).by_currency[currency];
    const hasActivity = acct.total_charged > 0 || acct.previous_balance > 0 || acct.total_paid > 0;
    if (!hasActivity) continue;
    if (acct.outstanding_balance > 0.005) learnersWithBalance++;
    else learnersZeroBalance++;
  }

  return {
    currency,
    previousBalance,
    totalCharged,
    totalExpected,
    totalCollected,
    totalCredits,
    totalOutstanding,
    collectionPercent,
    learnersWithBalance,
    learnersZeroBalance,
  };
}

export function getLearnerRegisteredSubjectCount(
  db: WallFlexDatabase,
  learnerId: string,
  academicYearId?: string,
): number {
  return db.learner_subjects.filter(
    (ls) =>
      ls.learner_id === learnerId &&
      ls.status === 'registered' &&
      (!academicYearId || ls.academic_year_id === academicYearId),
  ).length;
}

export function getGradeSymbolForMark(
  scales: GradingScale[],
  percentage: number,
  stage?: string | null,
): { symbol: string; descriptor: string; is_pass: boolean } {
  const matchingScales = scales.filter((s) => !stage || !s.stage || s.stage === stage);
  const sorted = (matchingScales.length > 0 ? matchingScales : scales).sort(
    (a, b) => b.min_mark - a.min_mark,
  );
  for (const s of sorted) {
    if (percentage >= s.min_mark && percentage <= s.max_mark + 0.01) {
      return { symbol: s.symbol, descriptor: s.descriptor, is_pass: s.is_pass };
    }
  }
  return { symbol: 'U', descriptor: 'Ungraded', is_pass: false };
}

export function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

export function getAllowedRolesCheck(roles: string[], allowed: string[]): boolean {
  return roles.some((r) => allowed.includes(r));
}
