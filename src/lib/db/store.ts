import { createDemoDatabase } from '@/lib/demo-seed';
import { computeLearnerFeeAccount, getGradeSymbolForMark, round2 } from '@/lib/db/calculations';
import { todayISO, uuid } from '@/lib/utils';
import type {
  AcademicYear,
  Announcement,
  AppRole,
  Assessment,
  AttendanceRecord,
  AttendanceStatus,
  CreditNote,
  CurrencyCode,
  EnrollmentStatus,
  ExchangeRate,
  FeeCategory,
  FeeStructure,
  GenderType,
  Grade,
  GradingScale,
  Guardian,
  Learner,
  LearnerInvoice,
  LearnerSensitiveNotes,
  Payment,
  PaymentMethod,
  Receipt,
  ResultStatus,
  School,
  SchoolClass,
  StageLevel,
  Subject,
  Teacher,
  Term,
  UserProfile,
  WallFlexDatabase,
} from '@/types/database';

const STORAGE_KEY = 'wallflex_sms_db_v1';

let memoryCache: WallFlexDatabase | null = null;
const listeners = new Set<() => void>();

export function subscribeDb(fn: () => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

function notify() {
  listeners.forEach((fn) => fn());
}

export function loadDb(): WallFlexDatabase {
  if (memoryCache) return memoryCache;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as WallFlexDatabase;
      if (parsed && parsed.meta && Array.isArray(parsed.schools)) {
        memoryCache = parsed;
        return parsed;
      }
    }
  } catch {
    // Fall back to demo seed
  }
  const seeded = createDemoDatabase();
  saveDb(seeded);
  return seeded;
}

function saveDb(db: WallFlexDatabase): void {
  db.meta.last_updated = new Date().toISOString();
  memoryCache = db;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
  } catch {
    // Ignore storage quota errors
  }
  notify();
}

export function resetDemoDatabase(): WallFlexDatabase {
  const seeded = createDemoDatabase();
  saveDb(seeded);
  return seeded;
}

export function clearDemoOperationalData(actor: UserProfile): WallFlexDatabase {
  assertRole(actor, ['school_admin']);
  const db = structuredClone(loadDb());
  const school = db.schools[0];
  if (school) school.is_demo_data = false;
  db.learners = [];
  db.learner_sensitive_notes = [];
  db.guardians = [];
  db.learner_guardians = [];
  db.enrollments = [];
  db.learner_subjects = [];
  db.attendance = [];
  db.learner_invoices = [];
  db.payments = [];
  db.credit_notes = [];
  db.receipts = [];
  db.assessments = [];
  db.examination_results = [];
  db.announcements = [];
  db.audit_logs = [];
  db.meta.seeded_demo = false;
  logAudit(db, actor, 'system.demo_cleared', 'system', school?.id, 'Cleared demonstration learner and transaction records');
  saveDb(db);
  return db;
}

// ---------- AUTHORIZATION GUARD (mirrors RLS policies) ----------
function assertRole(actor: UserProfile | null, allowed: AppRole[], message?: string) {
  if (!actor) throw new Error('Authentication required.');
  if (!actor.roles.some((r) => allowed.includes(r))) {
    throw new Error(message ?? `Permission denied: requires ${allowed.join(' or ')}.`);
  }
}

function logAudit(
  db: WallFlexDatabase,
  actor: UserProfile,
  action: string,
  entity_type: string,
  entity_id: string | undefined,
  summary: string,
  metadata?: Record<string, unknown>,
) {
  db.audit_logs.unshift({
    id: uuid(),
    school_id: actor.school_id,
    actor_id: actor.id,
    actor_name: actor.full_name,
    action,
    entity_type,
    entity_id,
    summary,
    metadata,
    created_at: new Date().toISOString(),
  });
}

function getNextAdmissionNumber(db: WallFlexDatabase, schoolId: string): string {
  const school = db.schools.find((s) => s.id === schoolId);
  const prefix = school?.admission_prefix || 'WF';
  const year = new Date().getFullYear();
  const count = db.learners.length + 1;
  let candidate = `${prefix}-${year}-${String(count).padStart(3, '0')}`;
  let bump = count;
  while (db.learners.some((l) => l.admission_number === candidate)) {
    bump++;
    candidate = `${prefix}-${year}-${String(bump).padStart(3, '0')}`;
  }
  return candidate;
}

// ---------- LEARNERS ----------
export interface RegisterLearnerInput {
  admission_number?: string;
  first_name: string;
  middle_name?: string;
  surname: string;
  date_of_birth: string;
  gender: GenderType;
  nationality?: string;
  residential_address?: string;
  admission_date: string;
  previous_school?: string;
  current_academic_year_id: string;
  current_term_id: string;
  current_grade_id: string;
  current_class_id: string;
  admin_notes?: string;
  // Guardian
  guardian_id?: string; // Link existing guardian
  guardian_full_name?: string;
  guardian_relationship?: string;
  guardian_phone?: string;
  guardian_alt_phone?: string;
  guardian_email?: string;
  guardian_address?: string;
  guardian_emergency_contact?: string;
  // Optional sensitive notes
  medical_information?: string;
  allergies?: string;
  special_education_notes?: string;
  // Auto-register compulsory grade subjects
  auto_register_compulsory_subjects?: boolean;
}

