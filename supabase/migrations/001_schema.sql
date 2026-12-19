-- ============================================================================
-- WallFlex School Management System
-- Migration 001: Core Relational Schema (PostgreSQL / Supabase)
-- Designed for Zimbabwean Primary & Secondary Schools (USD & ZWG Multi-Currency)
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ---------- ENUM TYPES ----------
CREATE TYPE public.app_role AS ENUM (
  'school_admin',
  'school_head',
  'bursar',
  'teacher',
  'parent'
);

CREATE TYPE public.currency_code AS ENUM ('USD', 'ZWG');

CREATE TYPE public.enrollment_status AS ENUM (
  'active',
  'transferred',
  'withdrawn',
  'graduated',
  'archived'
);

CREATE TYPE public.gender_type AS ENUM ('male', 'female');

CREATE TYPE public.subject_registration_status AS ENUM (
  'registered',
  'dropped',
  'completed'
);

CREATE TYPE public.attendance_status AS ENUM (
  'present',
  'absent',
  'late',
  'excused'
);

CREATE TYPE public.payment_method AS ENUM (
  'cash',
  'ecocash',
  'bank_transfer',
  'innbucks',
  'onemoney',
  'cheque',
  'other'
);

CREATE TYPE public.invoice_status AS ENUM (
  'draft',
  'issued',
  'partial',
  'paid',
  'overdue',
  'void'
);

CREATE TYPE public.result_status AS ENUM (
  'draft',
  'submitted',
  'published'
);

CREATE TYPE public.stage_level AS ENUM (
  'ecd',
  'infant',
  'junior',
  'upper_primary',
  'lower_secondary',
  'upper_secondary'
);

-- ---------- UPDATED_AT TRIGGER FUNCTION ----------
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

-- ---------- 1. SCHOOLS ----------
CREATE TABLE public.schools (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  short_name TEXT,
  motto TEXT,
  registration_number TEXT,
  school_type TEXT NOT NULL DEFAULT 'combined' CHECK (school_type IN ('primary', 'secondary', 'combined')),
  curriculum TEXT NOT NULL DEFAULT 'ZIMSEC',
  address TEXT,
  city TEXT,
  province TEXT,
  phone TEXT,
  email TEXT,
  website TEXT,
  logo_url TEXT,
  default_currency public.currency_code NOT NULL DEFAULT 'USD',
  enabled_currencies public.currency_code[] NOT NULL DEFAULT ARRAY['USD', 'ZWG']::public.currency_code[],
  admission_prefix TEXT NOT NULL DEFAULT 'WF',
  receipt_prefix TEXT NOT NULL DEFAULT 'RCP',
  is_demo_data BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ---------- 2. PROFILES (1:1 with auth.users) ----------
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  school_id UUID NOT NULL REFERENCES public.schools(id) ON DELETE RESTRICT,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT,
  avatar_url TEXT,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ---------- 3. USER ROLES ----------
CREATE TABLE public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  school_id UUID NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  role public.app_role NOT NULL,
  assigned_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, school_id, role)
);

-- ---------- 4. ACADEMIC YEARS ----------
CREATE TABLE public.academic_years (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id UUID NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  is_current BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (end_date > start_date),
  UNIQUE (school_id, name)
);

-- ---------- 5. TERMS ----------
CREATE TABLE public.terms (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id UUID NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  academic_year_id UUID NOT NULL REFERENCES public.academic_years(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  term_number SMALLINT NOT NULL CHECK (term_number BETWEEN 1 AND 4),
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  is_current BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (end_date > start_date),
  UNIQUE (academic_year_id, term_number)
);

-- ---------- 6. GRADES / FORMS (Fully Configurable) ----------
CREATE TABLE public.grades (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id UUID NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  code TEXT NOT NULL,
  stage public.stage_level NOT NULL DEFAULT 'lower_secondary',
  sort_order SMALLINT NOT NULL DEFAULT 1,
  min_subjects SMALLINT NOT NULL DEFAULT 1,
  max_subjects SMALLINT NOT NULL DEFAULT 12,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (school_id, code)
);

-- ---------- 7. TEACHERS ----------
CREATE TABLE public.teachers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id UUID NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  profile_id UUID UNIQUE REFERENCES public.profiles(id) ON DELETE SET NULL,
  employee_number TEXT NOT NULL,
  first_name TEXT NOT NULL,
  surname TEXT NOT NULL,
  gender public.gender_type,
  phone TEXT,
  email TEXT,
  qualification TEXT,
  specialization TEXT,
  hire_date DATE,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (school_id, employee_number)
);

