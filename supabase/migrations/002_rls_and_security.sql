-- ============================================================================
-- WallFlex School Management System
-- Migration 002: Row Level Security (RLS) & Authorization Helpers
-- Permissions enforced strictly at the PostgreSQL layer
-- ============================================================================

-- ---------- HELPER FUNCTIONS (SECURITY DEFINER) ----------
CREATE OR REPLACE FUNCTION public.current_school_id()
RETURNS UUID
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT school_id FROM public.profiles WHERE id = auth.uid() AND is_active = TRUE LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION public.has_role(p_role public.app_role)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles ur
    JOIN public.profiles p ON p.id = ur.user_id
    WHERE ur.user_id = auth.uid()
      AND ur.role = p_role
      AND p.is_active = TRUE
  );
$$;

CREATE OR REPLACE FUNCTION public.has_any_role(p_roles public.app_role[])
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles ur
    JOIN public.profiles p ON p.id = ur.user_id
    WHERE ur.user_id = auth.uid()
      AND ur.role = ANY(p_roles)
      AND p.is_active = TRUE
  );
$$;

CREATE OR REPLACE FUNCTION public.is_linked_guardian(p_learner_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.learner_guardians lg
    JOIN public.guardians g ON g.id = lg.guardian_id
    WHERE lg.learner_id = p_learner_id
      AND g.profile_id = auth.uid()
  );
$$;

CREATE OR REPLACE FUNCTION public.is_teacher_for_class(p_class_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.teachers t
    WHERE t.profile_id = auth.uid()
      AND (
        EXISTS (SELECT 1 FROM public.classes c WHERE c.id = p_class_id AND c.class_teacher_id = t.id)
        OR EXISTS (SELECT 1 FROM public.teacher_subjects ts WHERE ts.class_id = p_class_id AND ts.teacher_id = t.id)
      )
  );
$$;

CREATE OR REPLACE FUNCTION public.is_teacher_for_learner(p_learner_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.learners l
    WHERE l.id = p_learner_id
      AND public.is_teacher_for_class(l.current_class_id)
  );
$$;

-- ---------- ENABLE RLS ON ALL TABLES ----------
DO $$
DECLARE
  tbl TEXT;
BEGIN
  FOREACH tbl IN ARRAY ARRAY[
    'schools','profiles','user_roles','academic_years','terms','grades',
    'teachers','classes','learners','learner_sensitive_notes','learner_documents',
    'guardians','learner_guardians','enrollments','subjects','grade_subjects',
    'learner_subjects','teacher_subjects','attendance','fee_categories',
    'exchange_rates','fee_structures','learner_invoices','invoice_items',
    'payments','payment_allocations','credit_notes','receipts','grading_scales',
    'assessment_categories','assessments','examination_results','announcements',
    'audit_logs'
  ]
  LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY;', tbl);
  END LOOP;
END;
$$;

-- ---------- SCHOOLS ----------
CREATE POLICY schools_select ON public.schools FOR SELECT
  USING (id = public.current_school_id());
CREATE POLICY schools_update ON public.schools FOR UPDATE
  USING (id = public.current_school_id() AND public.has_role('school_admin'));

-- ---------- PROFILES ----------
CREATE POLICY profiles_select ON public.profiles FOR SELECT
  USING (
    id = auth.uid()
    OR (school_id = public.current_school_id() AND public.has_any_role(ARRAY['school_admin','school_head','bursar','teacher']::public.app_role[]))
  );
CREATE POLICY profiles_update_self ON public.profiles FOR UPDATE
  USING (id = auth.uid() OR (school_id = public.current_school_id() AND public.has_role('school_admin')));
CREATE POLICY profiles_insert_admin ON public.profiles FOR INSERT
  WITH CHECK (school_id = public.current_school_id() AND public.has_role('school_admin'));

-- ---------- USER ROLES ----------
CREATE POLICY user_roles_select ON public.user_roles FOR SELECT
  USING (user_id = auth.uid() OR (school_id = public.current_school_id() AND public.has_any_role(ARRAY['school_admin','school_head']::public.app_role[])));
CREATE POLICY user_roles_manage ON public.user_roles FOR ALL
  USING (school_id = public.current_school_id() AND public.has_role('school_admin'))
  WITH CHECK (school_id = public.current_school_id() AND public.has_role('school_admin'));

