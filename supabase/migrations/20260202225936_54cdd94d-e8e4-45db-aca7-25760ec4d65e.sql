-- =====================================================
-- WEEKLY KPI MONITORING SYSTEM
-- =====================================================

-- 1. Table for weekly KPI snapshots
CREATE TABLE public.kpi_weekly_data (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  clinic_id UUID NOT NULL REFERENCES public.clinics(id) ON DELETE CASCADE,
  week_number INTEGER NOT NULL CHECK (week_number BETWEEN 1 AND 53),
  year INTEGER NOT NULL DEFAULT EXTRACT(YEAR FROM now()),
  ticket_medio NUMERIC,
  accept_pv NUMERIC,
  delta_ticket_pct NUMERIC,
  delta_accept_pct NUMERIC,
  alert_triggered BOOLEAN DEFAULT false,
  alert_severity TEXT CHECK (alert_severity IN ('warning', 'critical')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_by UUID REFERENCES public.profiles(id),
  UNIQUE(clinic_id, week_number, year)
);

-- 2. Table for CM performance reports (questionnaires)
CREATE TABLE public.kpi_performance_reports (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  clinic_id UUID NOT NULL REFERENCES public.clinics(id) ON DELETE CASCADE,
  weekly_data_id UUID REFERENCES public.kpi_weekly_data(id) ON DELETE CASCADE,
  cm_id UUID NOT NULL REFERENCES public.profiles(id),
  week_number INTEGER NOT NULL,
  year INTEGER NOT NULL DEFAULT EXTRACT(YEAR FROM now()),
  delta_ticket_pct NUMERIC,
  delta_accept_pct NUMERIC,
  q1_main_cause TEXT,
  q2_specific_moment TEXT,
  q3_patient_objections TEXT,
  q4_self_evaluation INTEGER CHECK (q4_self_evaluation BETWEEN 1 AND 5),
  q5_support_needed TEXT,
  additional_notes TEXT,
  ai_summary TEXT,
  ai_suggestions TEXT[],
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'submitted', 'reviewed')),
  tutor_notified_at TIMESTAMPTZ,
  tutor_action_taken TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  submitted_at TIMESTAMPTZ,
  UNIQUE(clinic_id, week_number, year)
);

-- 3. Alert thresholds configuration table
CREATE TABLE public.kpi_alert_thresholds (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  metric_name TEXT NOT NULL UNIQUE,
  warning_threshold NUMERIC NOT NULL,
  critical_threshold NUMERIC NOT NULL,
  is_active BOOLEAN DEFAULT true,
  updated_at TIMESTAMPTZ DEFAULT now(),
  updated_by UUID REFERENCES public.profiles(id)
);

-- Insert default thresholds
INSERT INTO public.kpi_alert_thresholds (metric_name, warning_threshold, critical_threshold)
VALUES 
  ('ticket_medio', -5.0, -10.0),
  ('accept_pv', -3.0, -7.0);

-- Enable RLS
ALTER TABLE public.kpi_weekly_data ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.kpi_performance_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.kpi_alert_thresholds ENABLE ROW LEVEL SECURITY;

-- kpi_weekly_data policies
CREATE POLICY "Admin and HQ can view all weekly KPI data"
  ON public.kpi_weekly_data FOR SELECT
  USING (public.is_admin_or_hq(auth.uid()));

CREATE POLICY "Admin and HQ can insert weekly KPI data"
  ON public.kpi_weekly_data FOR INSERT
  WITH CHECK (public.is_admin_or_hq(auth.uid()));

CREATE POLICY "Tutors can view weekly data for their groups"
  ON public.kpi_weekly_data FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.egoless_groups g
      JOIN public.egoless_group_clinics gc ON g.id = gc.group_id
      WHERE gc.clinic_id = kpi_weekly_data.clinic_id
      AND g.tutor_id = auth.uid()
    )
  );

CREATE POLICY "CM can view their clinic weekly data"
  ON public.kpi_weekly_data FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.user_clinic_associations
      WHERE clinic_id = kpi_weekly_data.clinic_id
      AND user_id = auth.uid()
    )
  );

CREATE POLICY "AM can view weekly data for clinics"
  ON public.kpi_weekly_data FOR SELECT
  USING (public.has_role(auth.uid(), 'am'));

-- kpi_performance_reports policies
CREATE POLICY "Admin and HQ can view all performance reports"
  ON public.kpi_performance_reports FOR SELECT
  USING (public.is_admin_or_hq(auth.uid()));

CREATE POLICY "CM can view and manage their own reports"
  ON public.kpi_performance_reports FOR ALL
  USING (cm_id = auth.uid());

CREATE POLICY "Tutors can view reports for their groups"
  ON public.kpi_performance_reports FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.egoless_groups g
      JOIN public.egoless_group_clinics gc ON g.id = gc.group_id
      WHERE gc.clinic_id = kpi_performance_reports.clinic_id
      AND g.tutor_id = auth.uid()
    )
  );

CREATE POLICY "Tutors can update action taken"
  ON public.kpi_performance_reports FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM public.egoless_groups g
      JOIN public.egoless_group_clinics gc ON g.id = gc.group_id
      WHERE gc.clinic_id = kpi_performance_reports.clinic_id
      AND g.tutor_id = auth.uid()
    )
  );

-- kpi_alert_thresholds policies
CREATE POLICY "Admin can manage alert thresholds"
  ON public.kpi_alert_thresholds FOR ALL
  USING (public.is_admin_or_hq(auth.uid()));

CREATE POLICY "Everyone can view alert thresholds"
  ON public.kpi_alert_thresholds FOR SELECT
  USING (true);

-- Indexes
CREATE INDEX idx_kpi_weekly_clinic ON public.kpi_weekly_data(clinic_id);
CREATE INDEX idx_kpi_weekly_week_year ON public.kpi_weekly_data(week_number, year);
CREATE INDEX idx_kpi_weekly_alert ON public.kpi_weekly_data(alert_triggered) WHERE alert_triggered = true;
CREATE INDEX idx_kpi_reports_clinic ON public.kpi_performance_reports(clinic_id);
CREATE INDEX idx_kpi_reports_cm ON public.kpi_performance_reports(cm_id);
CREATE INDEX idx_kpi_reports_status ON public.kpi_performance_reports(status);