-- ---------- 8. CLASSES / STREAMS ----------
CREATE TABLE public.classes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id UUID NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  academic_year_id UUID NOT NULL REFERENCES public.academic_years(id) ON DELETE CASCADE,
  grade_id UUID NOT NULL REFERENCES public.grades(id) ON DELETE RESTRICT,
  name TEXT NOT NULL,
  stream TEXT,
  room TEXT,
  capacity SMALLINT NOT NULL DEFAULT 40 CHECK (capacity > 0),
  class_teacher_id UUID REFERENCES public.teachers(id) ON DELETE SET NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (school_id, academic_year_id, name)
);

-- ---------- 9. LEARNERS ----------
CREATE TABLE public.learners (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id UUID NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  admission_number TEXT NOT NULL,
  first_name TEXT NOT NULL,
  middle_name TEXT,
  surname TEXT NOT NULL,
  date_of_birth DATE NOT NULL,
  gender public.gender_type NOT NULL,
  nationality TEXT DEFAULT 'Zimbabwean',
  national_id TEXT,
  residential_address TEXT,
  photo_url TEXT,
  admission_date DATE NOT NULL DEFAULT CURRENT_DATE,
  previous_school TEXT,
  current_academic_year_id UUID REFERENCES public.academic_years(id) ON DELETE SET NULL,
  current_term_id UUID REFERENCES public.terms(id) ON DELETE SET NULL,
  current_grade_id UUID REFERENCES public.grades(id) ON DELETE SET NULL,
  current_class_id UUID REFERENCES public.classes(id) ON DELETE SET NULL,
  enrollment_status public.enrollment_status NOT NULL DEFAULT 'active',
  admin_notes TEXT,
  withdrawal_reason TEXT,
  archived_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (school_id, admission_number)
);