-- ---------- SCHOOL STRUCTURE (Academic years, terms, grades, classes, subjects, teachers) ----------
CREATE POLICY academic_years_read ON public.academic_years FOR SELECT
  USING (school_id = public.current_school_id());
CREATE POLICY academic_years_write ON public.academic_years FOR ALL
  USING (school_id = public.current_school_id() AND public.has_role('school_admin'))
  WITH CHECK (school_id = public.current_school_id() AND public.has_role('school_admin'));

CREATE POLICY terms_read ON public.terms FOR SELECT
  USING (school_id = public.current_school_id());
CREATE POLICY terms_write ON public.terms FOR ALL
  USING (school_id = public.current_school_id() AND public.has_role('school_admin'))
  WITH CHECK (school_id = public.current_school_id() AND public.has_role('school_admin'));

CREATE POLICY grades_read ON public.grades FOR SELECT
  USING (school_id = public.current_school_id());
CREATE POLICY grades_write ON public.grades FOR ALL
  USING (school_id = public.current_school_id() AND public.has_role('school_admin'))
  WITH CHECK (school_id = public.current_school_id() AND public.has_role('school_admin'));

CREATE POLICY classes_read ON public.classes FOR SELECT
  USING (school_id = public.current_school_id());
CREATE POLICY classes_write ON public.classes FOR ALL
  USING (school_id = public.current_school_id() AND public.has_role('school_admin'))
  WITH CHECK (school_id = public.current_school_id() AND public.has_role('school_admin'));

CREATE POLICY teachers_read ON public.teachers FOR SELECT
  USING (school_id = public.current_school_id() AND public.has_any_role(ARRAY['school_admin','school_head','bursar','teacher']::public.app_role[]));
CREATE POLICY teachers_write ON public.teachers FOR ALL
  USING (school_id = public.current_school_id() AND public.has_role('school_admin'))
  WITH CHECK (school_id = public.current_school_id() AND public.has_role('school_admin'));

CREATE POLICY subjects_read ON public.subjects FOR SELECT
  USING (school_id = public.current_school_id());
CREATE POLICY subjects_write ON public.subjects FOR ALL
  USING (school_id = public.current_school_id() AND public.has_role('school_admin'))
  WITH CHECK (school_id = public.current_school_id() AND public.has_role('school_admin'));

CREATE POLICY grade_subjects_read ON public.grade_subjects FOR SELECT
  USING (school_id = public.current_school_id());
CREATE POLICY grade_subjects_write ON public.grade_subjects FOR ALL
  USING (school_id = public.current_school_id() AND public.has_role('school_admin'))
  WITH CHECK (school_id = public.current_school_id() AND public.has_role('school_admin'));

CREATE POLICY teacher_subjects_read ON public.teacher_subjects FOR SELECT
  USING (school_id = public.current_school_id());
CREATE POLICY teacher_subjects_write ON public.teacher_subjects FOR ALL
  USING (school_id = public.current_school_id() AND public.has_role('school_admin'))
  WITH CHECK (school_id = public.current_school_id() AND public.has_role('school_admin'));

-- ---------- LEARNERS (Role-scoped access) ----------
CREATE POLICY learners_select ON public.learners FOR SELECT
  USING (
    school_id = public.current_school_id()
    AND (
      public.has_any_role(ARRAY['school_admin','school_head','bursar']::public.app_role[])
      OR (public.has_role('teacher') AND public.is_teacher_for_class(current_class_id))
      OR (public.has_role('parent') AND public.is_linked_guardian(id))
    )
  );
CREATE POLICY learners_insert ON public.learners FOR INSERT
  WITH CHECK (school_id = public.current_school_id() AND public.has_role('school_admin'));
CREATE POLICY learners_update ON public.learners FOR UPDATE
  USING (school_id = public.current_school_id() AND public.has_role('school_admin'));
CREATE POLICY learners_delete ON public.learners FOR DELETE
  USING (school_id = public.current_school_id() AND public.has_role('school_admin'));

-- Restricted medical & SEN notes: Admin and School Head only
CREATE POLICY sensitive_notes_select ON public.learner_sensitive_notes FOR SELECT
  USING (school_id = public.current_school_id() AND public.has_any_role(ARRAY['school_admin','school_head']::public.app_role[]));
