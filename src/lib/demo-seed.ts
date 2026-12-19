import type { WallFlexDatabase } from '@/types/database';

const SCHOOL_ID = '11111111-1111-1111-1111-111111111111';
const YEAR_2025 = '22222222-2222-2222-2222-222222222025';
const YEAR_2026 = '22222222-2222-2222-2222-222222222026';
const TERM_1 = '33333333-3333-3333-3333-333333330001';
const TERM_2 = '33333333-3333-3333-3333-333333330002';
const TERM_3 = '33333333-3333-3333-3333-333333330003';

export const DEMO_USERS = {
  admin: '00000000-0000-0000-0000-000000000001',
  head: '00000000-0000-0000-0000-000000000002',
  bursar: '00000000-0000-0000-0000-000000000003',
  teacher: '00000000-0000-0000-0000-000000000004',
  parent: '00000000-0000-0000-0000-000000000005',
};

export function createDemoDatabase(): WallFlexDatabase {
  const now = '2026-10-15T08:30:00.000Z';

  // Teachers
  const teachers = [
    { id: 't-1', school_id: SCHOOL_ID, profile_id: DEMO_USERS.teacher, employee_number: 'EMP-001', first_name: 'Tatenda', surname: 'Chikwanda', gender: 'male' as const, phone: '+263 77 245 8810', email: 'teacher@wallflex-demo.ac.zw', qualification: 'BSc Ed (UZ)', specialization: 'Mathematics & Computer Science', hire_date: '2021-01-12', is_active: true, created_at: now },
    { id: 't-2', school_id: SCHOOL_ID, profile_id: null, employee_number: 'EMP-002', first_name: 'Rumbidzai', surname: 'Ndlovu', gender: 'female' as const, phone: '+263 71 398 1122', email: 'r.ndlovu@wallflex-demo.ac.zw', qualification: 'BA Ed (MSU)', specialization: 'English Language & Literature', hire_date: '2019-05-03', is_active: true, created_at: now },
    { id: 't-3', school_id: SCHOOL_ID, profile_id: null, employee_number: 'EMP-003', first_name: 'Farai', surname: 'Makoni', gender: 'male' as const, phone: '+263 78 512 4401', email: 'f.makoni@wallflex-demo.ac.zw', qualification: 'BSc (NUST)', specialization: 'Combined Science, Physics & Chemistry', hire_date: '2022-09-01', is_active: true, created_at: now },
    { id: 't-4', school_id: SCHOOL_ID, profile_id: null, employee_number: 'EMP-004', first_name: 'Nyasha', surname: 'Mutasa', gender: 'female' as const, phone: '+263 77 603 7742', email: 'n.mutasa@wallflex-demo.ac.zw', qualification: 'BEd (GZU)', specialization: 'Shona & Heritage Studies', hire_date: '2020-01-10', is_active: true, created_at: now },
    { id: 't-5', school_id: SCHOOL_ID, profile_id: null, employee_number: 'EMP-005', first_name: 'Blessing', surname: 'Sibanda', gender: 'male' as const, phone: '+263 77 912 3305', email: 'b.sibanda@wallflex-demo.ac.zw', qualification: 'BCom Ed (CUT)', specialization: 'Accounts, Commerce & Geography', hire_date: '2023-01-16', is_active: true, created_at: now },
    { id: 't-6', school_id: SCHOOL_ID, profile_id: null, employee_number: 'EMP-006', first_name: 'Chipo', surname: 'Mavhunga', gender: 'female' as const, phone: '+263 71 788 2201', email: 'c.mavhunga@wallflex-demo.ac.zw', qualification: 'Dip Ed (Primary)', specialization: 'ECD & Junior Primary', hire_date: '2018-05-07', is_active: true, created_at: now },
  ];

  // Grades (Configurable across ECD, Primary, Secondary)
  const grades = [
    { id: 'g-ecd-a', school_id: SCHOOL_ID, name: 'ECD A', code: 'ECDA', stage: 'ecd' as const, sort_order: 1, min_subjects: 3, max_subjects: 5, is_active: true, created_at: now },
    { id: 'g-3', school_id: SCHOOL_ID, name: 'Grade 3', code: 'G3', stage: 'junior' as const, sort_order: 5, min_subjects: 5, max_subjects: 7, is_active: true, created_at: now },
    { id: 'g-7', school_id: SCHOOL_ID, name: 'Grade 7', code: 'G7', stage: 'upper_primary' as const, sort_order: 9, min_subjects: 6, max_subjects: 8, is_active: true, created_at: now },
    { id: 'g-f1', school_id: SCHOOL_ID, name: 'Form 1', code: 'F1', stage: 'lower_secondary' as const, sort_order: 10, min_subjects: 7, max_subjects: 10, is_active: true, created_at: now },
    { id: 'g-f3', school_id: SCHOOL_ID, name: 'Form 3', code: 'F3', stage: 'lower_secondary' as const, sort_order: 12, min_subjects: 6, max_subjects: 10, is_active: true, created_at: now },
    { id: 'g-f4', school_id: SCHOOL_ID, name: 'Form 4', code: 'F4', stage: 'lower_secondary' as const, sort_order: 13, min_subjects: 6, max_subjects: 10, is_active: true, created_at: now },
    { id: 'g-f6', school_id: SCHOOL_ID, name: 'Form 6', code: 'F6', stage: 'upper_secondary' as const, sort_order: 15, min_subjects: 3, max_subjects: 4, is_active: true, created_at: now },
  ];

  // Classes / Streams
  const classes = [
    { id: 'c-ecda', school_id: SCHOOL_ID, academic_year_id: YEAR_2026, grade_id: 'g-ecd-a', name: 'ECD A Sunflower', stream: 'Sunflower', room: 'Block E1', capacity: 25, class_teacher_id: 't-6', is_active: true, created_at: now },
    { id: 'c-g3a', school_id: SCHOOL_ID, academic_year_id: YEAR_2026, grade_id: 'g-3', name: 'Grade 3A', stream: 'A', room: 'Block P3', capacity: 35, class_teacher_id: 't-6', is_active: true, created_at: now },
    { id: 'c-g7e', school_id: SCHOOL_ID, academic_year_id: YEAR_2026, grade_id: 'g-7', name: 'Grade 7 East', stream: 'East', room: 'Block P7', capacity: 38, class_teacher_id: 't-4', is_active: true, created_at: now },
    { id: 'c-f1a', school_id: SCHOOL_ID, academic_year_id: YEAR_2026, grade_id: 'g-f1', name: 'Form 1A', stream: 'A', room: 'S101', capacity: 40, class_teacher_id: 't-2', is_active: true, created_at: now },
    { id: 'c-f3a', school_id: SCHOOL_ID, academic_year_id: YEAR_2026, grade_id: 'g-f3', name: 'Form 3A', stream: 'A', room: 'S201', capacity: 36, class_teacher_id: 't-1', is_active: true, created_at: now },
    { id: 'c-f3b', school_id: SCHOOL_ID, academic_year_id: YEAR_2026, grade_id: 'g-f3', name: 'Form 3B', stream: 'B', room: 'S202', capacity: 36, class_teacher_id: 't-3', is_active: true, created_at: now },
    { id: 'c-f4a', school_id: SCHOOL_ID, academic_year_id: YEAR_2026, grade_id: 'g-f4', name: 'Form 4A', stream: 'A', room: 'S301', capacity: 35, class_teacher_id: 't-1', is_active: true, created_at: now },
    { id: 'c-f6s', school_id: SCHOOL_ID, academic_year_id: YEAR_2026, grade_id: 'g-f6', name: 'Form 6 Science', stream: 'Science', room: 'Lab 2', capacity: 25, class_teacher_id: 't-3', is_active: true, created_at: now },
  ];

  // Subjects
  const subjects = [
    { id: 's-math', school_id: SCHOOL_ID, code: '4004', name: 'Mathematics', category: 'Core', is_practical: false, is_active: true, created_at: now },
    { id: 's-eng', school_id: SCHOOL_ID, code: '4005', name: 'English Language', category: 'Core', is_practical: false, is_active: true, created_at: now },
    { id: 's-shona', school_id: SCHOOL_ID, code: '4007', name: 'Shona', category: 'Languages', is_practical: false, is_active: true, created_at: now },
    { id: 's-sci', school_id: SCHOOL_ID, code: '4003', name: 'Combined Science', category: 'Sciences', is_practical: true, is_active: true, created_at: now },
    { id: 's-geo', school_id: SCHOOL_ID, code: '4022', name: 'Geography', category: 'Humanities', is_practical: false, is_active: true, created_at: now },
    { id: 's-hist', school_id: SCHOOL_ID, code: '4044', name: 'History', category: 'Humanities', is_practical: false, is_active: true, created_at: now },
    { id: 's-cs', school_id: SCHOOL_ID, code: '4021', name: 'Computer Science', category: 'Technology', is_practical: true, is_active: true, created_at: now },
    { id: 's-acc', school_id: SCHOOL_ID, code: '4051', name: 'Accounts', category: 'Commercials', is_practical: false, is_active: true, created_at: now },
    { id: 's-comm', school_id: SCHOOL_ID, code: '4049', name: 'Commerce', category: 'Commercials', is_practical: false, is_active: true, created_at: now },
    { id: 's-agri', school_id: SCHOOL_ID, code: '4001', name: 'Agriculture', category: 'Practicals', is_practical: true, is_active: true, created_at: now },
    { id: 's-her', school_id: SCHOOL_ID, code: '4006', name: 'Heritage Studies', category: 'Core', is_practical: false, is_active: true, created_at: now },
    { id: 's-phy', school_id: SCHOOL_ID, code: '6032', name: 'Physics', category: 'Sciences', is_practical: true, is_active: true, created_at: now },
    { id: 's-chem', school_id: SCHOOL_ID, code: '6031', name: 'Chemistry', category: 'Sciences', is_practical: true, is_active: true, created_at: now },
    { id: 's-vpa', school_id: SCHOOL_ID, code: '7020', name: 'Visual & Performing Arts', category: 'Primary', is_practical: true, is_active: true, created_at: now },
  ];

  // Grade-Subject mappings
  const grade_subjects = [
    // ECD A
    { id: 'gs-1', school_id: SCHOOL_ID, grade_id: 'g-ecd-a', subject_id: 's-eng', is_compulsory: true, created_at: now },
    { id: 'gs-2', school_id: SCHOOL_ID, grade_id: 'g-ecd-a', subject_id: 's-math', is_compulsory: true, created_at: now },
    { id: 'gs-3', school_id: SCHOOL_ID, grade_id: 'g-ecd-a', subject_id: 's-vpa', is_compulsory: true, created_at: now },
    // Grade 3
    { id: 'gs-4', school_id: SCHOOL_ID, grade_id: 'g-3', subject_id: 's-math', is_compulsory: true, created_at: now },
    { id: 'gs-5', school_id: SCHOOL_ID, grade_id: 'g-3', subject_id: 's-eng', is_compulsory: true, created_at: now },
    { id: 'gs-6', school_id: SCHOOL_ID, grade_id: 'g-3', subject_id: 's-shona', is_compulsory: true, created_at: now },
    { id: 'gs-7', school_id: SCHOOL_ID, grade_id: 'g-3', subject_id: 's-her', is_compulsory: true, created_at: now },
    { id: 'gs-8', school_id: SCHOOL_ID, grade_id: 'g-3', subject_id: 's-vpa', is_compulsory: true, created_at: now },
    // Grade 7
    { id: 'gs-9', school_id: SCHOOL_ID, grade_id: 'g-7', subject_id: 's-math', is_compulsory: true, created_at: now },
    { id: 'gs-10', school_id: SCHOOL_ID, grade_id: 'g-7', subject_id: 's-eng', is_compulsory: true, created_at: now },
    { id: 'gs-11', school_id: SCHOOL_ID, grade_id: 'g-7', subject_id: 's-shona', is_compulsory: true, created_at: now },
    { id: 'gs-12', school_id: SCHOOL_ID, grade_id: 'g-7', subject_id: 's-sci', is_compulsory: true, created_at: now },
    { id: 'gs-13', school_id: SCHOOL_ID, grade_id: 'g-7', subject_id: 's-her', is_compulsory: true, created_at: now },
    { id: 'gs-14', school_id: SCHOOL_ID, grade_id: 'g-7', subject_id: 's-agri', is_compulsory: true, created_at: now },
    // Form 1
    { id: 'gs-15', school_id: SCHOOL_ID, grade_id: 'g-f1', subject_id: 's-math', is_compulsory: true, created_at: now },
    { id: 'gs-16', school_id: SCHOOL_ID, grade_id: 'g-f1', subject_id: 's-eng', is_compulsory: true, created_at: now },
    { id: 'gs-17', school_id: SCHOOL_ID, grade_id: 'g-f1', subject_id: 's-shona', is_compulsory: true, created_at: now },
    { id: 'gs-18', school_id: SCHOOL_ID, grade_id: 'g-f1', subject_id: 's-sci', is_compulsory: true, created_at: now },
    { id: 'gs-19', school_id: SCHOOL_ID, grade_id: 'g-f1', subject_id: 's-geo', is_compulsory: true, created_at: now },
    { id: 'gs-20', school_id: SCHOOL_ID, grade_id: 'g-f1', subject_id: 's-hist', is_compulsory: true, created_at: now },
    { id: 'gs-21', school_id: SCHOOL_ID, grade_id: 'g-f1', subject_id: 's-her', is_compulsory: true, created_at: now },
    { id: 'gs-22', school_id: SCHOOL_ID, grade_id: 'g-f1', subject_id: 's-cs', is_compulsory: false, created_at: now },
    // Form 3
    { id: 'gs-23', school_id: SCHOOL_ID, grade_id: 'g-f3', subject_id: 's-math', is_compulsory: true, created_at: now },
    { id: 'gs-24', school_id: SCHOOL_ID, grade_id: 'g-f3', subject_id: 's-eng', is_compulsory: true, created_at: now },
    { id: 'gs-25', school_id: SCHOOL_ID, grade_id: 'g-f3', subject_id: 's-shona', is_compulsory: true, created_at: now },
    { id: 'gs-26', school_id: SCHOOL_ID, grade_id: 'g-f3', subject_id: 's-sci', is_compulsory: true, created_at: now },
    { id: 'gs-27', school_id: SCHOOL_ID, grade_id: 'g-f3', subject_id: 's-geo', is_compulsory: false, created_at: now },
    { id: 'gs-28', school_id: SCHOOL_ID, grade_id: 'g-f3', subject_id: 's-hist', is_compulsory: false, created_at: now },
    { id: 'gs-29', school_id: SCHOOL_ID, grade_id: 'g-f3', subject_id: 's-cs', is_compulsory: false, created_at: now },
    { id: 'gs-30', school_id: SCHOOL_ID, grade_id: 'g-f3', subject_id: 's-acc', is_compulsory: false, created_at: now },
    { id: 'gs-31', school_id: SCHOOL_ID, grade_id: 'g-f3', subject_id: 's-comm', is_compulsory: false, created_at: now },
    { id: 'gs-32', school_id: SCHOOL_ID, grade_id: 'g-f3', subject_id: 's-agri', is_compulsory: false, created_at: now },
    // Form 4
    { id: 'gs-33', school_id: SCHOOL_ID, grade_id: 'g-f4', subject_id: 's-math', is_compulsory: true, created_at: now },
    { id: 'gs-34', school_id: SCHOOL_ID, grade_id: 'g-f4', subject_id: 's-eng', is_compulsory: true, created_at: now },
    { id: 'gs-35', school_id: SCHOOL_ID, grade_id: 'g-f4', subject_id: 's-shona', is_compulsory: true, created_at: now },
    { id: 'gs-36', school_id: SCHOOL_ID, grade_id: 'g-f4', subject_id: 's-sci', is_compulsory: true, created_at: now },
    { id: 'gs-37', school_id: SCHOOL_ID, grade_id: 'g-f4', subject_id: 's-geo', is_compulsory: false, created_at: now },
    { id: 'gs-38', school_id: SCHOOL_ID, grade_id: 'g-f4', subject_id: 's-acc', is_compulsory: false, created_at: now },
    { id: 'gs-39', school_id: SCHOOL_ID, grade_id: 'g-f4', subject_id: 's-cs', is_compulsory: false, created_at: now },
    // Form 6 Science
    { id: 'gs-40', school_id: SCHOOL_ID, grade_id: 'g-f6', subject_id: 's-math', is_compulsory: true, created_at: now },
    { id: 'gs-41', school_id: SCHOOL_ID, grade_id: 'g-f6', subject_id: 's-phy', is_compulsory: true, created_at: now },
    { id: 'gs-42', school_id: SCHOOL_ID, grade_id: 'g-f6', subject_id: 's-chem', is_compulsory: true, created_at: now },
    { id: 'gs-43', school_id: SCHOOL_ID, grade_id: 'g-f6', subject_id: 's-cs', is_compulsory: false, created_at: now },
  ];

  // Teacher-Subject assignments
  const teacher_subjects = [
    { id: 'ts-1', school_id: SCHOOL_ID, teacher_id: 't-1', subject_id: 's-math', class_id: 'c-f3a', academic_year_id: YEAR_2026, created_at: now },
    { id: 'ts-2', school_id: SCHOOL_ID, teacher_id: 't-1', subject_id: 's-cs', class_id: 'c-f3a', academic_year_id: YEAR_2026, created_at: now },
    { id: 'ts-3', school_id: SCHOOL_ID, teacher_id: 't-1', subject_id: 's-math', class_id: 'c-f4a', academic_year_id: YEAR_2026, created_at: now },
    { id: 'ts-4', school_id: SCHOOL_ID, teacher_id: 't-2', subject_id: 's-eng', class_id: 'c-f3a', academic_year_id: YEAR_2026, created_at: now },
    { id: 'ts-5', school_id: SCHOOL_ID, teacher_id: 't-2', subject_id: 's-eng', class_id: 'c-f1a', academic_year_id: YEAR_2026, created_at: now },
    { id: 'ts-6', school_id: SCHOOL_ID, teacher_id: 't-3', subject_id: 's-sci', class_id: 'c-f3a', academic_year_id: YEAR_2026, created_at: now },
    { id: 'ts-7', school_id: SCHOOL_ID, teacher_id: 't-3', subject_id: 's-phy', class_id: 'c-f6s', academic_year_id: YEAR_2026, created_at: now },
    { id: 'ts-8', school_id: SCHOOL_ID, teacher_id: 't-3', subject_id: 's-chem', class_id: 'c-f6s', academic_year_id: YEAR_2026, created_at: now },
    { id: 'ts-9', school_id: SCHOOL_ID, teacher_id: 't-4', subject_id: 's-shona', class_id: 'c-f3a', academic_year_id: YEAR_2026, created_at: now },
    { id: 'ts-10', school_id: SCHOOL_ID, teacher_id: 't-5', subject_id: 's-geo', class_id: 'c-f3a', academic_year_id: YEAR_2026, created_at: now },
    { id: 'ts-11', school_id: SCHOOL_ID, teacher_id: 't-5', subject_id: 's-acc', class_id: 'c-f4a', academic_year_id: YEAR_2026, created_at: now },
  ];

  // Guardians
  const guardians = [
    { id: 'gd-1', school_id: SCHOOL_ID, profile_id: DEMO_USERS.parent, full_name: 'Grace Moyo', national_id: '63-1482201-M-42', phone: '+263 77 412 8890', alternative_phone: '+263 71 224 1019', email: 'parent@wallflex-demo.ac.zw', residential_address: '18 Churchill Rd, Alexandra Park, Harare', occupation: 'Accountant', emergency_contact: '+263 77 412 8891', created_at: now },
    { id: 'gd-2', school_id: SCHOOL_ID, profile_id: null, full_name: 'Tawanda Ncube', national_id: '08-2910443-C-19', phone: '+263 77 330 4112', email: 't.ncube@example.zw', residential_address: '55 Borrowdale Rd, Harare', occupation: 'Civil Engineer', emergency_contact: '+263 71 550 8821', created_at: now },
    { id: 'gd-3', school_id: SCHOOL_ID, profile_id: null, full_name: 'Kudzanai Dube', national_id: '42-8839201-D-77', phone: '+263 78 661 2004', email: 'k.dube@example.zw', residential_address: '104 Josiah Tongogara Ave, Harare', occupation: 'Nurse', emergency_contact: '+263 77 909 1120', created_at: now },
    { id: 'gd-4', school_id: SCHOOL_ID, profile_id: null, full_name: 'Memory Gumbo', national_id: '63-7721398-G-11', phone: '+263 71 802 3319', residential_address: '9 Fife Avenue, Harare', occupation: 'Small Business Owner', emergency_contact: '+263 77 201 9981', created_at: now },
    { id: 'gd-5', school_id: SCHOOL_ID, profile_id: null, full_name: 'Simbarashe Mutema', national_id: '29-5501928-M-54', phone: '+263 77 501 7743', email: 's.mutema@example.zw', residential_address: '23 Glen Lorne Drive, Harare', occupation: 'Pharmacist', emergency_contact: '+263 77 501 7744', created_at: now },
    { id: 'gd-6', school_id: SCHOOL_ID, profile_id: null, full_name: 'Patience Zimuto', national_id: '63-3109821-Z-22', phone: '+263 78 190 4456', residential_address: '72 Enterprise Rd, Highlands, Harare', occupation: 'Teacher', emergency_contact: '+263 71 190 4457', created_at: now },
  ];

  // Learners (22 realistic Zimbabwean learners across ECD, Primary, Secondary)
  const learners = [
    // John Moyo — matches exact example in brief (Form 3A, 7 subjects!)
    { id: 'l-1', school_id: SCHOOL_ID, admission_number: 'WF-2024-001', first_name: 'John', surname: 'Moyo', date_of_birth: '2011-03-14', gender: 'male' as const, nationality: 'Zimbabwean', residential_address: '18 Churchill Rd, Alexandra Park, Harare', admission_date: '2024-01-09', previous_school: 'Avondale Primary', current_academic_year_id: YEAR_2026, current_term_id: TERM_3, current_grade_id: 'g-f3', current_class_id: 'c-f3a', enrollment_status: 'active' as const, created_at: now, updated_at: now },
    // Tendai Moyo — sibling of John Moyo (linked to Grace Moyo)
    { id: 'l-2', school_id: SCHOOL_ID, admission_number: 'WF-2022-014', first_name: 'Tendai', surname: 'Moyo', date_of_birth: '2014-08-22', gender: 'female' as const, nationality: 'Zimbabwean', residential_address: '18 Churchill Rd, Alexandra Park, Harare', admission_date: '2022-01-11', previous_school: 'Belvedere Prep', current_academic_year_id: YEAR_2026, current_term_id: TERM_3, current_grade_id: 'g-7', current_class_id: 'c-g7e', enrollment_status: 'active' as const, created_at: now, updated_at: now },
    { id: 'l-3', school_id: SCHOOL_ID, admission_number: 'WF-2024-002', first_name: 'Rufaro', surname: 'Ncube', date_of_birth: '2011-07-09', gender: 'female' as const, nationality: 'Zimbabwean', residential_address: '55 Borrowdale Rd, Harare', admission_date: '2024-01-09', current_academic_year_id: YEAR_2026, current_term_id: TERM_3, current_grade_id: 'g-f3', current_class_id: 'c-f3a', enrollment_status: 'active' as const, created_at: now, updated_at: now },
    { id: 'l-4', school_id: SCHOOL_ID, admission_number: 'WF-2024-003', first_name: 'Tinotenda', surname: 'Dube', date_of_birth: '2011-01-25', gender: 'male' as const, nationality: 'Zimbabwean', residential_address: '104 Josiah Tongogara Ave, Harare', admission_date: '2024-01-10', current_academic_year_id: YEAR_2026, current_term_id: TERM_3, current_grade_id: 'g-f3', current_class_id: 'c-f3a', enrollment_status: 'active' as const, created_at: now, updated_at: now },
    { id: 'l-5', school_id: SCHOOL_ID, admission_number: 'WF-2024-004', first_name: 'Anesu', surname: 'Gumbo', date_of_birth: '2010-11-18', gender: 'female' as const, nationality: 'Zimbabwean', residential_address: '9 Fife Avenue, Harare', admission_date: '2024-01-11', current_academic_year_id: YEAR_2026, current_term_id: TERM_3, current_grade_id: 'g-f3', current_class_id: 'c-f3a', enrollment_status: 'active' as const, created_at: now, updated_at: now },
    { id: 'l-6', school_id: SCHOOL_ID, admission_number: 'WF-2024-005', first_name: 'Kudzai', surname: 'Mutema', date_of_birth: '2011-05-03', gender: 'male' as const, nationality: 'Zimbabwean', residential_address: '23 Glen Lorne Drive, Harare', admission_date: '2024-01-11', current_academic_year_id: YEAR_2026, current_term_id: TERM_3, current_grade_id: 'g-f3', current_class_id: 'c-f3a', enrollment_status: 'active' as const, created_at: now, updated_at: now },
    { id: 'l-7', school_id: SCHOOL_ID, admission_number: 'WF-2024-006', first_name: 'Tadiwa', surname: 'Zimuto', date_of_birth: '2011-09-30', gender: 'female' as const, nationality: 'Zimbabwean', residential_address: '72 Enterprise Rd, Highlands, Harare', admission_date: '2024-01-12', current_academic_year_id: YEAR_2026, current_term_id: TERM_3, current_grade_id: 'g-f3', current_class_id: 'c-f3b', enrollment_status: 'active' as const, created_at: now, updated_at: now },
    { id: 'l-8', school_id: SCHOOL_ID, admission_number: 'WF-2024-007', first_name: 'Munashe', surname: 'Chikomo', date_of_birth: '2011-02-11', gender: 'male' as const, nationality: 'Zimbabwean', residential_address: '14 Mount Pleasant Drive, Harare', admission_date: '2024-01-12', current_academic_year_id: YEAR_2026, current_term_id: TERM_3, current_grade_id: 'g-f3', current_class_id: 'c-f3b', enrollment_status: 'active' as const, created_at: now, updated_at: now },
    { id: 'l-9', school_id: SCHOOL_ID, admission_number: 'WF-2023-010', first_name: 'Vimbai', surname: 'Mahlangu', date_of_birth: '2010-04-17', gender: 'female' as const, nationality: 'Zimbabwean', residential_address: '62 Lomagundi Rd, Harare', admission_date: '2023-01-10', current_academic_year_id: YEAR_2026, current_term_id: TERM_3, current_grade_id: 'g-f4', current_class_id: 'c-f4a', enrollment_status: 'active' as const, created_at: now, updated_at: now },
    { id: 'l-10', school_id: SCHOOL_ID, admission_number: 'WF-2023-011', first_name: 'Takunda', surname: 'Nyoni', date_of_birth: '2010-06-28', gender: 'male' as const, nationality: 'Zimbabwean', residential_address: '89 Sam Nujoma St, Harare', admission_date: '2023-01-10', current_academic_year_id: YEAR_2026, current_term_id: TERM_3, current_grade_id: 'g-f4', current_class_id: 'c-f4a', enrollment_status: 'active' as const, created_at: now, updated_at: now },
    { id: 'l-11', school_id: SCHOOL_ID, admission_number: 'WF-2023-012', first_name: 'Panashe', surname: 'Mhlanga', date_of_birth: '2010-08-05', gender: 'female' as const, nationality: 'Zimbabwean', residential_address: '33 Harare Drive, Borrowdale', admission_date: '2023-01-11', current_academic_year_id: YEAR_2026, current_term_id: TERM_3, current_grade_id: 'g-f4', current_class_id: 'c-f4a', enrollment_status: 'active' as const, created_at: now, updated_at: now },
    { id: 'l-12', school_id: SCHOOL_ID, admission_number: 'WF-2026-001', first_name: 'Tanaka', surname: 'Banda', date_of_birth: '2013-02-19', gender: 'male' as const, nationality: 'Zimbabwean', residential_address: '5 Cork Road, Belgravia, Harare', admission_date: '2026-01-13', current_academic_year_id: YEAR_2026, current_term_id: TERM_3, current_grade_id: 'g-f1', current_class_id: 'c-f1a', enrollment_status: 'active' as const, created_at: now, updated_at: now },
    { id: 'l-13', school_id: SCHOOL_ID, admission_number: 'WF-2026-002', first_name: 'Rutendo', surname: 'Maposa', date_of_birth: '2013-10-08', gender: 'female' as const, nationality: 'Zimbabwean', residential_address: '44 Arcturus Rd, Greendale, Harare', admission_date: '2026-01-13', current_academic_year_id: YEAR_2026, current_term_id: TERM_3, current_grade_id: 'g-f1', current_class_id: 'c-f1a', enrollment_status: 'active' as const, created_at: now, updated_at: now },
    { id: 'l-14', school_id: SCHOOL_ID, admission_number: 'WF-2026-003', first_name: 'Kundai', surname: 'Chigumba', date_of_birth: '2013-06-14', gender: 'male' as const, nationality: 'Zimbabwean', residential_address: '112 Herbert Chitepo Ave, Harare', admission_date: '2026-01-14', current_academic_year_id: YEAR_2026, current_term_id: TERM_3, current_grade_id: 'g-f1', current_class_id: 'c-f1a', enrollment_status: 'active' as const, created_at: now, updated_at: now },
    { id: 'l-15', school_id: SCHOOL_ID, admission_number: 'WF-2025-008', first_name: 'Tinashe', surname: 'Mpofu', date_of_birth: '2008-05-20', gender: 'male' as const, nationality: 'Zimbabwean', residential_address: '30 Ridgeway North, Harare', admission_date: '2025-01-14', current_academic_year_id: YEAR_2026, current_term_id: TERM_3, current_grade_id: 'g-f6', current_class_id: 'c-f6s', enrollment_status: 'active' as const, created_at: now, updated_at: now },
    { id: 'l-16', school_id: SCHOOL_ID, admission_number: 'WF-2025-009', first_name: 'Tariro', surname: 'Sithole', date_of_birth: '2008-12-03', gender: 'female' as const, nationality: 'Zimbabwean', residential_address: '12 East Road, Avondale, Harare', admission_date: '2025-01-14', current_academic_year_id: YEAR_2026, current_term_id: TERM_3, current_grade_id: 'g-f6', current_class_id: 'c-f6s', enrollment_status: 'active' as const, created_at: now, updated_at: now },
    { id: 'l-17', school_id: SCHOOL_ID, admission_number: 'WF-2022-015', first_name: 'Tawonga', surname: 'Ncube', date_of_birth: '2014-01-29', gender: 'male' as const, nationality: 'Zimbabwean', residential_address: '55 Borrowdale Rd, Harare', admission_date: '2022-01-11', current_academic_year_id: YEAR_2026, current_term_id: TERM_3, current_grade_id: 'g-7', current_class_id: 'c-g7e', enrollment_status: 'active' as const, created_at: now, updated_at: now },
    { id: 'l-18', school_id: SCHOOL_ID, admission_number: 'WF-2024-022', first_name: 'Makanaka', surname: 'Mutema', date_of_birth: '2018-04-12', gender: 'female' as const, nationality: 'Zimbabwean', residential_address: '23 Glen Lorne Drive, Harare', admission_date: '2024-01-15', current_academic_year_id: YEAR_2026, current_term_id: TERM_3, current_grade_id: 'g-3', current_class_id: 'c-g3a', enrollment_status: 'active' as const, created_at: now, updated_at: now },
    { id: 'l-19', school_id: SCHOOL_ID, admission_number: 'WF-2026-004', first_name: 'Nokutenda', surname: 'Dube', date_of_birth: '2022-02-07', gender: 'female' as const, nationality: 'Zimbabwean', residential_address: '104 Josiah Tongogara Ave, Harare', admission_date: '2026-01-13', current_academic_year_id: YEAR_2026, current_term_id: TERM_3, current_grade_id: 'g-ecd-a', current_class_id: 'c-ecda', enrollment_status: 'active' as const, created_at: now, updated_at: now },
    { id: 'l-20', school_id: SCHOOL_ID, admission_number: 'WF-2026-005', first_name: 'Denzel', surname: 'Gumbo', date_of_birth: '2021-11-23', gender: 'male' as const, nationality: 'Zimbabwean', residential_address: '9 Fife Avenue, Harare', admission_date: '2026-01-13', current_academic_year_id: YEAR_2026, current_term_id: TERM_3, current_grade_id: 'g-ecd-a', current_class_id: 'c-ecda', enrollment_status: 'active' as const, created_at: now, updated_at: now },
  ];

  // Sensitive medical & SEN notes (restricted to Admin & School Head)
  const learner_sensitive_notes = [
    { learner_id: 'l-1', school_id: SCHOOL_ID, medical_information: 'Mild seasonal asthma — carries inhaler during sports.', allergies: 'Dust mites', blood_group: 'O+', special_education_notes: 'None', updated_by: DEMO_USERS.admin, updated_at: now },
    { learner_id: 'l-4', school_id: SCHOOL_ID, medical_information: 'Wears prescription glasses.', allergies: 'None known', blood_group: 'A+', special_education_notes: 'Prefer front-row seating for board clarity.', updated_by: DEMO_USERS.admin, updated_at: now },
  ];

  // Guardian Links (including sibling relationships!)
  const learner_guardians = [
    { id: 'lg-1', school_id: SCHOOL_ID, learner_id: 'l-1', guardian_id: 'gd-1', relationship: 'Mother', is_primary: true, is_fee_payer: true, is_emergency_contact: true, created_at: now },
    { id: 'lg-2', school_id: SCHOOL_ID, learner_id: 'l-2', guardian_id: 'gd-1', relationship: 'Mother', is_primary: true, is_fee_payer: true, is_emergency_contact: true, created_at: now },
    { id: 'lg-3', school_id: SCHOOL_ID, learner_id: 'l-3', guardian_id: 'gd-2', relationship: 'Father', is_primary: true, is_fee_payer: true, is_emergency_contact: true, created_at: now },
    { id: 'lg-4', school_id: SCHOOL_ID, learner_id: 'l-17', guardian_id: 'gd-2', relationship: 'Father', is_primary: true, is_fee_payer: true, is_emergency_contact: true, created_at: now },
    { id: 'lg-5', school_id: SCHOOL_ID, learner_id: 'l-4', guardian_id: 'gd-3', relationship: 'Mother', is_primary: true, is_fee_payer: true, is_emergency_contact: true, created_at: now },
    { id: 'lg-6', school_id: SCHOOL_ID, learner_id: 'l-19', guardian_id: 'gd-3', relationship: 'Mother', is_primary: true, is_fee_payer: true, is_emergency_contact: true, created_at: now },
    { id: 'lg-7', school_id: SCHOOL_ID, learner_id: 'l-5', guardian_id: 'gd-4', relationship: 'Mother', is_primary: true, is_fee_payer: true, is_emergency_contact: true, created_at: now },
    { id: 'lg-8', school_id: SCHOOL_ID, learner_id: 'l-20', guardian_id: 'gd-4', relationship: 'Mother', is_primary: true, is_fee_payer: true, is_emergency_contact: true, created_at: now },
    { id: 'lg-9', school_id: SCHOOL_ID, learner_id: 'l-6', guardian_id: 'gd-5', relationship: 'Father', is_primary: true, is_fee_payer: true, is_emergency_contact: true, created_at: now },
    { id: 'lg-10', school_id: SCHOOL_ID, learner_id: 'l-18', guardian_id: 'gd-5', relationship: 'Father', is_primary: true, is_fee_payer: true, is_emergency_contact: true, created_at: now },
    { id: 'lg-11', school_id: SCHOOL_ID, learner_id: 'l-7', guardian_id: 'gd-6', relationship: 'Mother', is_primary: true, is_fee_payer: true, is_emergency_contact: true, created_at: now },
  ];

  // Historical Enrollments
  const enrollments = learners.map((l) => ({
    id: `enr-${l.id}`,
    school_id: SCHOOL_ID,
    learner_id: l.id,
    academic_year_id: YEAR_2026,
    term_id: TERM_3,
    grade_id: l.current_grade_id!,
    class_id: l.current_class_id!,
    enrollment_date: l.admission_date,
    end_date: null,
    status: 'active' as const,
    created_at: now,
  }));

  // Individual Learner Subject Registrations
  const learner_subjects: WallFlexDatabase['learner_subjects'] = [];
  let lsCounter = 1;
  const regSub = (learner_id: string, subject_id: string, status: 'registered' | 'dropped' = 'registered', eff = '2026-01-13') => {
    learner_subjects.push({
      id: `ls-${lsCounter++}`,
      school_id: SCHOOL_ID,
      learner_id,
      subject_id,
      academic_year_id: YEAR_2026,
      term_id: TERM_3,
      status,
      effective_from: eff,
      registered_by: DEMO_USERS.admin,
      created_at: now,
      updated_at: now,
    });
  };

  // John Moyo (l-1) — exact 7 subjects from brief
  ['s-math', 's-eng', 's-shona', 's-sci', 's-geo', 's-hist', 's-cs'].forEach((s) => regSub('l-1', s));
  // Historical dropped subject example
  regSub('l-1', 's-comm', 'dropped', '2026-01-13');

  // Tendai Moyo (Grade 7 - 6 subjects)
  ['s-math', 's-eng', 's-shona', 's-sci', 's-her', 's-agri'].forEach((s) => regSub('l-2', s));
  // Rufaro Ncube (Form 3A - 8 subjects, Commercial + CS)
  ['s-math', 's-eng', 's-shona', 's-sci', 's-geo', 's-acc', 's-comm', 's-cs'].forEach((s) => regSub('l-3', s));
  // Tinotenda Dube (Form 3A - INTENTIONALLY only 5 subjects so exception checker flags him!)
  ['s-math', 's-eng', 's-shona', 's-sci', 's-agri'].forEach((s) => regSub('l-4', s));
  // Anesu Gumbo (Form 3A - 7 subjects)
  ['s-math', 's-eng', 's-shona', 's-sci', 's-hist', 's-geo', 's-comm'].forEach((s) => regSub('l-5', s));
  // Kudzai Mutema (Form 3A - 7 subjects)
  ['s-math', 's-eng', 's-shona', 's-sci', 's-cs', 's-acc', 's-geo'].forEach((s) => regSub('l-6', s));
  // Form 3B
  ['s-math', 's-eng', 's-shona', 's-sci', 's-hist', 's-agri'].forEach((s) => regSub('l-7', s));
  ['s-math', 's-eng', 's-shona', 's-sci', 's-geo', 's-agri', 's-comm'].forEach((s) => regSub('l-8', s));
  // Form 4A
  ['l-9', 'l-10', 'l-11'].forEach((id) => {
    ['s-math', 's-eng', 's-shona', 's-sci', 's-geo', 's-acc', 's-cs'].forEach((s) => regSub(id, s));
  });
  // Form 1A
  ['l-12', 'l-13', 'l-14'].forEach((id) => {
    ['s-math', 's-eng', 's-shona', 's-sci', 's-geo', 's-hist', 's-her', 's-cs'].forEach((s) => regSub(id, s));
  });
  // Form 6 Science (3-4 A-Level subjects)
  ['s-math', 's-phy', 's-chem', 's-cs'].forEach((s) => regSub('l-15', s));
  ['s-math', 's-phy', 's-chem'].forEach((s) => regSub('l-16', s));
  // Grade 7
  ['s-math', 's-eng', 's-shona', 's-sci', 's-her', 's-agri'].forEach((s) => regSub('l-17', s));
  // Grade 3
  ['s-math', 's-eng', 's-shona', 's-her', 's-vpa'].forEach((s) => regSub('l-18', s));
  // ECD A
  ['l-19', 'l-20'].forEach((id) => {
    ['s-eng', 's-math', 's-vpa'].forEach((s) => regSub(id, s));
  });

  // Fee Categories
  const fee_categories = [
    { id: 'fc-tuition', school_id: SCHOOL_ID, name: 'Tuition Fees', code: 'TUITION', is_mandatory: true, is_active: true, created_at: now },
    { id: 'fc-dev', school_id: SCHOOL_ID, name: 'Development Levy', code: 'DEV_LEVY', is_mandatory: true, is_active: true, created_at: now },
    { id: 'fc-exam', school_id: SCHOOL_ID, name: 'Examination Fees (ZIMSEC)', code: 'EXAM', is_mandatory: false, is_active: true, created_at: now },
    { id: 'fc-sports', school_id: SCHOOL_ID, name: 'Sports & Activities', code: 'SPORTS', is_mandatory: true, is_active: true, created_at: now },
    { id: 'fc-ict', school_id: SCHOOL_ID, name: 'Computer & ICT Fee', code: 'ICT', is_mandatory: false, is_active: true, created_at: now },
    { id: 'fc-prac', school_id: SCHOOL_ID, name: 'Practical Subject Fee', code: 'PRACTICAL', is_mandatory: false, is_active: true, created_at: now },
    { id: 'fc-board', school_id: SCHOOL_ID, name: 'Boarding Fees', code: 'BOARDING', is_mandatory: false, is_active: true, created_at: now },
    { id: 'fc-trans', school_id: SCHOOL_ID, name: 'School Transport', code: 'TRANSPORT', is_mandatory: false, is_active: true, created_at: now },
  ];

  // Exchange rates (Audit trail only — never modifies past payments!)
  const exchange_rates = [
    { id: 'er-1', school_id: SCHOOL_ID, base_currency: 'USD' as const, quote_currency: 'ZWG' as const, rate: 26.85, effective_date: '2026-09-08', source: 'RBZ Interbank Rate', created_by: DEMO_USERS.bursar, created_at: now },
    { id: 'er-2', school_id: SCHOOL_ID, base_currency: 'USD' as const, quote_currency: 'ZWG' as const, rate: 27.4, effective_date: '2026-10-12', source: 'RBZ Interbank Rate', created_by: DEMO_USERS.bursar, created_at: now },
  ];

  // Fee Structures (both USD & ZWG separate entries)
  const fee_structures = [
    { id: 'fs-1', school_id: SCHOOL_ID, academic_year_id: YEAR_2026, term_id: TERM_3, grade_id: 'g-f3', fee_category_id: 'fc-tuition', amount: 350, currency: 'USD' as const, due_date: '2026-09-25', is_active: true, created_at: now },
    { id: 'fs-2', school_id: SCHOOL_ID, academic_year_id: YEAR_2026, term_id: TERM_3, grade_id: 'g-f3', fee_category_id: 'fc-dev', amount: 80, currency: 'USD' as const, due_date: '2026-09-25', is_active: true, created_at: now },
    { id: 'fs-3', school_id: SCHOOL_ID, academic_year_id: YEAR_2026, term_id: TERM_3, grade_id: 'g-f3', fee_category_id: 'fc-ict', amount: 40, currency: 'USD' as const, due_date: '2026-09-25', is_active: true, created_at: now },
    { id: 'fs-4', school_id: SCHOOL_ID, academic_year_id: YEAR_2026, term_id: TERM_3, grade_id: 'g-f3', fee_category_id: 'fc-sports', amount: 750, currency: 'ZWG' as const, due_date: '2026-09-25', is_active: true, created_at: now },
    { id: 'fs-5', school_id: SCHOOL_ID, academic_year_id: YEAR_2026, term_id: TERM_3, grade_id: 'g-f4', fee_category_id: 'fc-tuition', amount: 380, currency: 'USD' as const, due_date: '2026-09-25', is_active: true, created_at: now },
    { id: 'fs-6', school_id: SCHOOL_ID, academic_year_id: YEAR_2026, term_id: TERM_3, grade_id: 'g-f4', fee_category_id: 'fc-exam', amount: 120, currency: 'USD' as const, due_date: '2026-09-25', is_active: true, created_at: now },
    { id: 'fs-7', school_id: SCHOOL_ID, academic_year_id: YEAR_2026, term_id: TERM_3, grade_id: 'g-7', fee_category_id: 'fc-tuition', amount: 220, currency: 'USD' as const, due_date: '2026-09-25', is_active: true, created_at: now },
    { id: 'fs-8', school_id: SCHOOL_ID, academic_year_id: YEAR_2026, term_id: TERM_3, grade_id: 'g-f6', fee_category_id: 'fc-tuition', amount: 460, currency: 'USD' as const, due_date: '2026-09-25', is_active: true, created_at: now },
    { id: 'fs-9', school_id: SCHOOL_ID, academic_year_id: YEAR_2026, term_id: TERM_3, grade_id: 'g-ecd-a', fee_category_id: 'fc-tuition', amount: 160, currency: 'USD' as const, due_date: '2026-09-25', is_active: true, created_at: now },
  ];

  // Learner Invoices (strictly single-currency per invoice)
  const makeInvoice = (
    id: string,
    num: string,
    learner_id: string,
    currency: 'USD' | 'ZWG',
    prev: number,
    items: Array<{ cat: string; desc: string; amt: number }>,
    status: 'issued' | 'partial' | 'paid' | 'overdue',
  ) => {
    const total = items.reduce((s, i) => s + i.amt, 0);
    return {
      id,
      school_id: SCHOOL_ID,
      invoice_number: num,
      learner_id,
      academic_year_id: YEAR_2026,
      term_id: TERM_3,
      currency,
      issue_date: '2026-09-08',
      due_date: '2026-09-25',
      previous_balance: prev,
      total_amount: total,
      status,
      items: items.map((it, idx) => ({
        id: `${id}-it-${idx}`,
        invoice_id: id,
        fee_category_id: it.cat,
        description: it.desc,
        quantity: 1,
        unit_amount: it.amt,
        amount: it.amt,
      })),
      created_by: DEMO_USERS.bursar,
      created_at: '2026-09-08T08:00:00.000Z',
    };
  };

  const learner_invoices = [
    // John Moyo: USD $470 charged + $0 prev, paid $300 -> $170 outstanding; ZWG 750 charged, paid 750 -> ZWG 0
    makeInvoice('inv-1', 'INV-2026-0001', 'l-1', 'USD', 0, [
      { cat: 'fc-tuition', desc: 'Form 3 Term 3 Tuition', amt: 350 },
      { cat: 'fc-dev', desc: 'Development Levy', amt: 80 },
      { cat: 'fc-ict', desc: 'Computer & ICT Fee', amt: 40 },
    ], 'partial'),
    makeInvoice('inv-1z', 'INV-2026-0002', 'l-1', 'ZWG', 0, [
      { cat: 'fc-sports', desc: 'Sports & Activities Levy', amt: 750 },
    ], 'paid'),
    // Tendai Moyo: USD $270 charged, paid $270 -> $0 zero balance
    makeInvoice('inv-2', 'INV-2026-0003', 'l-2', 'USD', 0, [
      { cat: 'fc-tuition', desc: 'Grade 7 Term 3 Tuition', amt: 220 },
      { cat: 'fc-dev', desc: 'Development Levy', amt: 50 },
    ], 'paid'),
    // Rufaro Ncube: USD $470 charged, paid $470 -> $0
    makeInvoice('inv-3', 'INV-2026-0004', 'l-3', 'USD', 0, [
      { cat: 'fc-tuition', desc: 'Form 3 Term 3 Tuition', amt: 350 },
      { cat: 'fc-dev', desc: 'Development Levy', amt: 80 },
      { cat: 'fc-ict', desc: 'Computer & ICT Fee', amt: 40 },
    ], 'paid'),
    // Tinotenda Dube: $120 prev + $430 charged = $550, paid $150 -> $400 overdue!
    makeInvoice('inv-4', 'INV-2026-0005', 'l-4', 'USD', 120, [
      { cat: 'fc-tuition', desc: 'Form 3 Term 3 Tuition', amt: 350 },
      { cat: 'fc-dev', desc: 'Development Levy', amt: 80 },
    ], 'overdue'),
    makeInvoice('inv-4z', 'INV-2026-0006', 'l-4', 'ZWG', 250, [
      { cat: 'fc-sports', desc: 'Sports & Activities Levy', amt: 750 },
    ], 'overdue'),
    // Anesu Gumbo: $430 charged, $50 credit note, paid $200 -> $180
    makeInvoice('inv-5', 'INV-2026-0007', 'l-5', 'USD', 0, [
      { cat: 'fc-tuition', desc: 'Form 3 Term 3 Tuition', amt: 350 },
      { cat: 'fc-dev', desc: 'Development Levy', amt: 80 },
    ], 'partial'),
    // Kudzai Mutema: $470 charged, paid $470 -> $0
    makeInvoice('inv-6', 'INV-2026-0008', 'l-6', 'USD', 0, [
      { cat: 'fc-tuition', desc: 'Form 3 Term 3 Tuition', amt: 350 },
      { cat: 'fc-dev', desc: 'Development Levy', amt: 80 },
      { cat: 'fc-ict', desc: 'Computer & ICT Fee', amt: 40 },
    ], 'paid'),
    // Form 3B
    makeInvoice('inv-7', 'INV-2026-0009', 'l-7', 'USD', 50, [
      { cat: 'fc-tuition', desc: 'Form 3 Term 3 Tuition', amt: 350 },
      { cat: 'fc-dev', desc: 'Development Levy', amt: 80 },
    ], 'partial'),
    makeInvoice('inv-8', 'INV-2026-0010', 'l-8', 'USD', 0, [
      { cat: 'fc-tuition', desc: 'Form 3 Term 3 Tuition', amt: 350 },
      { cat: 'fc-dev', desc: 'Development Levy', amt: 80 },
    ], 'issued'),
    // Form 4A (includes ZIMSEC Exam fees)
    makeInvoice('inv-9', 'INV-2026-0011', 'l-9', 'USD', 0, [
      { cat: 'fc-tuition', desc: 'Form 4 Term 3 Tuition', amt: 380 },
      { cat: 'fc-exam', desc: 'ZIMSEC O-Level Exam Fees', amt: 120 },
      { cat: 'fc-dev', desc: 'Development Levy', amt: 80 },
    ], 'partial'),
    makeInvoice('inv-10', 'INV-2026-0012', 'l-10', 'USD', 0, [
      { cat: 'fc-tuition', desc: 'Form 4 Term 3 Tuition', amt: 380 },
      { cat: 'fc-exam', desc: 'ZIMSEC O-Level Exam Fees', amt: 120 },
    ], 'paid'),
    makeInvoice('inv-11', 'INV-2026-0013', 'l-11', 'USD', 0, [
      { cat: 'fc-tuition', desc: 'Form 4 Term 3 Tuition', amt: 380 },
      { cat: 'fc-exam', desc: 'ZIMSEC O-Level Exam Fees', amt: 120 },
    ], 'partial'),
    // Form 1A
    makeInvoice('inv-12', 'INV-2026-0014', 'l-12', 'USD', 0, [
      { cat: 'fc-tuition', desc: 'Form 1 Term 3 Tuition', amt: 320 },
      { cat: 'fc-dev', desc: 'Development Levy', amt: 70 },
    ], 'paid'),
    makeInvoice('inv-13', 'INV-2026-0015', 'l-13', 'USD', 0, [
      { cat: 'fc-tuition', desc: 'Form 1 Term 3 Tuition', amt: 320 },
      { cat: 'fc-dev', desc: 'Development Levy', amt: 70 },
    ], 'partial'),
    // Form 6 Science
    makeInvoice('inv-15', 'INV-2026-0016', 'l-15', 'USD', 0, [
      { cat: 'fc-tuition', desc: 'Form 6 Term 3 Tuition', amt: 460 },
      { cat: 'fc-prac', desc: 'Science Lab Practical Fee', amt: 60 },
    ], 'paid'),
    makeInvoice('inv-16', 'INV-2026-0017', 'l-16', 'USD', 0, [
      { cat: 'fc-tuition', desc: 'Form 6 Term 3 Tuition', amt: 460 },
      { cat: 'fc-prac', desc: 'Science Lab Practical Fee', amt: 60 },
    ], 'partial'),
    // Grade 7, Grade 3, ECD A
    makeInvoice('inv-17', 'INV-2026-0018', 'l-17', 'USD', 0, [
      { cat: 'fc-tuition', desc: 'Grade 7 Term 3 Tuition', amt: 220 },
      { cat: 'fc-dev', desc: 'Development Levy', amt: 50 },
    ], 'paid'),
    makeInvoice('inv-18', 'INV-2026-0019', 'l-18', 'ZWG', 0, [
      { cat: 'fc-tuition', desc: 'Grade 3 Term 3 Tuition (ZWG)', amt: 4800 },
      { cat: 'fc-sports', desc: 'Sports Levy', amt: 600 },
    ], 'partial'),
    makeInvoice('inv-19', 'INV-2026-0020', 'l-19', 'USD', 0, [
      { cat: 'fc-tuition', desc: 'ECD A Term 3 Tuition', amt: 160 },
    ], 'paid'),
  ];

  // Approved Credit Notes
  const credit_notes = [
    {
      id: 'cn-1',
      school_id: SCHOOL_ID,
      credit_note_number: 'CN-2026-0001',
      learner_id: 'l-5',
      invoice_id: 'inv-5',
      academic_year_id: YEAR_2026,
      term_id: TERM_3,
      currency: 'USD' as const,
      amount: 50,
      reason: 'Academic merit scholarship adjustment (approved by School Head)',
      approved_by: DEMO_USERS.head,
      approved_by_name: 'Dr. M. Chiremba',
      approved_at: '2026-09-12T10:00:00.000Z',
      created_at: '2026-09-12T10:00:00.000Z',
    },
  ];

  // Payments & Matching Receipts
  const paymentSeeds: Array<{
    id: string;
    rcp: string;
    learner_id: string;
    inv_id: string;
    date: string;
    amount: number;
    currency: 'USD' | 'ZWG';
    method: 'cash' | 'ecocash' | 'bank_transfer' | 'innbucks';
    ref: string;
    payer: string;
    balAfter: number;
  }> = [
    { id: 'pay-1', rcp: 'RCP-2026-00001', learner_id: 'l-1', inv_id: 'inv-1', date: '2026-09-14', amount: 300, currency: 'USD', method: 'ecocash', ref: 'EC260914.0842.A1192', payer: 'Grace Moyo', balAfter: 170 },
    { id: 'pay-2', rcp: 'RCP-2026-00002', learner_id: 'l-1', inv_id: 'inv-1z', date: '2026-09-14', amount: 750, currency: 'ZWG', method: 'ecocash', ref: 'EC260914.0845.Z3041', payer: 'Grace Moyo', balAfter: 0 },
    { id: 'pay-3', rcp: 'RCP-2026-00003', learner_id: 'l-2', inv_id: 'inv-2', date: '2026-09-16', amount: 270, currency: 'USD', method: 'bank_transfer', ref: 'CBZ-TRF-998120', payer: 'Grace Moyo', balAfter: 0 },
    { id: 'pay-4', rcp: 'RCP-2026-00004', learner_id: 'l-3', inv_id: 'inv-3', date: '2026-09-18', amount: 470, currency: 'USD', method: 'bank_transfer', ref: 'STN-8830129', payer: 'Tawanda Ncube', balAfter: 0 },
    { id: 'pay-5', rcp: 'RCP-2026-00005', learner_id: 'l-4', inv_id: 'inv-4', date: '2026-09-22', amount: 150, currency: 'USD', method: 'cash', ref: 'CASH-TILL-104', payer: 'Kudzanai Dube', balAfter: 400 },
    { id: 'pay-6', rcp: 'RCP-2026-00006', learner_id: 'l-5', inv_id: 'inv-5', date: '2026-09-25', amount: 200, currency: 'USD', method: 'innbucks', ref: 'INB-5592014', payer: 'Memory Gumbo', balAfter: 180 },
    { id: 'pay-7', rcp: 'RCP-2026-00007', learner_id: 'l-6', inv_id: 'inv-6', date: '2026-09-28', amount: 470, currency: 'USD', method: 'bank_transfer', ref: 'FBC-7731298', payer: 'Simbarashe Mutema', balAfter: 0 },
    { id: 'pay-8', rcp: 'RCP-2026-00008', learner_id: 'l-7', inv_id: 'inv-7', date: '2026-10-02', amount: 240, currency: 'USD', method: 'ecocash', ref: 'EC261002.1103.P4410', payer: 'Patience Zimuto', balAfter: 240 },
    { id: 'pay-9', rcp: 'RCP-2026-00009', learner_id: 'l-9', inv_id: 'inv-9', date: '2026-10-05', amount: 300, currency: 'USD', method: 'cash', ref: 'CASH-TILL-119', payer: 'M. Mahlangu', balAfter: 280 },
    { id: 'pay-10', rcp: 'RCP-2026-00010', learner_id: 'l-10', inv_id: 'inv-10', date: '2026-10-07', amount: 500, currency: 'USD', method: 'bank_transfer', ref: 'CABS-400192', payer: 'S. Nyoni', balAfter: 0 },
    { id: 'pay-11', rcp: 'RCP-2026-00011', learner_id: 'l-11', inv_id: 'inv-11', date: '2026-10-09', amount: 250, currency: 'USD', method: 'ecocash', ref: 'EC261009.0920.M8812', payer: 'R. Mhlanga', balAfter: 250 },
    { id: 'pay-12', rcp: 'RCP-2026-00012', learner_id: 'l-12', inv_id: 'inv-12', date: '2026-10-10', amount: 390, currency: 'USD', method: 'bank_transfer', ref: 'CBZ-TRF-998840', payer: 'L. Banda', balAfter: 0 },
    { id: 'pay-13', rcp: 'RCP-2026-00013', learner_id: 'l-13', inv_id: 'inv-13', date: '2026-10-11', amount: 200, currency: 'USD', method: 'cash', ref: 'CASH-TILL-126', payer: 'J. Maposa', balAfter: 190 },
    { id: 'pay-14', rcp: 'RCP-2026-00014', learner_id: 'l-15', inv_id: 'inv-15', date: '2026-10-12', amount: 520, currency: 'USD', method: 'bank_transfer', ref: 'ECOB-221930', payer: 'N. Mpofu', balAfter: 0 },
    { id: 'pay-15', rcp: 'RCP-2026-00015', learner_id: 'l-16', inv_id: 'inv-16', date: '2026-10-13', amount: 300, currency: 'USD', method: 'ecocash', ref: 'EC261013.1401.S1294', payer: 'T. Sithole', balAfter: 220 },
    { id: 'pay-16', rcp: 'RCP-2026-00016', learner_id: 'l-17', inv_id: 'inv-17', date: '2026-10-13', amount: 270, currency: 'USD', method: 'bank_transfer', ref: 'STN-8839001', payer: 'Tawanda Ncube', balAfter: 0 },
    { id: 'pay-17', rcp: 'RCP-2026-00017', learner_id: 'l-18', inv_id: 'inv-18', date: '2026-10-14', amount: 3200, currency: 'ZWG', method: 'ecocash', ref: 'EC261014.1015.Z9902', payer: 'Simbarashe Mutema', balAfter: 2200 },
    { id: 'pay-18', rcp: 'RCP-2026-00018', learner_id: 'l-19', inv_id: 'inv-19', date: '2026-10-14', amount: 160, currency: 'USD', method: 'cash', ref: 'CASH-TILL-132', payer: 'Kudzanai Dube', balAfter: 0 },
  ];

  const payments: WallFlexDatabase['payments'] = paymentSeeds.map((p) => ({
    id: p.id,
    school_id: SCHOOL_ID,
    learner_id: p.learner_id,
    academic_year_id: YEAR_2026,
    term_id: TERM_3,
    payment_date: p.date,
    amount: p.amount,
    currency: p.currency,
    original_amount: p.amount,
    original_currency: p.currency,
    payment_method: p.method,
    transaction_reference: p.ref,
    payer_name: p.payer,
    recorded_by: DEMO_USERS.bursar,
    recorded_by_name: 'S. Mupfumira (Bursar)',
    is_reversed: false,
    allocations: [{ id: `pa-${p.id}`, payment_id: p.id, invoice_id: p.inv_id, amount: p.amount, currency: p.currency }],
    created_at: `${p.date}T10:15:00.000Z`,
  }));

  const receipts: WallFlexDatabase['receipts'] = paymentSeeds.map((p) => {
    const learner = learners.find((l) => l.id === p.learner_id)!;
    const cls = classes.find((c) => c.id === learner.current_class_id)!;
    const grade = grades.find((g) => g.id === learner.current_grade_id)!;
    return {
      id: `rcp-${p.id}`,
      school_id: SCHOOL_ID,
      receipt_number: p.rcp,
      payment_id: p.id,
      learner_id: p.learner_id,
      issued_at: `${p.date}T10:15:00.000Z`,
      balance_after_payment: p.balAfter,
      currency: p.currency,
      issued_by: DEMO_USERS.bursar,
      snapshot: {
        learner_name: `${learner.first_name} ${learner.surname}`,
        admission_number: learner.admission_number,
        class_name: cls.name,
        grade_name: grade.name,
        amount: p.amount,
        currency: p.currency,
        original_amount: p.amount,
        original_currency: p.currency,
        payment_method: p.method,
        payment_date: p.date,
        transaction_reference: p.ref,
        payer_name: p.payer,
        term_name: 'Term 3',
        academic_year_name: '2026 Academic Year',
        authorized_staff: 'S. Mupfumira (Bursar)',
        balance_after_payment: p.balAfter,
      },
      created_at: `${p.date}T10:15:00.000Z`,
    };
  });

  // Attendance records across 5 recent school days for Form 3A
  const attDates = ['2026-10-09', '2026-10-12', '2026-10-13', '2026-10-14', '2026-10-15'];
  const f3aLearners = ['l-1', 'l-3', 'l-4', 'l-5', 'l-6'];
  const attendance: WallFlexDatabase['attendance'] = [];
  let attIdx = 1;
  attDates.forEach((date, dIdx) => {
    f3aLearners.forEach((lid) => {
      let status: 'present' | 'absent' | 'late' | 'excused' = 'present';
      let reason: string | undefined;
      if (lid === 'l-4' && dIdx >= 2) {
        status = 'absent';
        reason = 'Unexplained absence — guardian contacted';
      } else if (lid === 'l-5' && dIdx === 1) {
        status = 'late';
        reason = 'Delayed commuter transport';
      } else if (lid === 'l-1' && dIdx === 0) {
        status = 'excused';
        reason = 'Inter-school athletics event';
      }
      attendance.push({
        id: `att-${attIdx++}`,
        school_id: SCHOOL_ID,
        learner_id: lid,
        class_id: 'c-f3a',
        academic_year_id: YEAR_2026,
        term_id: TERM_3,
        attendance_date: date,
        status,
        reason,
        recorded_by: DEMO_USERS.teacher,
        created_at: `${date}T08:15:00.000Z`,
      });
    });
  });

  // Configurable ZIMSEC Grading Scale
  const grading_scales = [
    { id: 'gr-1', school_id: SCHOOL_ID, name: 'ZIMSEC O-Level', stage: 'lower_secondary' as const, symbol: 'A', min_mark: 75, max_mark: 100, points: 1, descriptor: 'Distinction', is_pass: true },
    { id: 'gr-2', school_id: SCHOOL_ID, name: 'ZIMSEC O-Level', stage: 'lower_secondary' as const, symbol: 'B', min_mark: 65, max_mark: 74.99, points: 2, descriptor: 'Merit', is_pass: true },
    { id: 'gr-3', school_id: SCHOOL_ID, name: 'ZIMSEC O-Level', stage: 'lower_secondary' as const, symbol: 'C', min_mark: 50, max_mark: 64.99, points: 3, descriptor: 'Credit / Pass', is_pass: true },
    { id: 'gr-4', school_id: SCHOOL_ID, name: 'ZIMSEC O-Level', stage: 'lower_secondary' as const, symbol: 'D', min_mark: 40, max_mark: 49.99, points: 4, descriptor: 'Fair', is_pass: false },
    { id: 'gr-5', school_id: SCHOOL_ID, name: 'ZIMSEC O-Level', stage: 'lower_secondary' as const, symbol: 'E', min_mark: 30, max_mark: 39.99, points: 5, descriptor: 'Weak', is_pass: false },
    { id: 'gr-6', school_id: SCHOOL_ID, name: 'ZIMSEC O-Level', stage: 'lower_secondary' as const, symbol: 'U', min_mark: 0, max_mark: 29.99, points: 6, descriptor: 'Ungraded', is_pass: false },
  ];

  const assessment_categories = [
    { id: 'ac-cw', school_id: SCHOOL_ID, name: 'Coursework / CALA', weight_percent: 30, description: 'Continuous assessment and class tests', is_active: true },
    { id: 'ac-ex', school_id: SCHOOL_ID, name: 'End of Term Examination', weight_percent: 70, description: 'Formal written examination', is_active: true },
  ];

  // Assessments for Form 3A
  const assessments = [
    { id: 'as-math', school_id: SCHOOL_ID, academic_year_id: YEAR_2026, term_id: TERM_3, class_id: 'c-f3a', subject_id: 's-math', category_id: 'ac-ex', title: 'Term 3 Mathematics Exam', max_score: 100, weight_percent: 70, assessment_date: '2026-10-08', created_by: DEMO_USERS.teacher, created_at: now },
    { id: 'as-eng', school_id: SCHOOL_ID, academic_year_id: YEAR_2026, term_id: TERM_3, class_id: 'c-f3a', subject_id: 's-eng', category_id: 'ac-ex', title: 'Term 3 English Language Exam', max_score: 100, weight_percent: 70, assessment_date: '2026-10-09', created_by: DEMO_USERS.teacher, created_at: now },
    { id: 'as-sci', school_id: SCHOOL_ID, academic_year_id: YEAR_2026, term_id: TERM_3, class_id: 'c-f3a', subject_id: 's-sci', category_id: 'ac-ex', title: 'Term 3 Combined Science Exam', max_score: 100, weight_percent: 70, assessment_date: '2026-10-10', created_by: DEMO_USERS.teacher, created_at: now },
    { id: 'as-cs', school_id: SCHOOL_ID, academic_year_id: YEAR_2026, term_id: TERM_3, class_id: 'c-f3a', subject_id: 's-cs', category_id: 'ac-ex', title: 'Term 3 Computer Science Exam', max_score: 100, weight_percent: 70, assessment_date: '2026-10-11', created_by: DEMO_USERS.teacher, created_at: now },
    { id: 'as-shona', school_id: SCHOOL_ID, academic_year_id: YEAR_2026, term_id: TERM_3, class_id: 'c-f3a', subject_id: 's-shona', category_id: 'ac-ex', title: 'Term 3 Shona Exam', max_score: 100, weight_percent: 70, assessment_date: '2026-10-12', created_by: DEMO_USERS.teacher, created_at: now },
  ];

  const markRow = (
    id: string,
    asId: string,
    lid: string,
    subId: string,
    score: number,
    symbol: string,
    comment: string,
    status: 'draft' | 'published' = 'published',
  ) => ({
    id,
    school_id: SCHOOL_ID,
    assessment_id: asId,
    learner_id: lid,
    academic_year_id: YEAR_2026,
    term_id: TERM_3,
    subject_id: subId,
    score,
    percentage: score,
    grade_symbol: symbol,
    teacher_comment: comment,
    status,
    recorded_by: DEMO_USERS.teacher,
    published_by: status === 'published' ? DEMO_USERS.admin : null,
    published_at: status === 'published' ? '2026-10-14T16:00:00.000Z' : null,
    updated_at: now,
  });

  const examination_results = [
    markRow('res-1', 'as-math', 'l-1', 's-math', 82, 'A', 'Excellent analytical skills and accuracy.'),
    markRow('res-2', 'as-eng', 'l-1', 's-eng', 74, 'B', 'Strong essay structure and comprehension.'),
    markRow('res-3', 'as-sci', 'l-1', 's-sci', 79, 'A', 'Consistent excellence in theory and practicals.'),
    markRow('res-4', 'as-cs', 'l-1', 's-cs', 88, 'A', 'Top performer in programming and logic.'),
    markRow('res-5', 'as-shona', 'l-1', 's-shona', 68, 'B', 'Good grasp of grammar and compositions.'),
    markRow('res-6', 'as-math', 'l-3', 's-math', 76, 'A', 'Very good work.'),
    markRow('res-7', 'as-eng', 'l-3', 's-eng', 81, 'A', 'Outstanding vocabulary.'),
    markRow('res-8', 'as-sci', 'l-3', 's-sci', 69, 'B', 'Solid effort.'),
    markRow('res-9', 'as-math', 'l-4', 's-math', 48, 'D', 'Needs extra revision on algebra.'),
    markRow('res-10', 'as-eng', 'l-4', 's-eng', 56, 'C', 'Steady improvement.'),
    markRow('res-11', 'as-math', 'l-5', 's-math', 71, 'B', 'Consistent performance.'),
    markRow('res-12', 'as-math', 'l-6', 's-math', 62, 'C', 'Good effort; review trigonometry.', 'draft'),
  ];

  // Announcements
  const announcements = [
    {
      id: 'ann-1',
      school_id: SCHOOL_ID,
      title: 'Term 3 Fee Balance Reminder & ZIMSEC Registration',
      body: 'Parents and guardians are kindly reminded to settle remaining Term 3 balances before 30 October 2026. Both USD and ZWG payments are accepted at the bursar office, via EcoCash, InnBucks, or bank transfer.',
      audience: ['school_admin', 'school_head', 'bursar', 'teacher', 'parent'] as const,
      is_pinned: true,
      published_by: DEMO_USERS.head,
      published_by_name: 'Dr. M. Chiremba',
      published_at: '2026-10-12T09:00:00.000Z',
    },
    {
      id: 'ann-2',
      school_id: SCHOOL_ID,
      title: 'Consultation Day — 6 November 2026',
      body: 'Term 3 Parent-Teacher Consultation Day will run from 08:00 to 13:30 across all blocks. Guardians will receive printed termly report cards and subject registration reviews.',
      audience: ['school_admin', 'school_head', 'teacher', 'parent'] as const,
      is_pinned: false,
      published_by: DEMO_USERS.admin,
      published_by_name: 'T. Moyo (Admin)',
      published_at: '2026-10-10T11:30:00.000Z',
    },
  ];

  // Audit Logs
  const audit_logs = [
    { id: 'aud-1', school_id: SCHOOL_ID, actor_id: DEMO_USERS.bursar, actor_name: 'S. Mupfumira', action: 'payment.recorded', entity_type: 'payment', entity_id: 'pay-18', summary: 'Recorded USD 160.00 cash payment for Nokutenda Dube (WF-2026-004) — Receipt RCP-2026-00018', created_at: '2026-10-14T14:20:00.000Z' },
    { id: 'aud-2', school_id: SCHOOL_ID, actor_id: DEMO_USERS.bursar, actor_name: 'S. Mupfumira', action: 'payment.recorded', entity_type: 'payment', entity_id: 'pay-17', summary: 'Recorded ZWG 3,200.00 EcoCash payment for Makanaka Mutema (WF-2024-022) — Receipt RCP-2026-00017', created_at: '2026-10-14T10:15:00.000Z' },
    { id: 'aud-3', school_id: SCHOOL_ID, actor_id: DEMO_USERS.admin, actor_name: 'T. Moyo', action: 'results.published', entity_type: 'assessment', entity_id: 'as-math', summary: 'Published Term 3 Mathematics Exam results for Form 3A', created_at: '2026-10-14T16:00:00.000Z' },
    { id: 'aud-4', school_id: SCHOOL_ID, actor_id: DEMO_USERS.head, actor_name: 'Dr. M. Chiremba', action: 'credit_note.approved', entity_type: 'credit_note', entity_id: 'cn-1', summary: 'Approved USD 50.00 merit scholarship credit note for Anesu Gumbo (WF-2024-004)', created_at: '2026-09-12T10:00:00.000Z' },
    { id: 'aud-5', school_id: SCHOOL_ID, actor_id: DEMO_USERS.admin, actor_name: 'T. Moyo', action: 'learner.registered', entity_type: 'learner', entity_id: 'l-20', summary: 'Registered new learner Denzel Gumbo (WF-2026-005) into ECD A Sunflower', created_at: '2026-01-13T09:10:00.000Z' },
  ];

  return {
    schools: [
      {
        id: SCHOOL_ID,
        name: 'WallFlex Demonstration Academy',
        short_name: 'WallFlex Demo',
        motto: 'Excellence, Integrity & Growth',
        registration_number: 'ZW-DEMO-2026-001',
        school_type: 'combined',
        curriculum: 'ZIMSEC',
        address: '42 Samora Machel Avenue, Belvedere',
        city: 'Harare',
        province: 'Harare Metropolitan',
        phone: '+263 242 700 412',
        email: 'admin@wallflex-demo.ac.zw',
        website: 'https://wallflex-demo.ac.zw',
        default_currency: 'USD',
        enabled_currencies: ['USD', 'ZWG'],
        admission_prefix: 'WF',
        receipt_prefix: 'RCP',
        is_demo_data: true,
        created_at: now,
        updated_at: now,
      },
    ],
    profiles: [
      { id: DEMO_USERS.admin, school_id: SCHOOL_ID, full_name: 'T. Moyo', email: 'admin@wallflex-demo.ac.zw', phone: '+263 77 100 0001', is_active: true, roles: ['school_admin'], teacher_id: null, guardian_id: null, created_at: now, updated_at: now },
      { id: DEMO_USERS.head, school_id: SCHOOL_ID, full_name: 'Dr. M. Chiremba', email: 'head@wallflex-demo.ac.zw', phone: '+263 77 100 0002', is_active: true, roles: ['school_head'], teacher_id: null, guardian_id: null, created_at: now, updated_at: now },
      { id: DEMO_USERS.bursar, school_id: SCHOOL_ID, full_name: 'S. Mupfumira', email: 'bursar@wallflex-demo.ac.zw', phone: '+263 77 100 0003', is_active: true, roles: ['bursar'], teacher_id: null, guardian_id: null, created_at: now, updated_at: now },
      { id: DEMO_USERS.teacher, school_id: SCHOOL_ID, full_name: 'Tatenda Chikwanda', email: 'teacher@wallflex-demo.ac.zw', phone: '+263 77 245 8810', is_active: true, roles: ['teacher'], teacher_id: 't-1', guardian_id: null, created_at: now, updated_at: now },
      { id: DEMO_USERS.parent, school_id: SCHOOL_ID, full_name: 'Grace Moyo', email: 'parent@wallflex-demo.ac.zw', phone: '+263 77 412 8890', is_active: true, roles: ['parent'], teacher_id: null, guardian_id: 'gd-1', created_at: now, updated_at: now },
    ],
    academic_years: [
      { id: YEAR_2025, school_id: SCHOOL_ID, name: '2025 Academic Year', start_date: '2025-01-14', end_date: '2025-12-05', is_current: false, created_at: now },
      { id: YEAR_2026, school_id: SCHOOL_ID, name: '2026 Academic Year', start_date: '2026-01-13', end_date: '2026-12-04', is_current: true, created_at: now },
    ],
    terms: [
      { id: TERM_1, school_id: SCHOOL_ID, academic_year_id: YEAR_2026, name: 'Term 1', term_number: 1, start_date: '2026-01-13', end_date: '2026-04-02', is_current: false, created_at: now },
      { id: TERM_2, school_id: SCHOOL_ID, academic_year_id: YEAR_2026, name: 'Term 2', term_number: 2, start_date: '2026-05-05', end_date: '2026-08-06', is_current: false, created_at: now },
      { id: TERM_3, school_id: SCHOOL_ID, academic_year_id: YEAR_2026, name: 'Term 3', term_number: 3, start_date: '2026-09-08', end_date: '2026-12-04', is_current: true, created_at: now },
    ],
    grades,
    teachers,
    classes,
    learners,
    learner_sensitive_notes,
    guardians,
    learner_guardians,
    enrollments,
    subjects,
    grade_subjects,
    learner_subjects,
    teacher_subjects,
    attendance,
    fee_categories,
    exchange_rates,
    fee_structures,
    learner_invoices,
    payments,
    credit_notes,
    receipts,
    grading_scales,
    assessment_categories,
    assessments,
    examination_results,
    announcements: announcements.map((a) => ({ ...a, audience: [...a.audience] })),
    audit_logs,
    meta: {
      version: 1,
      seeded_demo: true,
      last_updated: now,
    },
  };
}
