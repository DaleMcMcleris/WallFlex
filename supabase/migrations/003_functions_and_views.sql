-- ============================================================================
-- WallFlex School Management System
-- Migration 003: Atomic RPC Functions & Reporting Views
-- Strict USD / ZWG separation — currencies are NEVER combined automatically.
-- ============================================================================

-- ---------- VIEW: LEARNER FEE BALANCES BY CURRENCY ----------
CREATE OR REPLACE VIEW public.v_learner_fee_balances AS
WITH billed AS (
  SELECT
    learner_id,
    school_id,
    currency,
    COALESCE(SUM(previous_balance), 0) AS previous_balance,
    COALESCE(SUM(total_amount), 0) AS total_charged
  FROM public.learner_invoices
  WHERE status <> 'void'
  GROUP BY learner_id, school_id, currency
),
paid AS (
  SELECT
    learner_id,
    school_id,
    currency,
    COALESCE(SUM(amount), 0) AS total_paid
  FROM public.payments
  WHERE is_reversed = FALSE
  GROUP BY learner_id, school_id, currency
),
credited AS (
  SELECT
    learner_id,
    school_id,
    currency,
    COALESCE(SUM(amount), 0) AS total_credits
  FROM public.credit_notes
  GROUP BY learner_id, school_id, currency
),
keys AS (
  SELECT learner_id, school_id, currency FROM billed
  UNION
  SELECT learner_id, school_id, currency FROM paid
  UNION
  SELECT learner_id, school_id, currency FROM credited
)
SELECT
  k.school_id,
  k.learner_id,
  k.currency,
  COALESCE(b.previous_balance, 0) AS previous_balance,
  COALESCE(b.total_charged, 0) AS total_charged,
  COALESCE(p.total_paid, 0) AS total_paid,
  COALESCE(c.total_credits, 0) AS total_credits,
  (COALESCE(b.previous_balance, 0) + COALESCE(b.total_charged, 0) - COALESCE(p.total_paid, 0) - COALESCE(c.total_credits, 0)) AS outstanding_balance
FROM keys k
LEFT JOIN billed b ON b.learner_id = k.learner_id AND b.currency = k.currency
LEFT JOIN paid p ON p.learner_id = k.learner_id AND p.currency = k.currency
LEFT JOIN credited c ON c.learner_id = k.learner_id AND c.currency = k.currency;

-- ---------- VIEW: LEARNER ACTIVE SUBJECT COUNTS ----------
CREATE OR REPLACE VIEW public.v_learner_subject_counts AS
SELECT
  ls.school_id,
  ls.learner_id,
  ls.academic_year_id,
  COUNT(*) FILTER (WHERE ls.status = 'registered') AS registered_subject_count,
  ARRAY_AGG(s.name ORDER BY s.name) FILTER (WHERE ls.status = 'registered') AS registered_subject_names
FROM public.learner_subjects ls
JOIN public.subjects s ON s.id = ls.subject_id
GROUP BY ls.school_id, ls.learner_id, ls.academic_year_id;