-- Restricted medical & SEN notes (separate table for tight RLS enforcement)
CREATE TABLE public.learner_sensitive_notes (
  learner_id UUID PRIMARY KEY REFERENCES public.learners(id) ON DELETE CASCADE,
  school_id UUID NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  medical_information TEXT,
  allergies TEXT,
  blood_group TEXT,
  special_education_notes TEXT,
  updated_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Learner documents (stored in Supabase Storage)
CREATE TABLE public.learner_documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id UUID NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  learner_id UUID NOT NULL REFERENCES public.learners(id) ON DELETE CASCADE,
  document_type TEXT NOT NULL,
  file_name TEXT NOT NULL,
  storage_path TEXT NOT NULL,
  uploaded_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ---------- 10. GUARDIANS ----------
CREATE TABLE public.guardians (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id UUID NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  profile_id UUID UNIQUE REFERENCES public.profiles(id) ON DELETE SET NULL,
  full_name TEXT NOT NULL,
  national_id TEXT,
  phone TEXT NOT NULL,
  alternative_phone TEXT,
  email TEXT,
  residential_address TEXT,
  occupation TEXT,
  emergency_contact TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ---------- 11. LEARNER <-> GUARDIANS (Many-to-Many) ----------
CREATE TABLE public.learner_guardians (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id UUID NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  learner_id UUID NOT NULL REFERENCES public.learners(id) ON DELETE CASCADE,
  guardian_id UUID NOT NULL REFERENCES public.guardians(id) ON DELETE CASCADE,
  relationship TEXT NOT NULL,
  is_primary BOOLEAN NOT NULL DEFAULT FALSE,
  is_fee_payer BOOLEAN NOT NULL DEFAULT TRUE,
  is_emergency_contact BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (learner_id, guardian_id)
);

-- ---------- 12. ENROLLMENTS (Historical tracking across years/terms/classes) ----------
CREATE TABLE public.enrollments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id UUID NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  learner_id UUID NOT NULL REFERENCES public.learners(id) ON DELETE CASCADE,
  academic_year_id UUID NOT NULL REFERENCES public.academic_years(id) ON DELETE CASCADE,
  term_id UUID REFERENCES public.terms(id) ON DELETE SET NULL,
  grade_id UUID NOT NULL REFERENCES public.grades(id) ON DELETE RESTRICT,
  class_id UUID NOT NULL REFERENCES public.classes(id) ON DELETE RESTRICT,
  enrollment_date DATE NOT NULL DEFAULT CURRENT_DATE,
  end_date DATE,
  status public.enrollment_status NOT NULL DEFAULT 'active',
  remarks TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ---------- 13. SUBJECTS ----------
CREATE TABLE public.subjects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id UUID NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  code TEXT NOT NULL,
  name TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'Core',
  description TEXT,
  is_practical BOOLEAN NOT NULL DEFAULT FALSE,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (school_id, code)
);

-- ---------- 14. GRADE SUBJECTS ----------
CREATE TABLE public.grade_subjects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id UUID NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  grade_id UUID NOT NULL REFERENCES public.grades(id) ON DELETE CASCADE,
  subject_id UUID NOT NULL REFERENCES public.subjects(id) ON DELETE CASCADE,
  is_compulsory BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (grade_id, subject_id)
);

-- ---------- 15. LEARNER SUBJECTS (Individual registration + history) ----------
CREATE TABLE public.learner_subjects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id UUID NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  learner_id UUID NOT NULL REFERENCES public.learners(id) ON DELETE CASCADE,
  subject_id UUID NOT NULL REFERENCES public.subjects(id) ON DELETE RESTRICT,
  academic_year_id UUID NOT NULL REFERENCES public.academic_years(id) ON DELETE CASCADE,
  term_id UUID REFERENCES public.terms(id) ON DELETE SET NULL,
  status public.subject_registration_status NOT NULL DEFAULT 'registered',
  effective_from DATE NOT NULL DEFAULT CURRENT_DATE,
  effective_to DATE,
  registered_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  remarks TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Prevent duplicate active registrations for the same learner/subject/year
CREATE UNIQUE INDEX idx_learner_subjects_unique_active
  ON public.learner_subjects (learner_id, subject_id, academic_year_id)
  WHERE status = 'registered';

-- ---------- 16. TEACHER SUBJECTS ----------
CREATE TABLE public.teacher_subjects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id UUID NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  teacher_id UUID NOT NULL REFERENCES public.teachers(id) ON DELETE CASCADE,
  subject_id UUID NOT NULL REFERENCES public.subjects(id) ON DELETE CASCADE,
  class_id UUID NOT NULL REFERENCES public.classes(id) ON DELETE CASCADE,
  academic_year_id UUID NOT NULL REFERENCES public.academic_years(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (teacher_id, subject_id, class_id, academic_year_id)
);

-- ---------- 17. ATTENDANCE ----------
CREATE TABLE public.attendance (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id UUID NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  learner_id UUID NOT NULL REFERENCES public.learners(id) ON DELETE CASCADE,
  class_id UUID NOT NULL REFERENCES public.classes(id) ON DELETE CASCADE,
  academic_year_id UUID NOT NULL REFERENCES public.academic_years(id) ON DELETE CASCADE,
  term_id UUID REFERENCES public.terms(id) ON DELETE SET NULL,
  attendance_date DATE NOT NULL,
  status public.attendance_status NOT NULL DEFAULT 'present',
  reason TEXT,
  recorded_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (learner_id, attendance_date)
);