CREATE POLICY sensitive_notes_write ON public.learner_sensitive_notes FOR ALL
  USING (school_id = public.current_school_id() AND public.has_role('school_admin'))
  WITH CHECK (school_id = public.current_school_id() AND public.has_role('school_admin'));

-- Learner documents
CREATE POLICY learner_docs_select ON public.learner_documents FOR SELECT
  USING (school_id = public.current_school_id() AND public.has_any_role(ARRAY['school_admin','school_head']::public.app_role[]));
CREATE POLICY learner_docs_write ON public.learner_documents FOR ALL
  USING (school_id = public.current_school_id() AND public.has_role('school_admin'))
  WITH CHECK (school_id = public.current_school_id() AND public.has_role('school_admin'));

-- ---------- GUARDIANS ----------
CREATE POLICY guardians_select ON public.guardians FOR SELECT
  USING (
    school_id = public.current_school_id()
    AND (
      public.has_any_role(ARRAY['school_admin','school_head','bursar']::public.app_role[])
      OR profile_id = auth.uid()
    )
  );
CREATE POLICY guardians_write ON public.guardians FOR ALL
  USING (school_id = public.current_school_id() AND public.has_role('school_admin'))
  WITH CHECK (school_id = public.current_school_id() AND public.has_role('school_admin'));

CREATE POLICY learner_guardians_select ON public.learner_guardians FOR SELECT
  USING (
    school_id = public.current_school_id()
    AND (
      public.has_any_role(ARRAY['school_admin','school_head','bursar']::public.app_role[])
      OR public.is_linked_guardian(learner_id)
    )
  );
CREATE POLICY learner_guardians_write ON public.learner_guardians FOR ALL
  USING (school_id = public.current_school_id() AND public.has_role('school_admin'))
  WITH CHECK (school_id = public.current_school_id() AND public.has_role('school_admin'));

-- ---------- ENROLLMENTS & LEARNER SUBJECTS ----------
CREATE POLICY enrollments_select ON public.enrollments FOR SELECT
  USING (
    school_id = public.current_school_id()
    AND (
      public.has_any_role(ARRAY['school_admin','school_head','bursar']::public.app_role[])
      OR (public.has_role('teacher') AND public.is_teacher_for_class(class_id))
      OR (public.has_role('parent') AND public.is_linked_guardian(learner_id))
    )
  );
CREATE POLICY enrollments_write ON public.enrollments FOR ALL
  USING (school_id = public.current_school_id() AND public.has_role('school_admin'))
  WITH CHECK (school_id = public.current_school_id() AND public.has_role('school_admin'));

CREATE POLICY learner_subjects_select ON public.learner_subjects FOR SELECT
  USING (
    school_id = public.current_school_id()
    AND (
      public.has_any_role(ARRAY['school_admin','school_head','bursar']::public.app_role[])
      OR (public.has_role('teacher') AND public.is_teacher_for_learner(learner_id))
      OR (public.has_role('parent') AND public.is_linked_guardian(learner_id))
    )
  );
CREATE POLICY learner_subjects_write ON public.learner_subjects FOR ALL
  USING (school_id = public.current_school_id() AND public.has_role('school_admin'))
  WITH CHECK (school_id = public.current_school_id() AND public.has_role('school_admin'));

-- ---------- ATTENDANCE ----------
CREATE POLICY attendance_select ON public.attendance FOR SELECT
  USING (
    school_id = public.current_school_id()
    AND (
      public.has_any_role(ARRAY['school_admin','school_head']::public.app_role[])
      OR (public.has_role('teacher') AND public.is_teacher_for_class(class_id))
      OR (public.has_role('parent') AND public.is_linked_guardian(learner_id))
    )
  );
CREATE POLICY attendance_write ON public.attendance FOR ALL
  USING (
    school_id = public.current_school_id()
    AND (
      public.has_role('school_admin')
      OR (public.has_role('teacher') AND public.is_teacher_for_class(class_id))
    )
  )
  WITH CHECK (
    school_id = public.current_school_id()
    AND (
      public.has_role('school_admin')
      OR (public.has_role('teacher') AND public.is_teacher_for_class(class_id))
    )
  );

