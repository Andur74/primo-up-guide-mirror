-- 1. Create attendance status type and table for Role Play attendance tracking
CREATE TABLE public.egoless_roleplay_attendance (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID NOT NULL REFERENCES public.egoless_roleplay_sessions(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  status TEXT NOT NULL CHECK (status IN ('present', 'absent', 'late', 'justified')),
  recorded_by UUID REFERENCES public.profiles(id),
  created_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(session_id, user_id)
);

-- Enable RLS
ALTER TABLE public.egoless_roleplay_attendance ENABLE ROW LEVEL SECURITY;

-- RLS Policies for attendance
CREATE POLICY "Admins can manage all attendance"
ON public.egoless_roleplay_attendance
FOR ALL
TO authenticated
USING (public.is_admin_or_hq(auth.uid()));

CREATE POLICY "Tutors can manage attendance for their group sessions"
ON public.egoless_roleplay_attendance
FOR ALL
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.egoless_roleplay_sessions ers
    JOIN public.egoless_groups eg ON ers.group_id = eg.id
    WHERE ers.id = egoless_roleplay_attendance.session_id
    AND eg.tutor_id = auth.uid()
  )
);

CREATE POLICY "Users can view their own attendance"
ON public.egoless_roleplay_attendance
FOR SELECT
TO authenticated
USING (user_id = auth.uid());

-- 2. Add quality column to tutor reports
ALTER TABLE public.egoless_tutor_reports 
ADD COLUMN quality TEXT CHECK (quality IN ('effective', 'ok', 'not_effective'));

-- 3. Create OKR monthly reports table
CREATE TABLE public.egoless_okr_monthly_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  year INTEGER NOT NULL,
  month_number INTEGER NOT NULL CHECK (month_number >= 1 AND month_number <= 12),
  
  -- KR1: KPI Guida (Ticket Fatturato)
  kr1_company_ticket_value NUMERIC,
  kr1_company_ticket_delta NUMERIC,
  kr1_previous_month_ticket NUMERIC,
  
  -- KR2: Allenamento Reale (aggregato aziendale)
  kr2_participation_rate_company NUMERIC,
  kr2_quality_rate_company NUMERIC,
  kr2_report_rate_company NUMERIC,
  kr2_sessions_total INTEGER DEFAULT 0,
  kr2_sessions_completed INTEGER DEFAULT 0,
  
  -- KR3: Coerenza Metodo (solo aggregato aziendale)
  kr3_company_distribution JSONB,
  
  -- KR4: Efficacia Tutor (media gruppi)
  kr4_avg_group_score NUMERIC,
  
  -- Dettagli per gruppo (per vista admin)
  group_details JSONB,
  
  -- Metadata
  generated_at TIMESTAMPTZ DEFAULT now(),
  email_sent_at TIMESTAMPTZ,
  report_status TEXT DEFAULT 'generated' CHECK (report_status IN ('generated', 'sent', 'failed')),
  
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  
  UNIQUE(year, month_number)
);

-- Enable RLS
ALTER TABLE public.egoless_okr_monthly_reports ENABLE ROW LEVEL SECURITY;

-- Only admins can access OKR reports
CREATE POLICY "Only admins can view OKR reports"
ON public.egoless_okr_monthly_reports
FOR SELECT
TO authenticated
USING (public.is_admin_or_hq(auth.uid()));

CREATE POLICY "Only admins can manage OKR reports"
ON public.egoless_okr_monthly_reports
FOR ALL
TO authenticated
USING (public.is_admin_or_hq(auth.uid()));

-- Add trigger for updated_at
CREATE TRIGGER update_egoless_okr_reports_updated_at
BEFORE UPDATE ON public.egoless_okr_monthly_reports
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();