-- ---------- 18. FEE CATEGORIES ----------
CREATE TABLE public.fee_categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id UUID NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  code TEXT NOT NULL,
  description TEXT,
  is_mandatory BOOLEAN NOT NULL DEFAULT TRUE,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (school_id, code)
);

-- ---------- 19. EXCHANGE RATES (Historical audit trail; never mutates past payments) ----------
CREATE TABLE public.exchange_rates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id UUID NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  base_currency public.currency_code NOT NULL DEFAULT 'USD',
  quote_currency public.currency_code NOT NULL DEFAULT 'ZWG',
  rate NUMERIC(14, 4) NOT NULL CHECK (rate > 0),
  effective_date DATE NOT NULL DEFAULT CURRENT_DATE,
  source TEXT,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ---------- 20. FEE STRUCTURES ----------
CREATE TABLE public.fee_structures (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id UUID NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  academic_year_id UUID NOT NULL REFERENCES public.academic_years(id) ON DELETE CASCADE,
  term_id UUID NOT NULL REFERENCES public.terms(id) ON DELETE CASCADE,
  grade_id UUID REFERENCES public.grades(id) ON DELETE CASCADE,
  class_id UUID REFERENCES public.classes(id) ON DELETE CASCADE,
  learner_id UUID REFERENCES public.learners(id) ON DELETE CASCADE,
  fee_category_id UUID NOT NULL REFERENCES public.fee_categories(id) ON DELETE RESTRICT,
  amount NUMERIC(14, 2) NOT NULL CHECK (amount >= 0),
  currency public.currency_code NOT NULL,
  due_date DATE,
  description TEXT,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ---------- 21. LEARNER INVOICES (Strictly single-currency per invoice) ----------
CREATE TABLE public.learner_invoices (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id UUID NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  invoice_number TEXT NOT NULL,
  learner_id UUID NOT NULL REFERENCES public.learners(id) ON DELETE RESTRICT,
  academic_year_id UUID NOT NULL REFERENCES public.academic_years(id) ON DELETE RESTRICT,
  term_id UUID NOT NULL REFERENCES public.terms(id) ON DELETE RESTRICT,
  currency public.currency_code NOT NULL,
  issue_date DATE NOT NULL DEFAULT CURRENT_DATE,
  due_date DATE,
  previous_balance NUMERIC(14, 2) NOT NULL DEFAULT 0,
  total_amount NUMERIC(14, 2) NOT NULL DEFAULT 0 CHECK (total_amount >= 0),
  status public.invoice_status NOT NULL DEFAULT 'issued',
  notes TEXT,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (school_id, invoice_number)
);

-- ---------- 22. INVOICE ITEMS ----------
CREATE TABLE public.invoice_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id UUID NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  invoice_id UUID NOT NULL REFERENCES public.learner_invoices(id) ON DELETE CASCADE,
  fee_category_id UUID REFERENCES public.fee_categories(id) ON DELETE SET NULL,
  description TEXT NOT NULL,
  quantity NUMERIC(10, 2) NOT NULL DEFAULT 1 CHECK (quantity > 0),
  unit_amount NUMERIC(14, 2) NOT NULL CHECK (unit_amount >= 0),
  amount NUMERIC(14, 2) GENERATED ALWAYS AS (quantity * unit_amount) STORED,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ---------- 23. PAYMENTS (Immutable ledger records) ----------
CREATE TABLE public.payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id UUID NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  learner_id UUID NOT NULL REFERENCES public.learners(id) ON DELETE RESTRICT,
  academic_year_id UUID NOT NULL REFERENCES public.academic_years(id) ON DELETE RESTRICT,
  term_id UUID NOT NULL REFERENCES public.terms(id) ON DELETE RESTRICT,
  payment_date DATE NOT NULL DEFAULT CURRENT_DATE,
  amount NUMERIC(14, 2) NOT NULL CHECK (amount > 0),
  currency public.currency_code NOT NULL,
  original_amount NUMERIC(14, 2),
  original_currency public.currency_code,
  exchange_rate_used NUMERIC(14, 4),
  payment_method public.payment_method NOT NULL,
  transaction_reference TEXT,
  payer_name TEXT,
  notes TEXT,
  recorded_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  is_reversed BOOLEAN NOT NULL DEFAULT FALSE,
  reversed_reason TEXT,
  reversed_at TIMESTAMPTZ,
  reversed_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ---------- 24. PAYMENT ALLOCATIONS ----------
CREATE TABLE public.payment_allocations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id UUID NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  payment_id UUID NOT NULL REFERENCES public.payments(id) ON DELETE CASCADE,
  invoice_id UUID REFERENCES public.learner_invoices(id) ON DELETE RESTRICT,
  fee_category_id UUID REFERENCES public.fee_categories(id) ON DELETE SET NULL,
  amount NUMERIC(14, 2) NOT NULL CHECK (amount > 0),
  currency public.currency_code NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ---------- 25. CREDIT NOTES (Approved discounts / bursaries / credits) ----------
CREATE TABLE public.credit_notes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id UUID NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  credit_note_number TEXT NOT NULL,
  learner_id UUID NOT NULL REFERENCES public.learners(id) ON DELETE RESTRICT,
  invoice_id UUID REFERENCES public.learner_invoices(id) ON DELETE SET NULL,
  academic_year_id UUID NOT NULL REFERENCES public.academic_years(id) ON DELETE RESTRICT,
  term_id UUID NOT NULL REFERENCES public.terms(id) ON DELETE RESTRICT,
  currency public.currency_code NOT NULL,
  amount NUMERIC(14, 2) NOT NULL CHECK (amount > 0),
  reason TEXT NOT NULL,
  approved_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  approved_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (school_id, credit_note_number)
);