-- ---------- ATOMIC PAYMENT & RECEIPT RECORDING ----------
CREATE OR REPLACE FUNCTION public.record_payment_atomic(
  p_school_id UUID,
  p_learner_id UUID,
  p_academic_year_id UUID,
  p_term_id UUID,
  p_payment_date DATE,
  p_amount NUMERIC,
  p_currency public.currency_code,
  p_payment_method public.payment_method,
  p_transaction_reference TEXT DEFAULT NULL,
  p_payer_name TEXT DEFAULT NULL,
  p_notes TEXT DEFAULT NULL,
  p_invoice_id UUID DEFAULT NULL,
  p_original_amount NUMERIC DEFAULT NULL,
  p_original_currency public.currency_code DEFAULT NULL,
  p_exchange_rate_used NUMERIC DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_payment_id UUID;
  v_receipt_id UUID;
  v_receipt_number TEXT;
  v_prefix TEXT;
  v_balance NUMERIC(14, 2);
  v_seq INT;
  v_learner RECORD;
  v_actor_name TEXT;
BEGIN
  IF NOT public.has_any_role(ARRAY['school_admin', 'bursar']::public.app_role[]) THEN
    RAISE EXCEPTION 'Unauthorized: only School Administrator or Bursar may record payments';
  END IF;

  IF p_amount <= 0 THEN
    RAISE EXCEPTION 'Payment amount must be greater than zero';
  END IF;

  SELECT l.*, c.name AS class_name, g.name AS grade_name
  INTO v_learner
  FROM public.learners l
  LEFT JOIN public.classes c ON c.id = l.current_class_id
  LEFT JOIN public.grades g ON g.id = l.current_grade_id
  WHERE l.id = p_learner_id AND l.school_id = p_school_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Learner not found in school';
  END IF;

  SELECT full_name INTO v_actor_name FROM public.profiles WHERE id = auth.uid();

  INSERT INTO public.payments (
    school_id, learner_id, academic_year_id, term_id, payment_date,
    amount, currency, original_amount, original_currency, exchange_rate_used,
    payment_method, transaction_reference, payer_name, notes, recorded_by
  )
  VALUES (
    p_school_id, p_learner_id, p_academic_year_id, p_term_id, p_payment_date,
    p_amount, p_currency, COALESCE(p_original_amount, p_amount), COALESCE(p_original_currency, p_currency), p_exchange_rate_used,
    p_payment_method, p_transaction_reference, p_payer_name, p_notes, auth.uid()
  )
  RETURNING id INTO v_payment_id;

  IF p_invoice_id IS NOT NULL THEN
    INSERT INTO public.payment_allocations (school_id, payment_id, invoice_id, amount, currency)
    VALUES (p_school_id, v_payment_id, p_invoice_id, p_amount, p_currency);
  END IF;

  -- Compute updated balance in the payment's own currency ONLY
  SELECT COALESCE(outstanding_balance, 0) INTO v_balance
  FROM public.v_learner_fee_balances
  WHERE learner_id = p_learner_id AND currency = p_currency;

  v_balance := COALESCE(v_balance, 0);

  SELECT COALESCE(receipt_prefix, 'RCP') INTO v_prefix FROM public.schools WHERE id = p_school_id;
  SELECT COUNT(*) + 1 INTO v_seq FROM public.receipts WHERE school_id = p_school_id;
  v_receipt_number := format('%s-%s-%s', v_prefix, TO_CHAR(p_payment_date, 'YYYY'), LPAD(v_seq::TEXT, 5, '0'));

  INSERT INTO public.receipts (
    school_id, receipt_number, payment_id, learner_id,
    balance_after_payment, currency, issued_by, snapshot
  )
  VALUES (
    p_school_id, v_receipt_number, v_payment_id, p_learner_id,
    v_balance, p_currency, auth.uid(),
    jsonb_build_object(
      'learner_name', v_learner.first_name || ' ' || v_learner.surname,
      'admission_number', v_learner.admission_number,
      'class_name', v_learner.class_name,
      'grade_name', v_learner.grade_name,
      'amount', p_amount,
      'currency', p_currency,
      'payment_method', p_payment_method,
      'payment_date', p_payment_date,
      'transaction_reference', p_transaction_reference,
      'authorized_staff', COALESCE(v_actor_name, 'Bursar'),
      'balance_after_payment', v_balance
    )
  )
  RETURNING id INTO v_receipt_id;

  -- Audit log
  INSERT INTO public.audit_logs (school_id, actor_id, actor_name, action, entity_type, entity_id, summary, metadata)
  VALUES (
    p_school_id, auth.uid(), v_actor_name, 'payment.recorded', 'payment', v_payment_id,
    format('Recorded %s %s payment from %s (%s) — Receipt %s', p_currency, p_amount, v_learner.first_name || ' ' || v_learner.surname, v_learner.admission_number, v_receipt_number),
    jsonb_build_object('receipt_number', v_receipt_number, 'currency', p_currency, 'amount', p_amount, 'method', p_payment_method)
  );

  RETURN jsonb_build_object(
    'payment_id', v_payment_id,
    'receipt_id', v_receipt_id,
    'receipt_number', v_receipt_number,
    'balance_after_payment', v_balance,
    'currency', p_currency
  );
END;
$$;