export function registerLearner(actor: UserProfile, input: RegisterLearnerInput): Learner {
  assertRole(actor, ['school_admin'], 'Only School Administrators can register learners.');
  const db = structuredClone(loadDb());
  const now = new Date().toISOString();
  const admission_number =
    input.admission_number?.trim() || getNextAdmissionNumber(db, actor.school_id);

  if (db.learners.some((l) => l.admission_number.toLowerCase() === admission_number.toLowerCase())) {
    throw new Error(`Admission number "${admission_number}" is already registered.`);
  }

  const learner: Learner = {
    id: uuid(),
    school_id: actor.school_id,
    admission_number,
    first_name: input.first_name.trim(),
    middle_name: input.middle_name?.trim() || undefined,
    surname: input.surname.trim(),
    date_of_birth: input.date_of_birth,
    gender: input.gender,
    nationality: input.nationality?.trim() || 'Zimbabwean',
    residential_address: input.residential_address?.trim() || undefined,
    admission_date: input.admission_date || todayISO(),
    previous_school: input.previous_school?.trim() || undefined,
    current_academic_year_id: input.current_academic_year_id,
    current_term_id: input.current_term_id,
    current_grade_id: input.current_grade_id,
    current_class_id: input.current_class_id,
    enrollment_status: 'active',
    admin_notes: input.admin_notes?.trim() || undefined,
    created_at: now,
    updated_at: now,
  };
  db.learners.unshift(learner);

  // Create enrollment history record
  db.enrollments.push({
    id: uuid(),
    school_id: actor.school_id,
    learner_id: learner.id,
    academic_year_id: input.current_academic_year_id,
    term_id: input.current_term_id,
    grade_id: input.current_grade_id,
    class_id: input.current_class_id,
    enrollment_date: learner.admission_date,
    end_date: null,
    status: 'active',
    remarks: 'Initial registration',
    created_at: now,
  });

  // Sensitive notes (restricted)
  if (input.medical_information || input.allergies || input.special_education_notes) {
    db.learner_sensitive_notes.push({
      learner_id: learner.id,
      school_id: actor.school_id,
      medical_information: input.medical_information?.trim() || undefined,
      allergies: input.allergies?.trim() || undefined,
      special_education_notes: input.special_education_notes?.trim() || undefined,
      updated_by: actor.id,
      updated_at: now,
    });
  }

  // Guardian creation or linking
  if (input.guardian_id) {
    db.learner_guardians.push({
      id: uuid(),
      school_id: actor.school_id,
      learner_id: learner.id,
      guardian_id: input.guardian_id,
      relationship: input.guardian_relationship?.trim() || 'Guardian',
      is_primary: true,
      is_fee_payer: true,
      is_emergency_contact: true,
      created_at: now,
    });
  } else if (input.guardian_full_name?.trim() && input.guardian_phone?.trim()) {
    const guardian: Guardian = {
      id: uuid(),
      school_id: actor.school_id,
      full_name: input.guardian_full_name.trim(),
      phone: input.guardian_phone.trim(),
      alternative_phone: input.guardian_alt_phone?.trim() || undefined,
      email: input.guardian_email?.trim() || undefined,
      residential_address: input.guardian_address?.trim() || input.residential_address?.trim() || undefined,
      emergency_contact: input.guardian_emergency_contact?.trim() || input.guardian_phone.trim(),
      created_at: now,
    };
    db.guardians.push(guardian);
    db.learner_guardians.push({
      id: uuid(),
      school_id: actor.school_id,
      learner_id: learner.id,
      guardian_id: guardian.id,
      relationship: input.guardian_relationship?.trim() || 'Parent',
      is_primary: true,
      is_fee_payer: true,
      is_emergency_contact: true,
      created_at: now,
    });
  }

  // Auto-register compulsory subjects for the grade if requested
  if (input.auto_register_compulsory_subjects) {
    const compulsory = db.grade_subjects.filter(
      (gs) => gs.grade_id === input.current_grade_id && gs.is_compulsory,
    );
    for (const gs of compulsory) {
      db.learner_subjects.push({
        id: uuid(),
        school_id: actor.school_id,
        learner_id: learner.id,
        subject_id: gs.subject_id,
        academic_year_id: input.current_academic_year_id,
        term_id: input.current_term_id,
        status: 'registered',
        effective_from: learner.admission_date,
        registered_by: actor.id,
        created_at: now,
        updated_at: now,
      });
    }
  }

  const cls = db.classes.find((c) => c.id === input.current_class_id);
  logAudit(
    db,
    actor,
    'learner.registered',
    'learner',
    learner.id,
    `Registered learner ${learner.first_name} ${learner.surname} (${learner.admission_number}) into ${cls?.name ?? 'class'}`,
  );
  saveDb(db);
  return learner;
}

export function updateLearner(
  actor: UserProfile,
  learnerId: string,
  patch: Partial<Learner>,
  sensitive?: Partial<LearnerSensitiveNotes>,
): Learner {
  assertRole(actor, ['school_admin']);
  const db = structuredClone(loadDb());
  const idx = db.learners.findIndex((l) => l.id === learnerId);
  if (idx === -1) throw new Error('Learner not found.');
  const now = new Date().toISOString();

  const updated = { ...db.learners[idx], ...patch, updated_at: now };
  db.learners[idx] = updated;

  if (sensitive) {
    const sIdx = db.learner_sensitive_notes.findIndex((n) => n.learner_id === learnerId);
    if (sIdx === -1) {
      db.learner_sensitive_notes.push({
        learner_id: learnerId,
        school_id: actor.school_id,
        ...sensitive,
        updated_by: actor.id,
        updated_at: now,
      });
    } else {
      db.learner_sensitive_notes[sIdx] = {
        ...db.learner_sensitive_notes[sIdx],
        ...sensitive,
        updated_by: actor.id,
        updated_at: now,
      };
    }
  }

  logAudit(db, actor, 'learner.updated', 'learner', learnerId, `Updated profile for ${updated.first_name} ${updated.surname} (${updated.admission_number})`);
  saveDb(db);
  return updated;
}