-- ---------- FINANCIAL TABLES (Admin, Bursar, Head read; Admin/Bursar write; Parent linked read) ----------
CREATE POLICY fee_categories_read ON public.fee_categories FOR SELECT
  USING (school_id = public.current_school_id());
CREATE POLICY fee_categories_write ON public.fee_categories FOR ALL
  USING (school_id = public.current_school_id() AND public.has_any_role(ARRAY['school_admin','bursar']::public.app_role[]))
  WITH CHECK (school_id = public.current_school_id() AND public.has_any_role(ARRAY['school_admin','bursar']::public.app_role[]));

CREATE POLICY exchange_rates_read ON public.exchange_rates FOR SELECT
  USING (school_id = public.current_school_id());
CREATE POLICY exchange_rates_write ON public.exchange_rates FOR INSERT
  WITH CHECK (school_id = public.current_school_id() AND public.has_any_role(ARRAY['school_admin','bursar']::public.app_role[]));

CREATE POLICY fee_structures_read ON public.fee_structures FOR SELECT
  USING (school_id = public.current_school_id());
CREATE POLICY fee_structures_write ON public.fee_structures FOR ALL
  USING (school_id = public.current_school_id() AND public.has_any_role(ARRAY['school_admin','bursar']::public.app_role[]))
  WITH CHECK (school_id = public.current_school_id() AND public.has_any_role(ARRAY['school_admin','bursar']::public.app_role[]));

CREATE POLICY invoices_select ON public.learner_invoices FOR SELECT
  USING (
    school_id = public.current_school_id()
    AND (
      public.has_any_role(ARRAY['school_admin','school_head','bursar']::public.app_role[])
      OR (public.has_role('parent') AND public.is_linked_guardian(learner_id))
    )
  );
CREATE POLICY invoices_write ON public.learner_invoices FOR ALL
  USING (school_id = public.current_school_id() AND public.has_any_role(ARRAY['school_admin','bursar']::public.app_role[]))
  WITH CHECK (school_id = public.current_school_id() AND public.has_any_role(ARRAY['school_admin','bursar']::public.app_role[]));

CREATE POLICY invoice_items_select ON public.invoice_items FOR SELECT
  USING (
    school_id = public.current_school_id()
    AND EXISTS (SELECT 1 FROM public.learner_invoices li WHERE li.id = invoice_id)
  );
CREATE POLICY invoice_items_write ON public.invoice_items FOR ALL
  USING (school_id = public.current_school_id() AND public.has_any_role(ARRAY['school_admin','bursar']::public.app_role[]))
  WITH CHECK (school_id = public.current_school_id() AND public.has_any_role(ARRAY['school_admin','bursar']::public.app_role[]));

-- Payments are immutable (no hard delete; reversal only via admin/bursar update)
CREATE POLICY payments_select ON public.payments FOR SELECT
  USING (
    school_id = public.current_school_id()
    AND (
      public.has_any_role(ARRAY['school_admin','school_head','bursar']::public.app_role[])
      OR (public.has_role('parent') AND public.is_linked_guardian(learner_id))
    )
  );
CREATE POLICY payments_insert ON public.payments FOR INSERT
  WITH CHECK (school_id = public.current_school_id() AND public.has_any_role(ARRAY['school_admin','bursar']::public.app_role[]));
CREATE POLICY payments_reverse ON public.payments FOR UPDATE
  USING (school_id = public.current_school_id() AND public.has_role('school_admin'));

CREATE POLICY payment_allocs_select ON public.payment_allocations FOR SELECT
  USING (
    school_id = public.current_school_id()
    AND EXISTS (SELECT 1 FROM public.payments p WHERE p.id = payment_id)
  );
CREATE POLICY payment_allocs_insert ON public.payment_allocations FOR INSERT
  WITH CHECK (school_id = public.current_school_id() AND public.has_any_role(ARRAY['school_admin','bursar']::public.app_role[]));

CREATE POLICY credit_notes_select ON public.credit_notes FOR SELECT
  USING (
    school_id = public.current_school_id()
    AND (
      public.has_any_role(ARRAY['school_admin','school_head','bursar']::public.app_role[])
      OR (public.has_role('parent') AND public.is_linked_guardian(learner_id))
    )
  );