-- ---------- 26. RECEIPTS ----------
CREATE TABLE public.receipts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id UUID NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  receipt_number TEXT NOT NULL,
  payment_id UUID NOT NULL UNIQUE REFERENCES public.payments(id) ON DELETE RESTRICT,
  learner_id UUID NOT NULL REFERENCES public.learners(id) ON DELETE RESTRICT,
  issued_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  balance_after_payment NUMERIC(14, 2) NOT NULL,
  currency public.currency_code NOT NULL,
  issued_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  snapshot JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (school_id, receipt_number)
);

-- ---------- 27. GRADING SCALES (Configurable, e.g. ZIMSEC) ----------
CREATE TABLE public.grading_scales (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id UUID NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  stage public.stage_level,
  symbol TEXT NOT NULL,
  min_mark NUMERIC(5, 2) NOT NULL CHECK (min_mark >= 0 AND min_mark <= 100),
  max_mark NUMERIC(5, 2) NOT NULL CHECK (max_mark >= 0 AND max_mark <= 100),
  points SMALLINT,
  descriptor TEXT,
  is_pass BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (max_mark >= min_mark)
);

-- ---------- 28. ASSESSMENT CATEGORIES ----------
CREATE TABLE public.assessment_categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id UUID NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  weight_percent NUMERIC(5, 2) NOT NULL CHECK (weight_percent >= 0 AND weight_percent <= 100),
  description TEXT,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ---------- 29. ASSESSMENTS ----------