export function changeLearnerPlacement(
  actor: UserProfile,
  learnerId: string,
  action: 'promote' | 'transfer' | 'withdraw' | 'archive' | 'reactivate',
  opts: {
    targetGradeId?: string;
    targetClassId?: string;
    targetAcademicYearId?: string;
    targetTermId?: string;
    reason?: string;
  },
) {
  assertRole(actor, ['school_admin']);
  const db = structuredClone(loadDb());
  const learner = db.learners.find((l) => l.id === learnerId);
  if (!learner) throw new Error('Learner not found.');
  const now = new Date().toISOString();
  const today = todayISO();

  if (action === 'promote' || action === 'transfer') {
    if (!opts.targetGradeId || !opts.targetClassId) {
      throw new Error('Target grade and class are required.');
    }
    // Close current active enrollment
    db.enrollments
      .filter((e) => e.learner_id === learnerId && e.status === 'active')
      .forEach((e) => {
        e.end_date = today;
        e.status = action === 'promote' ? 'graduated' : 'transferred';
      });
    const yr = opts.targetAcademicYearId || learner.current_academic_year_id!;
    const tm = opts.targetTermId || learner.current_term_id;
    db.enrollments.push({
      id: uuid(),
      school_id: actor.school_id,
      learner_id: learnerId,
      academic_year_id: yr,
      term_id: tm,
      grade_id: opts.targetGradeId,
      class_id: opts.targetClassId,
      enrollment_date: today,
      end_date: null,
      status: 'active',
      remarks: opts.reason || (action === 'promote' ? 'Promoted' : 'Transferred class'),
      created_at: now,
    });
    learner.current_grade_id = opts.targetGradeId;
    learner.current_class_id = opts.targetClassId;
    learner.current_academic_year_id = yr;
    learner.current_term_id = tm;
    learner.enrollment_status = 'active';
  } else if (action === 'withdraw') {
    learner.enrollment_status = 'withdrawn';
    learner.withdrawal_reason = opts.reason || 'Withdrawn';
  } else if (action === 'archive') {
    learner.enrollment_status = 'archived';
    learner.archived_at = now;
  } else if (action === 'reactivate') {
    learner.enrollment_status = 'active';
    learner.archived_at = null;
  }
  learner.updated_at = now;

  logAudit(db, actor, `learner.${action}`, 'learner', learnerId, `${action.toUpperCase()} learner ${learner.first_name} ${learner.surname} (${learner.admission_number})${opts.reason ? ` — ${opts.reason}` : ''}`);
  saveDb(db);
}

export function bulkImportLearners(
  actor: UserProfile,
  rows: Array<Record<string, string>>,
  defaults: { academicYearId: string; termId: string; gradeId: string; classId: string },
): { imported: number; errors: string[] } {
  assertRole(actor, ['school_admin']);
  const errors: string[] = [];
  let imported = 0;

  rows.forEach((row, idx) => {
    const first_name = (row.first_name || row['First Name'] || '').trim();
    const surname = (row.surname || row['Surname'] || row['Last Name'] || '').trim();
    if (!first_name || !surname) {
      errors.push(`Row ${idx + 2}: missing first name or surname.`);
      return;
    }
    const rawGender = (row.gender || row['Gender'] || 'male').toLowerCase();
    const gender: GenderType = rawGender.startsWith('f') ? 'female' : 'male';
    const dob = (row.date_of_birth || row['Date of Birth'] || '2012-01-01').trim();
    try {
      registerLearner(actor, {
        admission_number: (row.admission_number || row['Admission Number'] || '').trim() || undefined,
        first_name,
        surname,
        gender,
        date_of_birth: dob,
        admission_date: todayISO(),
        residential_address: (row.address || row['Address'] || '').trim(),
        current_academic_year_id: defaults.academicYearId,
        current_term_id: defaults.termId,
        current_grade_id: defaults.gradeId,
        current_class_id: defaults.classId,
        guardian_full_name: (row.guardian_name || row['Guardian Name'] || '').trim(),
        guardian_phone: (row.guardian_phone || row['Guardian Phone'] || '').trim(),
        guardian_relationship: (row.relationship || row['Relationship'] || 'Parent').trim(),
        auto_register_compulsory_subjects: true,
      });
      imported++;
    } catch (e) {
      errors.push(`Row ${idx + 2}: ${(e as Error).message}`);
    }
  });
  return { imported, errors };
}

// ---------- GRADES, CLASSES, SUBJECTS & ACADEMIC STRUCTURE ----------
export function createAcademicYear(actor: UserProfile, input: Omit<AcademicYear, 'id' | 'school_id' | 'created_at'>) {
  assertRole(actor, ['school_admin']);
  const db = structuredClone(loadDb());
  if (input.is_current) db.academic_years.forEach((y) => (y.is_current = false));
  const item: AcademicYear = { ...input, id: uuid(), school_id: actor.school_id, created_at: new Date().toISOString() };
  db.academic_years.push(item);
  logAudit(db, actor, 'academic_year.created', 'academic_year', item.id, `Created academic year ${item.name}`);
  saveDb(db);
  return item;
}