CREATE POLICY credit_notes_write ON public.credit_notes FOR INSERT
  WITH CHECK (school_id = public.current_school_id() AND public.has_any_role(ARRAY['school_admin','bursar']::public.app_role[]));

CREATE POLICY receipts_select ON public.receipts FOR SELECT
  USING (
    school_id = public.current_school_id()
    AND (
      public.has_any_role(ARRAY['school_admin','school_head','bursar']::public.app_role[])
      OR (public.has_role('parent') AND public.is_linked_guardian(learner_id))
    )
  );
CREATE POLICY receipts_insert ON public.receipts FOR INSERT
  WITH CHECK (school_id = public.current_school_id() AND public.has_any_role(ARRAY['school_admin','bursar']::public.app_role[]));

-- ---------- ACADEMICS ----------
CREATE POLICY grading_scales_read ON public.grading_scales FOR SELECT
  USING (school_id = public.current_school_id());
CREATE POLICY grading_scales_write ON public.grading_scales FOR ALL
  USING (school_id = public.current_school_id() AND public.has_role('school_admin'))
  WITH CHECK (school_id = public.current_school_id() AND public.has_role('school_admin'));

CREATE POLICY assessment_cats_read ON public.assessment_categories FOR SELECT
  USING (school_id = public.current_school_id());
CREATE POLICY assessment_cats_write ON public.assessment_categories FOR ALL
  USING (school_id = public.current_school_id() AND public.has_role('school_admin'))
  WITH CHECK (school_id = public.current_school_id() AND public.has_role('school_admin'));

CREATE POLICY assessments_select ON public.assessments FOR SELECT
  USING (school_id = public.current_school_id());
CREATE POLICY assessments_write ON public.assessments FOR ALL
  USING (
    school_id = public.current_school_id()
    AND (
      public.has_role('school_admin')
      OR (public.has_role('teacher') AND public.is_teacher_for_class(class_id))
    )
  )
  WITH CHECK (
    school_id = public.current_school_id()
    AND (
      public.has_role('school_admin')
      OR (public.has_role('teacher') AND public.is_teacher_for_class(class_id))
    )
  );

-- Parents only see PUBLISHED results for their linked learners
CREATE POLICY exam_results_select ON public.examination_results FOR SELECT
  USING (
    school_id = public.current_school_id()
    AND (
      public.has_any_role(ARRAY['school_admin','school_head']::public.app_role[])
      OR (public.has_role('teacher') AND public.is_teacher_for_learner(learner_id))
      OR (public.has_role('parent') AND public.is_linked_guardian(learner_id) AND status = 'published')
    )
  );
CREATE POLICY exam_results_write ON public.examination_results FOR ALL
  USING (
    school_id = public.current_school_id()
    AND (
      public.has_role('school_admin')
      OR (public.has_role('teacher') AND public.is_teacher_for_learner(learner_id) AND status <> 'published')
    )
  )
  WITH CHECK (
    school_id = public.current_school_id()
    AND (
      public.has_role('school_admin')
      OR (public.has_role('teacher') AND public.is_teacher_for_learner(learner_id))
    )
  );

-- ---------- ANNOUNCEMENTS ----------
CREATE POLICY announcements_select ON public.announcements FOR SELECT
  USING (
    school_id = public.current_school_id()
    AND (
      public.has_role('school_admin')
      OR EXISTS (
        SELECT 1 FROM public.user_roles ur
        WHERE ur.user_id = auth.uid() AND ur.role = ANY(announcements.audience)
      )
    )
  );
CREATE POLICY announcements_write ON public.announcements FOR ALL
  USING (school_id = public.current_school_id() AND public.has_any_role(ARRAY['school_admin','school_head']::public.app_role[]))
  WITH CHECK (school_id = public.current_school_id() AND public.has_any_role(ARRAY['school_admin','school_head']::public.app_role[]));

-- ---------- AUDIT LOGS (Append-only) ----------
CREATE POLICY audit_logs_select ON public.audit_logs FOR SELECT
  USING (school_id = public.current_school_id() AND public.has_any_role(ARRAY['school_admin','school_head']::public.app_role[]));
CREATE POLICY audit_logs_insert ON public.audit_logs FOR INSERT
  WITH CHECK (school_id = public.current_school_id());