CREATE TABLE public.assessments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id UUID NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  academic_year_id UUID NOT NULL REFERENCES public.academic_years(id) ON DELETE CASCADE,
  term_id UUID NOT NULL REFERENCES public.terms(id) ON DELETE CASCADE,
  class_id UUID NOT NULL REFERENCES public.classes(id) ON DELETE CASCADE,
  subject_id UUID NOT NULL REFERENCES public.subjects(id) ON DELETE CASCADE,
  category_id UUID REFERENCES public.assessment_categories(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  max_score NUMERIC(6, 2) NOT NULL DEFAULT 100 CHECK (max_score > 0),
  weight_percent NUMERIC(5, 2) NOT NULL DEFAULT 100 CHECK (weight_percent >= 0 AND weight_percent <= 100),
  assessment_date DATE,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ---------- 30. EXAMINATION RESULTS ----------
CREATE TABLE public.examination_results (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id UUID NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  assessment_id UUID NOT NULL REFERENCES public.assessments(id) ON DELETE CASCADE,
  learner_id UUID NOT NULL REFERENCES public.learners(id) ON DELETE CASCADE,
  academic_year_id UUID NOT NULL REFERENCES public.academic_years(id) ON DELETE CASCADE,
  term_id UUID NOT NULL REFERENCES public.terms(id) ON DELETE CASCADE,
  subject_id UUID NOT NULL REFERENCES public.subjects(id) ON DELETE CASCADE,
  score NUMERIC(6, 2) CHECK (score >= 0),
  percentage NUMERIC(5, 2) CHECK (percentage >= 0 AND percentage <= 100),
  grade_symbol TEXT,
  teacher_comment TEXT,
  status public.result_status NOT NULL DEFAULT 'draft',
  recorded_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  published_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  published_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (assessment_id, learner_id)
);

-- ---------- 31. ANNOUNCEMENTS ----------
CREATE TABLE public.announcements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id UUID NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  audience public.app_role[] NOT NULL DEFAULT ARRAY['school_admin', 'school_head', 'bursar', 'teacher', 'parent']::public.app_role[],
  is_pinned BOOLEAN NOT NULL DEFAULT FALSE,
  published_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  published_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  expires_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ---------- 32. AUDIT LOGS (Append-only) ----------
CREATE TABLE public.audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id UUID NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  actor_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  actor_name TEXT,
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id UUID,
  summary TEXT NOT NULL,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ---------- INDEXES ----------
CREATE INDEX idx_learners_school_status ON public.learners(school_id, enrollment_status) WHERE archived_at IS NULL;
CREATE INDEX idx_learners_class ON public.learners(current_class_id);
CREATE INDEX idx_learners_grade ON public.learners(current_grade_id);
CREATE INDEX idx_learners_name ON public.learners(school_id, surname, first_name);
CREATE INDEX idx_enrollments_learner ON public.enrollments(learner_id, academic_year_id);
CREATE INDEX idx_learner_subjects_learner ON public.learner_subjects(learner_id, academic_year_id, status);
CREATE INDEX idx_learner_subjects_subject ON public.learner_subjects(subject_id, academic_year_id);
CREATE INDEX idx_learner_guardians_guardian ON public.learner_guardians(guardian_id);
CREATE INDEX idx_learner_guardians_learner ON public.learner_guardians(learner_id);
CREATE INDEX idx_attendance_class_date ON public.attendance(class_id, attendance_date);
CREATE INDEX idx_attendance_learner_term ON public.attendance(learner_id, term_id);
CREATE INDEX idx_invoices_learner_currency ON public.learner_invoices(learner_id, currency, term_id);
CREATE INDEX idx_payments_learner_currency ON public.payments(learner_id, currency, term_id) WHERE is_reversed = FALSE;
CREATE INDEX idx_payments_date ON public.payments(school_id, payment_date);
CREATE INDEX idx_credit_notes_learner_currency ON public.credit_notes(learner_id, currency, term_id);
CREATE INDEX idx_exam_results_learner_term ON public.examination_results(learner_id, term_id);
CREATE INDEX idx_audit_logs_school_created ON public.audit_logs(school_id, created_at DESC);

-- ---------- UPDATED_AT TRIGGERS ----------
DO $$
DECLARE
  tbl TEXT;
BEGIN
  FOREACH tbl IN ARRAY ARRAY[
    'schools','profiles','academic_years','terms','grades','teachers','classes',
    'learners','learner_sensitive_notes','guardians','enrollments','subjects',
    'learner_subjects','attendance','fee_categories','fee_structures',
    'learner_invoices','assessments','examination_results'
  ]
  LOOP
    EXECUTE format(
      'CREATE TRIGGER trg_%s_updated_at BEFORE UPDATE ON public.%I FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();',
      tbl, tbl
    );
  END LOOP;
END;
$$;