export function createTerm(actor: UserProfile, input: Omit<Term, 'id' | 'school_id' | 'created_at'>) {
  assertRole(actor, ['school_admin']);
  const db = structuredClone(loadDb());
  if (input.is_current) db.terms.forEach((t) => (t.is_current = false));
  const item: Term = { ...input, id: uuid(), school_id: actor.school_id, created_at: new Date().toISOString() };
  db.terms.push(item);
  logAudit(db, actor, 'term.created', 'term', item.id, `Created term ${item.name}`);
  saveDb(db);
  return item;
}

export function createGrade(actor: UserProfile, input: Omit<Grade, 'id' | 'school_id' | 'created_at'>) {
  assertRole(actor, ['school_admin']);
  const db = structuredClone(loadDb());
  if (db.grades.some((g) => g.code.toLowerCase() === input.code.toLowerCase())) {
    throw new Error(`Grade code "${input.code}" already exists.`);
  }
  const item: Grade = { ...input, id: uuid(), school_id: actor.school_id, created_at: new Date().toISOString() };
  db.grades.push(item);
  logAudit(db, actor, 'grade.created', 'grade', item.id, `Created grade ${item.name} (${item.code})`);
  saveDb(db);
  return item;
}

export function createClass(actor: UserProfile, input: Omit<SchoolClass, 'id' | 'school_id' | 'created_at'>) {
  assertRole(actor, ['school_admin']);
  const db = structuredClone(loadDb());
  if (db.classes.some((c) => c.academic_year_id === input.academic_year_id && c.name.toLowerCase() === input.name.toLowerCase())) {
    throw new Error(`Class "${input.name}" already exists for this academic year.`);
  }
  const item: SchoolClass = { ...input, id: uuid(), school_id: actor.school_id, created_at: new Date().toISOString() };
  db.classes.push(item);
  logAudit(db, actor, 'class.created', 'class', item.id, `Created class ${item.name}`);
  saveDb(db);
  return item;
}

export function createTeacher(actor: UserProfile, input: Omit<Teacher, 'id' | 'school_id' | 'created_at'>) {
  assertRole(actor, ['school_admin']);
  const db = structuredClone(loadDb());
  const item: Teacher = { ...input, id: uuid(), school_id: actor.school_id, created_at: new Date().toISOString() };
  db.teachers.push(item);
  logAudit(db, actor, 'teacher.created', 'teacher', item.id, `Added teacher ${item.first_name} ${item.surname} (${item.employee_number})`);
  saveDb(db);
  return item;
}

export function createOrUpdateSubject(
  actor: UserProfile,
  input: Omit<Subject, 'id' | 'school_id' | 'created_at'> & { id?: string },
) {
  assertRole(actor, ['school_admin']);
  const db = structuredClone(loadDb());
  if (input.id) {
    const idx = db.subjects.findIndex((s) => s.id === input.id);
    if (idx === -1) throw new Error('Subject not found.');
    db.subjects[idx] = { ...db.subjects[idx], ...input };
    logAudit(db, actor, 'subject.updated', 'subject', input.id, `Updated subject ${input.name} (${input.code})`);
    saveDb(db);
    return db.subjects[idx];
  }
  if (db.subjects.some((s) => s.code.toLowerCase() === input.code.toLowerCase())) {
    throw new Error(`Subject code "${input.code}" already exists.`);
  }
  const item: Subject = { ...input, id: uuid(), school_id: actor.school_id, created_at: new Date().toISOString() };
  db.subjects.push(item);
  logAudit(db, actor, 'subject.created', 'subject', item.id, `Created subject ${item.name} (${item.code})`);
  saveDb(db);
  return item;
}

export function toggleGradeSubject(
  actor: UserProfile,
  gradeId: string,
  subjectId: string,
  isCompulsory: boolean,
  remove?: boolean,
) {
  assertRole(actor, ['school_admin']);
  const db = structuredClone(loadDb());
  const idx = db.grade_subjects.findIndex((gs) => gs.grade_id === gradeId && gs.subject_id === subjectId);
  if (remove) {
    if (idx !== -1) db.grade_subjects.splice(idx, 1);
  } else if (idx !== -1) {
    db.grade_subjects[idx].is_compulsory = isCompulsory;
  } else {
    db.grade_subjects.push({
      id: uuid(),
      school_id: actor.school_id,
      grade_id: gradeId,
      subject_id: subjectId,
      is_compulsory: isCompulsory,
      created_at: new Date().toISOString(),
    });
  }
  saveDb(db);
}

export function registerLearnerSubject(
  actor: UserProfile,
  learnerId: string,
  subjectId: string,
  academicYearId: string,
  termId?: string | null,
  effectiveFrom?: string,
) {
  assertRole(actor, ['school_admin']);
  const db = structuredClone(loadDb());
  // Prevent duplicate active registrations
  const dup = db.learner_subjects.find(
    (ls) =>
      ls.learner_id === learnerId &&
      ls.subject_id === subjectId &&
      ls.academic_year_id === academicYearId &&
      ls.status === 'registered',
  );
  if (dup) throw new Error('Learner is already registered for this subject in the selected academic year.');

  const now = new Date().toISOString();
  db.learner_subjects.push({
    id: uuid(),
    school_id: actor.school_id,
    learner_id: learnerId,
    subject_id: subjectId,
    academic_year_id: academicYearId,
    term_id: termId ?? null,
    status: 'registered',
    effective_from: effectiveFrom || todayISO(),
    effective_to: null,
    registered_by: actor.id,
    created_at: now,
    updated_at: now,
  });

  const learner = db.learners.find((l) => l.id === learnerId);
  const subject = db.subjects.find((s) => s.id === subjectId);
  logAudit(db, actor, 'subject.registered', 'learner_subject', learnerId, `Registered ${learner?.first_name} ${learner?.surname} for ${subject?.name}`);
  saveDb(db);
}

