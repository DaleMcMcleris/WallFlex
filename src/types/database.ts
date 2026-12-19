// WallFlex School Management System — Canonical Domain Types
// Mirrors supabase/migrations/001_schema.sql 1:1

export type AppRole =
  | 'school_admin'
  | 'school_head'
  | 'bursar'
  | 'teacher'
  | 'parent';

export type CurrencyCode = 'USD' | 'ZWG';

export type EnrollmentStatus =
  | 'active'
  | 'transferred'
  | 'withdrawn'
  | 'graduated'
  | 'archived';

export type GenderType = 'male' | 'female';

export type SubjectRegistrationStatus = 'registered' | 'dropped' | 'completed';

export type AttendanceStatus = 'present' | 'absent' | 'late' | 'excused';

export type PaymentMethod =
  | 'cash'
  | 'ecocash'
  | 'bank_transfer'
  | 'innbucks'
  | 'onemoney'
  | 'cheque'
  | 'other';

export type InvoiceStatus =
  | 'draft'
  | 'issued'
  | 'partial'
  | 'paid'
  | 'overdue'
  | 'void';

export type ResultStatus = 'draft' | 'submitted' | 'published';

export type StageLevel =
  | 'ecd'
  | 'infant'
  | 'junior'
  | 'upper_primary'
  | 'lower_secondary'
  | 'upper_secondary';

export interface School {
  id: string;
  name: string;
  short_name?: string;
  motto?: string;
  registration_number?: string;
  school_type: 'primary' | 'secondary' | 'combined';
  curriculum: string;
  address?: string;
  city?: string;
  province?: string;
  phone?: string;
  email?: string;
  website?: string;
  logo_url?: string;
  default_currency: CurrencyCode;
  enabled_currencies: CurrencyCode[];
  admission_prefix: string;
  receipt_prefix: string;
  is_demo_data: boolean;
  created_at: string;
  updated_at: string;
}

export interface UserProfile {
  id: string;
  school_id: string;
  full_name: string;
  email: string;
  phone?: string;
  avatar_url?: string;
  is_active: boolean;
  roles: AppRole[];
  teacher_id?: string | null;
  guardian_id?: string | null;
  created_at: string;
  updated_at: string;
}

export interface AcademicYear {
  id: string;
  school_id: string;
  name: string;
  start_date: string;
  end_date: string;
  is_current: boolean;
  created_at: string;
}

export interface Term {
  id: string;
  school_id: string;
  academic_year_id: string;
  name: string;
  term_number: number;
  start_date: string;
  end_date: string;
  is_current: boolean;
  created_at: string;
}

export interface Grade {
  id: string;
  school_id: string;
  name: string;
  code: string;
  stage: StageLevel;
  sort_order: number;
  min_subjects: number;
  max_subjects: number;
  is_active: boolean;
  created_at: string;
}

export interface Teacher {
  id: string;
  school_id: string;
  profile_id?: string | null;
  employee_number: string;
  first_name: string;
  surname: string;
  gender?: GenderType;
  phone?: string;
  email?: string;
  qualification?: string;
  specialization?: string;
  hire_date?: string;
  is_active: boolean;
  created_at: string;
}

export interface SchoolClass {
  id: string;
  school_id: string;
  academic_year_id: string;
  grade_id: string;
  name: string;
  stream?: string;
  room?: string;
  capacity: number;
  class_teacher_id?: string | null;
  is_active: boolean;
  created_at: string;
}

export interface Learner {
  id: string;
  school_id: string;
  admission_number: string;
  first_name: string;
  middle_name?: string;
  surname: string;
  date_of_birth: string;
  gender: GenderType;
  nationality?: string;
  national_id?: string;
  residential_address?: string;
  photo_url?: string;
  admission_date: string;
  previous_school?: string;
  current_academic_year_id?: string | null;
  current_term_id?: string | null;
  current_grade_id?: string | null;
  current_class_id?: string | null;
  enrollment_status: EnrollmentStatus;
  admin_notes?: string;
  withdrawal_reason?: string;
  archived_at?: string | null;
  created_at: string;
  updated_at: string;
}

export interface LearnerSensitiveNotes {
  learner_id: string;
  school_id: string;
  medical_information?: string;
  allergies?: string;
  blood_group?: string;
  special_education_notes?: string;
  updated_by?: string | null;
  updated_at: string;
}

