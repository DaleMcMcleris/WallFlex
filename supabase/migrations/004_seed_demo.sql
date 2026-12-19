-- ============================================================================
-- WallFlex School Management System
-- Migration 004: Clearly Labelled Removable Demo Seed Data
-- Fictional Zimbabwean Combined School: "WallFlex Demonstration Academy"
-- To remove demo data: DELETE FROM public.schools WHERE is_demo_data = TRUE;
-- ============================================================================

INSERT INTO public.schools (
  id, name, short_name, motto, registration_number, school_type, curriculum,
  address, city, province, phone, email, default_currency, enabled_currencies,
  admission_prefix, receipt_prefix, is_demo_data
) VALUES (
  '11111111-1111-1111-1111-111111111111',
  'WallFlex Demonstration Academy',
  'WallFlex Demo',
  'Excellence, Integrity & Growth',
  'ZW-DEMO-2026-001',
  'combined',
  'ZIMSEC',
  '42 Samora Machel Avenue, Belvedere',
  'Harare',
  'Harare Metropolitan',
  '+263 242 700 412',
  'admin@wallflex-demo.ac.zw',
  'USD',
  ARRAY['USD', 'ZWG']::public.currency_code[],
  'WF',
  'RCP',
  TRUE
) ON CONFLICT (id) DO NOTHING;

-- Academic Year & Terms
INSERT INTO public.academic_years (id, school_id, name, start_date, end_date, is_current)
VALUES
  ('22222222-2222-2222-2222-222222222026', '11111111-1111-1111-1111-111111111111', '2026 Academic Year', '2026-01-13', '2026-12-04', TRUE)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.terms (id, school_id, academic_year_id, name, term_number, start_date, end_date, is_current)
VALUES
  ('33333333-3333-3333-3333-333333330001', '11111111-1111-1111-1111-111111111111', '22222222-2222-2222-2222-222222222026', 'Term 1', 1, '2026-01-13', '2026-04-02', FALSE),
  ('33333333-3333-3333-3333-333333330002', '11111111-1111-1111-1111-111111111111', '22222222-2222-2222-2222-222222222026', 'Term 2', 2, '2026-05-05', '2026-08-06', FALSE),
  ('33333333-3333-3333-3333-333333330003', '11111111-1111-1111-1111-111111111111', '22222222-2222-2222-2222-222222222026', 'Term 3', 3, '2026-09-08', '2026-12-04', TRUE)
ON CONFLICT (id) DO NOTHING;

-- Zimbabwean Fee Categories
INSERT INTO public.fee_categories (school_id, name, code, is_mandatory) VALUES
  ('11111111-1111-1111-1111-111111111111', 'Tuition Fees', 'TUITION', TRUE),
  ('11111111-1111-1111-1111-111111111111', 'Development Levy', 'DEV_LEVY', TRUE),
  ('11111111-1111-1111-1111-111111111111', 'Examination Fees (ZIMSEC)', 'EXAM', FALSE),
  ('11111111-1111-1111-1111-111111111111', 'Sports & Activities Levy', 'SPORTS', TRUE),
  ('11111111-1111-1111-1111-111111111111', 'Computer & ICT Fee', 'ICT', FALSE),
  ('11111111-1111-1111-1111-111111111111', 'Practical Subject Fee', 'PRACTICAL', FALSE),
  ('11111111-1111-1111-1111-111111111111', 'Boarding Fees', 'BOARDING', FALSE),
  ('11111111-1111-1111-1111-111111111111', 'School Transport Fee', 'TRANSPORT', FALSE)
ON CONFLICT (school_id, code) DO NOTHING;

-- ZIMSEC O-Level Configurable Grading Scale
INSERT INTO public.grading_scales (school_id, name, stage, symbol, min_mark, max_mark, points, descriptor, is_pass) VALUES
  ('11111111-1111-1111-1111-111111111111', 'ZIMSEC O-Level', 'lower_secondary', 'A', 75, 100, 1, 'Distinction', TRUE),
  ('11111111-1111-1111-1111-111111111111', 'ZIMSEC O-Level', 'lower_secondary', 'B', 65, 74.99, 2, 'Merit', TRUE),
  ('11111111-1111-1111-1111-111111111111', 'ZIMSEC O-Level', 'lower_secondary', 'C', 50, 64.99, 3, 'Credit / Pass', TRUE),
  ('11111111-1111-1111-1111-111111111111', 'ZIMSEC O-Level', 'lower_secondary', 'D', 40, 49.99, 4, 'Fair', FALSE),
  ('11111111-1111-1111-1111-111111111111', 'ZIMSEC O-Level', 'lower_secondary', 'E', 30, 39.99, 5, 'Weak', FALSE),
  ('11111111-1111-1111-1111-111111111111', 'ZIMSEC O-Level', 'lower_secondary', 'U', 0, 29.99, 6, 'Ungraded', FALSE);