export function dropLearnerSubject(actor: UserProfile, learnerSubjectId: string, effectiveTo?: string, remarks?: string) {
  assertRole(actor, ['school_admin']);
  const db = structuredClone(loadDb());
  const row = db.learner_subjects.find((ls) => ls.id === learnerSubjectId);
  if (!row) throw new Error('Subject registration record not found.');
  row.status = 'dropped';
  row.effective_to = effectiveTo || todayISO();
  row.remarks = remarks;
  row.updated_at = new Date().toISOString();

  const learner = db.learners.find((l) => l.id === row.learner_id);
  const subject = db.subjects.find((s) => s.id === row.subject_id);
  logAudit(db, actor, 'subject.dropped', 'learner_subject', row.learner_id, `Dropped ${subject?.name} for ${learner?.first_name} ${learner?.surname} (history retained)`);
  saveDb(db);
}

export function assignTeacherSubject(
  actor: UserProfile,
  teacherId: string,
  subjectId: string,
  classId: string,
  academicYearId: string,
) {
  assertRole(actor, ['school_admin']);
  const db = structuredClone(loadDb());
  if (
    db.teacher_subjects.some(
      (ts) => ts.teacher_id === teacherId && ts.subject_id === subjectId && ts.class_id === classId && ts.academic_year_id === academicYearId,
    )
  ) {
    throw new Error('This teacher is already assigned to this subject and class.');
  }
  db.teacher_subjects.push({
    id: uuid(),
    school_id: actor.school_id,
    teacher_id: teacherId,
    subject_id: subjectId,
    class_id: classId,
    academic_year_id: academicYearId,
    created_at: new Date().toISOString(),
  });
  saveDb(db);
}

// ---------- FEES, INVOICING, PAYMENTS, RECEIPTS & CREDIT NOTES ----------
export function createFeeCategory(actor: UserProfile, input: Omit<FeeCategory, 'id' | 'school_id' | 'created_at'>) {
  assertRole(actor, ['school_admin', 'bursar']);
  const db = structuredClone(loadDb());
  if (db.fee_categories.some((fc) => fc.code.toLowerCase() === input.code.toLowerCase())) {
    throw new Error(`Fee category code "${input.code}" already exists.`);
  }
  const item: FeeCategory = { ...input, id: uuid(), school_id: actor.school_id, created_at: new Date().toISOString() };
  db.fee_categories.push(item);
  logAudit(db, actor, 'fee_category.created', 'fee_category', item.id, `Created fee category ${item.name} (${item.code})`);
  saveDb(db);
  return item;
}

export function removeFeeCategory(actor: UserProfile, categoryId: string) {
  assertRole(actor, ['school_admin', 'bursar']);
  const db = structuredClone(loadDb());
  const used = db.fee_structures.some((fs) => fs.fee_category_id === categoryId);
  const fc = db.fee_categories.find((c) => c.id === categoryId);
  if (!fc) return;
  if (used) {
    fc.is_active = false;
  } else {
    db.fee_categories = db.fee_categories.filter((c) => c.id !== categoryId);
  }
  saveDb(db);
}

export function createFeeStructure(actor: UserProfile, input: Omit<FeeStructure, 'id' | 'school_id' | 'created_at'>) {
  assertRole(actor, ['school_admin', 'bursar']);
  const db = structuredClone(loadDb());
  const item: FeeStructure = { ...input, id: uuid(), school_id: actor.school_id, created_at: new Date().toISOString() };
  db.fee_structures.push(item);
  logAudit(db, actor, 'fee_structure.created', 'fee_structure', item.id, `Configured ${item.currency} ${item.amount.toFixed(2)} fee structure`);
  saveDb(db);
  return item;
}

export function recordExchangeRate(actor: UserProfile, input: Omit<ExchangeRate, 'id' | 'school_id' | 'created_by' | 'created_at'>) {
  assertRole(actor, ['school_admin', 'bursar']);
  const db = structuredClone(loadDb());
  const item: ExchangeRate = {
    ...input,
    id: uuid(),
    school_id: actor.school_id,
    created_by: actor.id,
    created_at: new Date().toISOString(),
  };
  db.exchange_rates.unshift(item);
  logAudit(db, actor, 'exchange_rate.recorded', 'exchange_rate', item.id, `Recorded FX rate: 1 ${input.base_currency} = ${input.rate} ${input.quote_currency} (historical payments unchanged)`);
  saveDb(db);
  return item;
}

export function createLearnerInvoice(
  actor: UserProfile,
  input: {
    learner_id: string;
    academic_year_id: string;
    term_id: string;
    currency: CurrencyCode;
    due_date?: string;
    previous_balance?: number;
    notes?: string;
    items: Array<{ fee_category_id?: string | null; description: string; quantity: number; unit_amount: number }>;
  },
): LearnerInvoice {
  assertRole(actor, ['school_admin', 'bursar']);
  if (input.items.length === 0) throw new Error('Invoice must have at least one fee item.');
  const db = structuredClone(loadDb());
  const seq = db.learner_invoices.length + 1;
  const year = new Date().getFullYear();
  const invoice_number = `INV-${year}-${String(seq).padStart(4, '0')}`;
  const id = uuid();
  const items = input.items.map((it) => ({
    id: uuid(),
    invoice_id: id,
    fee_category_id: it.fee_category_id ?? null,
    description: it.description,
    quantity: it.quantity,
    unit_amount: round2(it.unit_amount),
    amount: round2(it.quantity * it.unit_amount),
  }));
  const total_amount = round2(items.reduce((s, i) => s + i.amount, 0));

  const invoice: LearnerInvoice = {
    id,
    school_id: actor.school_id,
    invoice_number,
    learner_id: input.learner_id,
    academic_year_id: input.academic_year_id,
    term_id: input.term_id,
    currency: input.currency,
    issue_date: todayISO(),
    due_date: input.due_date || null,
    previous_balance: round2(input.previous_balance ?? 0),
    total_amount,
    status: 'issued',
    notes: input.notes,
    items,
    created_by: actor.id,
    created_at: new Date().toISOString(),
  };
  db.learner_invoices.unshift(invoice);

  const learner = db.learners.find((l) => l.id === input.learner_id);
  logAudit(db, actor, 'invoice.created', 'invoice', invoice.id, `Issued invoice ${invoice_number} (${input.currency} ${total_amount.toFixed(2)}) for ${learner?.first_name} ${learner?.surname}`);
  saveDb(db);
  return invoice;
}