export interface Guardian {
  id: string;
  school_id: string;
  profile_id?: string | null;
  full_name: string;
  national_id?: string;
  phone: string;
  alternative_phone?: string;
  email?: string;
  residential_address?: string;
  occupation?: string;
  emergency_contact?: string;
  created_at: string;
}

export interface LearnerGuardian {
  id: string;
  school_id: string;
  learner_id: string;
  guardian_id: string;
  relationship: string;
  is_primary: boolean;
  is_fee_payer: boolean;
  is_emergency_contact: boolean;
  created_at: string;
}

export interface Enrollment {
  id: string;
  school_id: string;
  learner_id: string;
  academic_year_id: string;
  term_id?: string | null;
  grade_id: string;
  class_id: string;
  enrollment_date: string;
  end_date?: string | null;
  status: EnrollmentStatus;
  remarks?: string;
  created_at: string;
}

export interface Subject {
  id: string;
  school_id: string;
  code: string;
  name: string;
  category: string;
  description?: string;
  is_practical: boolean;
  is_active: boolean;
  created_at: string;
}

export interface GradeSubject {
  id: string;
  school_id: string;
  grade_id: string;
  subject_id: string;
  is_compulsory: boolean;
  created_at: string;
}

export interface LearnerSubject {
  id: string;
  school_id: string;
  learner_id: string;
  subject_id: string;
  academic_year_id: string;
  term_id?: string | null;
  status: SubjectRegistrationStatus;
  effective_from: string;
  effective_to?: string | null;
  registered_by?: string | null;
  remarks?: string;
  created_at: string;
  updated_at: string;
}

export interface TeacherSubject {
  id: string;
  school_id: string;
  teacher_id: string;
  subject_id: string;
  class_id: string;
  academic_year_id: string;
  created_at: string;
}

export interface AttendanceRecord {
  id: string;
  school_id: string;
  learner_id: string;
  class_id: string;
  academic_year_id: string;
  term_id?: string | null;
  attendance_date: string;
  status: AttendanceStatus;
  reason?: string;
  recorded_by?: string | null;
  created_at: string;
}

export interface FeeCategory {
  id: string;
  school_id: string;
  name: string;
  code: string;
  description?: string;
  is_mandatory: boolean;
  is_active: boolean;
  created_at: string;
}

export interface ExchangeRate {
  id: string;
  school_id: string;
  base_currency: CurrencyCode;
  quote_currency: CurrencyCode;
  rate: number;
  effective_date: string;
  source?: string;
  created_by?: string | null;
  created_at: string;
}

export interface FeeStructure {
  id: string;
  school_id: string;
  academic_year_id: string;
  term_id: string;
  grade_id?: string | null;
  class_id?: string | null;
  learner_id?: string | null;
  fee_category_id: string;
  amount: number;
  currency: CurrencyCode;
  due_date?: string | null;
  description?: string;
  is_active: boolean;
  created_at: string;
}

export interface InvoiceItem {
  id: string;
  invoice_id: string;
  fee_category_id?: string | null;
  description: string;
  quantity: number;
  unit_amount: number;
  amount: number;
}

export interface LearnerInvoice {
  id: string;
  school_id: string;
  invoice_number: string;
  learner_id: string;
  academic_year_id: string;
  term_id: string;
  currency: CurrencyCode;
  issue_date: string;
  due_date?: string | null;
  previous_balance: number;
  total_amount: number;
  status: InvoiceStatus;
  notes?: string;
  items: InvoiceItem[];
  created_by?: string | null;
  created_at: string;
}

export interface PaymentAllocation {
  id: string;
  payment_id: string;
  invoice_id?: string | null;
  fee_category_id?: string | null;
  amount: number;
  currency: CurrencyCode;
}

export interface Payment {
  id: string;
  school_id: string;
  learner_id: string;
  academic_year_id: string;
  term_id: string;
  payment_date: string;
  amount: number;
  currency: CurrencyCode;
  original_amount?: number;
  original_currency?: CurrencyCode;
  exchange_rate_used?: number | null;
  payment_method: PaymentMethod;
  transaction_reference?: string;
  payer_name?: string;
  notes?: string;
  recorded_by?: string | null;
  recorded_by_name?: string;
  is_reversed: boolean;
  reversed_reason?: string;
  allocations: PaymentAllocation[];
  created_at: string;
}

export interface CreditNote {
  id: string;
  school_id: string;
  credit_note_number: string;
  learner_id: string;
  invoice_id?: string | null;
  academic_year_id: string;
  term_id: string;
  currency: CurrencyCode;
  amount: number;
  reason: string;
  approved_by?: string | null;
  approved_by_name?: string;
  approved_at: string;
  created_at: string;
}

export interface Receipt {
  id: string;
  school_id: string;
  receipt_number: string;
  payment_id: string;
  learner_id: string;
  issued_at: string;
  balance_after_payment: number;
  currency: CurrencyCode;
  issued_by?: string | null;
  snapshot: {
    learner_name: string;
    admission_number: string;
    class_name: string;
    grade_name: string;
    amount: number;
    currency: CurrencyCode;
    original_amount?: number;
    original_currency?: CurrencyCode;
    exchange_rate_used?: number | null;
    payment_method: PaymentMethod;
    payment_date: string;
    transaction_reference?: string;
    payer_name?: string;
    term_name: string;
    academic_year_name: string;
    authorized_staff: string;
    balance_after_payment: number;
    fee_allocation_label?: string;
  };
  created_at: string;
}

export interface GradingScale {
  id: string;
  school_id: string;
  name: string;
  stage?: StageLevel | null;
  symbol: string;
  min_mark: number;
  max_mark: number;
  points?: number;
  descriptor: string;
  is_pass: boolean;
}

export interface AssessmentCategory {
  id: string;
  school_id: string;
  name: string;
  weight_percent: number;
  description?: string;
  is_active: boolean;
}

export interface Assessment {
  id: string;
  school_id: string;
  academic_year_id: string;
  term_id: string;
  class_id: string;
  subject_id: string;
  category_id?: string | null;
  title: string;
  max_score: number;
  weight_percent: number;
  assessment_date?: string;
  created_by?: string | null;
  created_at: string;
}

export interface ExaminationResult {
  id: string;
  school_id: string;
  assessment_id: string;
  learner_id: string;
  academic_year_id: string;
  term_id: string;
  subject_id: string;
  score: number | null;
  percentage: number | null;
  grade_symbol?: string;
  teacher_comment?: string;
  status: ResultStatus;
  recorded_by?: string | null;
  published_by?: string | null;
  published_at?: string | null;
  updated_at: string;
}

export interface Announcement {
  id: string;
  school_id: string;
  title: string;
  body: string;
  audience: AppRole[];
  is_pinned: boolean;
  published_by?: string | null;
  published_by_name?: string;
  published_at: string;
}

export interface AuditLog {
  id: string;
  school_id: string;
  actor_id?: string | null;
  actor_name: string;
  action: string;
  entity_type: string;
  entity_id?: string | null;
  summary: string;
  metadata?: Record<string, unknown>;
  created_at: string;
}

// ---------- DERIVED / COMPUTED VIEW MODELS ----------
export interface CurrencyFeeSummary {
  currency: CurrencyCode;
  previous_balance: number;
  total_charged: number;
  total_paid: number;
  total_credits: number;
  outstanding_balance: number;
}

export interface LearnerFeeAccount {
  learner_id: string;
  by_currency: Record<CurrencyCode, CurrencyFeeSummary>;
}

export interface WallFlexDatabase {
  schools: School[];
  profiles: UserProfile[];
  academic_years: AcademicYear[];
  terms: Term[];
  grades: Grade[];
  teachers: Teacher[];
  classes: SchoolClass[];
  learners: Learner[];
  learner_sensitive_notes: LearnerSensitiveNotes[];
  guardians: Guardian[];
  learner_guardians: LearnerGuardian[];
  enrollments: Enrollment[];
  subjects: Subject[];
  grade_subjects: GradeSubject[];
  learner_subjects: LearnerSubject[];
  teacher_subjects: TeacherSubject[];
  attendance: AttendanceRecord[];
  fee_categories: FeeCategory[];
  exchange_rates: ExchangeRate[];
  fee_structures: FeeStructure[];
  learner_invoices: LearnerInvoice[];
  payments: Payment[];
  credit_notes: CreditNote[];
  receipts: Receipt[];
  grading_scales: GradingScale[];
  assessment_categories: AssessmentCategory[];
  assessments: Assessment[];
  examination_results: ExaminationResult[];
  announcements: Announcement[];
  audit_logs: AuditLog[];
  meta: {
    version: number;
    seeded_demo: boolean;
    last_updated: string;
  };
}