export function recordPayment(
  actor: UserProfile,
  input: {
    learner_id: string;
    academic_year_id: string;
    term_id: string;
    payment_date: string;
    amount: number;
    currency: CurrencyCode;
    payment_method: PaymentMethod;
    transaction_reference?: string;
    payer_name?: string;
    notes?: string;
    invoice_id?: string | null;
    fee_allocation_label?: string;
    original_amount?: number;
    original_currency?: CurrencyCode;
    exchange_rate_used?: number | null;
  },
): { payment: Payment; receipt: Receipt } {
  assertRole(actor, ['school_admin', 'bursar'], 'Only School Administrators or Bursars can record payments.');
  if (input.amount <= 0) throw new Error('Payment amount must be greater than zero.');

  const db = structuredClone(loadDb());
  const learner = db.learners.find((l) => l.id === input.learner_id);
  if (!learner) throw new Error('Learner not found.');
  const cls = db.classes.find((c) => c.id === learner.current_class_id);
  const grade = db.grades.find((g) => g.id === learner.current_grade_id);
  const term = db.terms.find((t) => t.id === input.term_id);
  const year = db.academic_years.find((y) => y.id === input.academic_year_id);
  const school = db.schools.find((s) => s.id === actor.school_id);

  const now = new Date().toISOString();
  const paymentId = uuid();
  const amount = round2(input.amount);

  const payment: Payment = {
    id: paymentId,
    school_id: actor.school_id,
    learner_id: input.learner_id,
    academic_year_id: input.academic_year_id,
    term_id: input.term_id,
    payment_date: input.payment_date || todayISO(),
    amount,
    currency: input.currency,
    original_amount: input.original_amount ?? amount,
    original_currency: input.original_currency ?? input.currency,
    exchange_rate_used: input.exchange_rate_used ?? null,
    payment_method: input.payment_method,
    transaction_reference: input.transaction_reference?.trim() || undefined,
    payer_name: input.payer_name?.trim() || undefined,
    notes: input.notes?.trim() || undefined,
    recorded_by: actor.id,
    recorded_by_name: actor.full_name,
    is_reversed: false,
    allocations: input.invoice_id
      ? [{ id: uuid(), payment_id: paymentId, invoice_id: input.invoice_id, amount, currency: input.currency }]
      : [],
    created_at: now,
  };
  db.payments.unshift(payment);

  // Update invoice status if linked
  if (input.invoice_id) {
    const inv = db.learner_invoices.find((i) => i.id === input.invoice_id);
    if (inv && inv.currency === input.currency) {
      const paidForInv = db.payments
        .filter((p) => !p.is_reversed && p.allocations.some((a) => a.invoice_id === inv.id))
        .reduce((s, p) => s + p.amount, 0);
      const creditsForInv = db.credit_notes
        .filter((c) => c.invoice_id === inv.id && c.currency === inv.currency)
        .reduce((s, c) => s + c.amount, 0);
      const due = inv.previous_balance + inv.total_amount - creditsForInv;
      inv.status = paidForInv >= due - 0.005 ? 'paid' : paidForInv > 0 ? 'partial' : inv.status;
    }
  }

  // Strictly compute remaining balance in the payment's OWN currency only
  const acct = computeLearnerFeeAccount(db, input.learner_id).by_currency[input.currency];
  const balanceAfter = acct.outstanding_balance;

  const rcpPrefix = school?.receipt_prefix || 'RCP';
  const rcpSeq = db.receipts.length + 1;
  const rcpYear = payment.payment_date.slice(0, 4);
  const receipt_number = `${rcpPrefix}-${rcpYear}-${String(rcpSeq).padStart(5, '0')}`;

  const receipt: Receipt = {
    id: uuid(),
    school_id: actor.school_id,
    receipt_number,
    payment_id: paymentId,
    learner_id: input.learner_id,
    issued_at: now,
    balance_after_payment: balanceAfter,
    currency: input.currency,
    issued_by: actor.id,
    snapshot: {
      learner_name: `${learner.first_name} ${learner.surname}`,
      admission_number: learner.admission_number,
      class_name: cls?.name ?? 'Unassigned',
      grade_name: grade?.name ?? 'Unassigned',
      amount,
      currency: input.currency,
      original_amount: payment.original_amount,
      original_currency: payment.original_currency,
      exchange_rate_used: payment.exchange_rate_used,
      payment_method: input.payment_method,
      payment_date: payment.payment_date,
      transaction_reference: payment.transaction_reference,
      payer_name: payment.payer_name,
      term_name: term?.name ?? 'Term',
      academic_year_name: year?.name ?? 'Academic Year',
      authorized_staff: actor.full_name,
      balance_after_payment: balanceAfter,
      fee_allocation_label: input.fee_allocation_label,
    },
    created_at: now,
  };
  db.receipts.unshift(receipt);

  logAudit(
    db,
    actor,
    'payment.recorded',
    'payment',
    paymentId,
    `Recorded ${input.currency} ${amount.toFixed(2)} (${input.payment_method}) for ${learner.first_name} ${learner.surname} (${learner.admission_number}) — Receipt ${receipt_number}`,
    { receipt_number, currency: input.currency, amount, method: input.payment_method },
  );

  saveDb(db);
  return { payment, receipt };
}

export function issueCreditNote(
  actor: UserProfile,
  input: {
    learner_id: string;
    invoice_id?: string | null;
    academic_year_id: string;
    term_id: string;
    currency: CurrencyCode;
    amount: number;
    reason: string;
  },
): CreditNote {
  assertRole(actor, ['school_admin', 'bursar']);
  if (input.amount <= 0) throw new Error('Credit amount must be greater than zero.');
  const db = structuredClone(loadDb());
  const seq = db.credit_notes.length + 1;
  const cn: CreditNote = {
    id: uuid(),
    school_id: actor.school_id,
    credit_note_number: `CN-${new Date().getFullYear()}-${String(seq).padStart(4, '0')}`,
    learner_id: input.learner_id,
    invoice_id: input.invoice_id ?? null,
    academic_year_id: input.academic_year_id,
    term_id: input.term_id,
    currency: input.currency,
    amount: round2(input.amount),
    reason: input.reason.trim(),
    approved_by: actor.id,
    approved_by_name: actor.full_name,
    approved_at: new Date().toISOString(),
    created_at: new Date().toISOString(),
  };
  db.credit_notes.unshift(cn);
  const learner = db.learners.find((l) => l.id === input.learner_id);
  logAudit(db, actor, 'credit_note.approved', 'credit_note', cn.id, `Approved ${cn.currency} ${cn.amount.toFixed(2)} credit note (${cn.credit_note_number}) for ${learner?.first_name} ${learner?.surname}`);
  saveDb(db);
  return cn;
}

// ---------- ATTENDANCE ----------
export function saveClassAttendance(
  actor: UserProfile,
  classId: string,
  date: string,
  academicYearId: string,
  termId: string | null,
  entries: Array<{ learner_id: string; status: AttendanceStatus; reason?: string }>,
) {
  assertRole(actor, ['school_admin', 'teacher']);
  const db = structuredClone(loadDb());
  const now = new Date().toISOString();

  for (const entry of entries) {
    const existing = db.attendance.find(
      (a) => a.learner_id === entry.learner_id && a.attendance_date === date,
    );
    if (existing) {
      existing.status = entry.status;
      existing.reason = entry.reason?.trim() || undefined;
      existing.recorded_by = actor.id;
    } else {
      db.attendance.push({
        id: uuid(),
        school_id: actor.school_id,
        learner_id: entry.learner_id,
        class_id: classId,
        academic_year_id: academicYearId,
        term_id: termId,
        attendance_date: date,
        status: entry.status,
        reason: entry.reason?.trim() || undefined,
        recorded_by: actor.id,
        created_at: now,
      });
    }
  }
  const cls = db.classes.find((c) => c.id === classId);
  logAudit(db, actor, 'attendance.recorded', 'class', classId, `Marked attendance for ${cls?.name ?? 'class'} on ${date} (${entries.length} learners)`);
  saveDb(db);
}

// ---------- ACADEMICS ----------
export function createAssessment(
  actor: UserProfile,
  input: Omit<Assessment, 'id' | 'school_id' | 'created_by' | 'created_at'>,
): Assessment {
  assertRole(actor, ['school_admin', 'teacher']);
  const db = structuredClone(loadDb());
  const item: Assessment = {
    ...input,
    id: uuid(),
    school_id: actor.school_id,
    created_by: actor.id,
    created_at: new Date().toISOString(),
  };
  db.assessments.unshift(item);
  logAudit(db, actor, 'assessment.created', 'assessment', item.id, `Created assessment "${item.title}"`);
  saveDb(db);
  return item;
}

export function saveAssessmentMarks(
  actor: UserProfile,
  assessmentId: string,
  entries: Array<{ learner_id: string; score: number | null; teacher_comment?: string }>,
  status: ResultStatus = 'draft',
) {
  assertRole(actor, ['school_admin', 'teacher']);
  const db = structuredClone(loadDb());
  const assessment = db.assessments.find((a) => a.id === assessmentId);
  if (!assessment) throw new Error('Assessment not found.');
  const cls = db.classes.find((c) => c.id === assessment.class_id);
  const grade = db.grades.find((g) => g.id === cls?.grade_id);
  const now = new Date().toISOString();

  for (const entry of entries) {
    if (entry.score !== null && (entry.score < 0 || entry.score > assessment.max_score)) {
      throw new Error(`Score must be between 0 and ${assessment.max_score}.`);
    }
    const pct = entry.score !== null ? round2((entry.score / assessment.max_score) * 100) : null;
    const gInfo = pct !== null ? getGradeSymbolForMark(db.grading_scales, pct, grade?.stage) : null;

    const existing = db.examination_results.find(
      (r) => r.assessment_id === assessmentId && r.learner_id === entry.learner_id,
    );
    if (existing) {
      existing.score = entry.score;
      existing.percentage = pct;
      existing.grade_symbol = gInfo?.symbol;
      existing.teacher_comment = entry.teacher_comment?.trim() || existing.teacher_comment;
      if (status !== 'published' || actor.roles.includes('school_admin')) {
        existing.status = status;
      }
      existing.updated_at = now;
    } else {
      db.examination_results.push({
        id: uuid(),
        school_id: actor.school_id,
        assessment_id: assessmentId,
        learner_id: entry.learner_id,
        academic_year_id: assessment.academic_year_id,
        term_id: assessment.term_id,
        subject_id: assessment.subject_id,
        score: entry.score,
        percentage: pct,
        grade_symbol: gInfo?.symbol,
        teacher_comment: entry.teacher_comment?.trim() || undefined,
        status: status === 'published' && !actor.roles.includes('school_admin') ? 'submitted' : status,
        recorded_by: actor.id,
        published_by: status === 'published' && actor.roles.includes('school_admin') ? actor.id : null,
        published_at: status === 'published' && actor.roles.includes('school_admin') ? now : null,
        updated_at: now,
      });
    }
  }
  logAudit(db, actor, 'marks.saved', 'assessment', assessmentId, `Saved marks for "${assessment.title}" (${entries.length} learners, status: ${status})`);
  saveDb(db);
}

export function publishAssessmentResults(actor: UserProfile, assessmentId: string) {
  assertRole(actor, ['school_admin', 'school_head'], 'Only School Administrators or Heads can publish results.');
  const db = structuredClone(loadDb());
  const now = new Date().toISOString();
  const assessment = db.assessments.find((a) => a.id === assessmentId);
  db.examination_results
    .filter((r) => r.assessment_id === assessmentId)
    .forEach((r) => {
      r.status = 'published';
      r.published_by = actor.id;
      r.published_at = now;
      r.updated_at = now;
    });
  logAudit(db, actor, 'results.published', 'assessment', assessmentId, `Published results for "${assessment?.title ?? assessmentId}"`);
  saveDb(db);
}

// ---------- GUARDIANS, ANNOUNCEMENTS, SETTINGS, USERS ----------
export function linkGuardianToLearner(
  actor: UserProfile,
  learnerId: string,
  guardianId: string,
  relationship: string,
) {
  assertRole(actor, ['school_admin']);
  const db = structuredClone(loadDb());
  if (db.learner_guardians.some((lg) => lg.learner_id === learnerId && lg.guardian_id === guardianId)) {
    throw new Error('This guardian is already linked to the learner.');
  }
  db.learner_guardians.push({
    id: uuid(),
    school_id: actor.school_id,
    learner_id: learnerId,
    guardian_id: guardianId,
    relationship: relationship.trim() || 'Guardian',
    is_primary: false,
    is_fee_payer: true,
    is_emergency_contact: true,
    created_at: new Date().toISOString(),
  });
  saveDb(db);
}

export function createAnnouncement(actor: UserProfile, input: Omit<Announcement, 'id' | 'school_id' | 'published_by' | 'published_by_name' | 'published_at'>) {
  assertRole(actor, ['school_admin', 'school_head']);
  const db = structuredClone(loadDb());
  const item: Announcement = {
    ...input,
    id: uuid(),
    school_id: actor.school_id,
    published_by: actor.id,
    published_by_name: actor.full_name,
    published_at: new Date().toISOString(),
  };
  db.announcements.unshift(item);
  logAudit(db, actor, 'announcement.published', 'announcement', item.id, `Published announcement "${item.title}"`);
  saveDb(db);
  return item;
}

export function updateSchoolSettings(actor: UserProfile, patch: Partial<School>) {
  assertRole(actor, ['school_admin']);
  const db = structuredClone(loadDb());
  db.schools[0] = { ...db.schools[0], ...patch, updated_at: new Date().toISOString() };
  logAudit(db, actor, 'school.updated', 'school', db.schools[0].id, 'Updated school profile and configuration');
  saveDb(db);
}

export function updateGradingScale(actor: UserProfile, scales: GradingScale[]) {
  assertRole(actor, ['school_admin']);
  const db = structuredClone(loadDb());
  db.grading_scales = scales;
  logAudit(db, actor, 'grading.updated', 'grading_scale', undefined, 'Updated configurable grading scale rules');
  saveDb(db);
}

export function updateUserRole(actor: UserProfile, profileId: string, roles: AppRole[]) {
  assertRole(actor, ['school_admin']);
  const db = structuredClone(loadDb());
  const p = db.profiles.find((u) => u.id === profileId);
  if (!p) throw new Error('User not found.');
  p.roles = roles;
  p.updated_at = new Date().toISOString();
  logAudit(db, actor, 'user.role_updated', 'profile', profileId, `Updated roles for ${p.full_name} to ${roles.join(', ')}`);
  saveDb(db);
}

export function addUserAccount(
  actor: UserProfile,
  input: { full_name: string; email: string; phone?: string; role: AppRole },
) {
  assertRole(actor, ['school_admin']);
  const db = structuredClone(loadDb());
  if (db.profiles.some((p) => p.email.toLowerCase() === input.email.toLowerCase())) {
    throw new Error('A user with this email already exists.');
  }
  const now = new Date().toISOString();
  const profile: UserProfile = {
    id: uuid(),
    school_id: actor.school_id,
    full_name: input.full_name.trim(),
    email: input.email.trim().toLowerCase(),
    phone: input.phone?.trim(),
    is_active: true,
    roles: [input.role],
    created_at: now,
    updated_at: now,
  };
  db.profiles.push(profile);
  logAudit(db, actor, 'user.created', 'profile', profile.id, `Created account for ${profile.full_name} (${input.role})`);
  saveDb(db);
  return profile;
}
