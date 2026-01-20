-- Add 'tutor' role to the existing app_role enum
ALTER TYPE public.app_role ADD VALUE IF NOT EXISTS 'tutor';

-- ============================================
-- EGOLESS PROGRAM CONFIGURATION
-- ============================================
CREATE TABLE public.egoless_program (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    name text NOT NULL DEFAULT 'Egoless 2026',
    start_date date NOT NULL,
    end_date date NOT NULL,
    is_active boolean DEFAULT true,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now()
);

ALTER TABLE public.egoless_program ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can read program" ON public.egoless_program
    FOR SELECT USING (true);

CREATE POLICY "Admins can manage program" ON public.egoless_program
    FOR ALL USING (has_role(auth.uid(), 'admin'));

-- ============================================
-- EGOLESS GROUPS (10-11 clinics per group)
-- ============================================
CREATE TABLE public.egoless_groups (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    name text NOT NULL,
    tutor_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
    pinned_message_id uuid,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now()
);

ALTER TABLE public.egoless_groups ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can read groups" ON public.egoless_groups
    FOR SELECT USING (true);

CREATE POLICY "Admins can manage groups" ON public.egoless_groups
    FOR ALL USING (has_role(auth.uid(), 'admin'));

CREATE POLICY "Tutors can update own group" ON public.egoless_groups
    FOR UPDATE USING (auth.uid() = tutor_id);

-- ============================================
-- CLINIC TO GROUP ASSIGNMENT
-- ============================================
CREATE TABLE public.egoless_group_clinics (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    group_id uuid NOT NULL REFERENCES public.egoless_groups(id) ON DELETE CASCADE,
    clinic_id uuid NOT NULL REFERENCES public.clinics(id) ON DELETE CASCADE,
    created_at timestamp with time zone DEFAULT now(),
    UNIQUE(clinic_id) -- Each clinic can only be in one group
);

ALTER TABLE public.egoless_group_clinics ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can read group clinics" ON public.egoless_group_clinics
    FOR SELECT USING (true);

CREATE POLICY "Admins can manage group clinics" ON public.egoless_group_clinics
    FOR ALL USING (has_role(auth.uid(), 'admin'));

-- ============================================
-- GROUP CHAT MESSAGES (Realtime)
-- ============================================
CREATE TABLE public.egoless_group_messages (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    group_id uuid NOT NULL REFERENCES public.egoless_groups(id) ON DELETE CASCADE,
    sender_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    content text NOT NULL,
    is_pinned boolean DEFAULT false,
    created_at timestamp with time zone DEFAULT now()
);

ALTER TABLE public.egoless_group_messages ENABLE ROW LEVEL SECURITY;

-- Users can read messages only from their group
CREATE POLICY "Group members can read messages" ON public.egoless_group_messages
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM public.egoless_group_clinics egc
            JOIN public.user_clinic_associations uca ON egc.clinic_id = uca.clinic_id
            WHERE egc.group_id = egoless_group_messages.group_id
            AND uca.user_id = auth.uid()
        )
        OR has_role(auth.uid(), 'admin')
    );

-- Users can insert messages only in their group
CREATE POLICY "Group members can send messages" ON public.egoless_group_messages
    FOR INSERT WITH CHECK (
        auth.uid() = sender_id
        AND EXISTS (
            SELECT 1 FROM public.egoless_group_clinics egc
            JOIN public.user_clinic_associations uca ON egc.clinic_id = uca.clinic_id
            WHERE egc.group_id = egoless_group_messages.group_id
            AND uca.user_id = auth.uid()
        )
    );

-- Only tutors can update messages (for pinning)
CREATE POLICY "Tutors can update messages in their group" ON public.egoless_group_messages
    FOR UPDATE USING (
        EXISTS (
            SELECT 1 FROM public.egoless_groups eg
            WHERE eg.id = egoless_group_messages.group_id
            AND eg.tutor_id = auth.uid()
        )
        OR has_role(auth.uid(), 'admin')
    );

CREATE POLICY "Admins can delete messages" ON public.egoless_group_messages
    FOR DELETE USING (has_role(auth.uid(), 'admin'));

-- Enable realtime for group messages
ALTER PUBLICATION supabase_realtime ADD TABLE public.egoless_group_messages;

-- ============================================
-- MONTHLY THEMES
-- ============================================
CREATE TABLE public.egoless_monthly_themes (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    month_number integer NOT NULL CHECK (month_number >= 1 AND month_number <= 12),
    year integer NOT NULL DEFAULT 2026,
    title text NOT NULL,
    description text,
    materials_url text,
    course_id uuid REFERENCES public.courses(id) ON DELETE SET NULL,
    is_active boolean DEFAULT false,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now(),
    UNIQUE(month_number, year)
);

ALTER TABLE public.egoless_monthly_themes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can read active themes" ON public.egoless_monthly_themes
    FOR SELECT USING (true);

CREATE POLICY "Admins can manage themes" ON public.egoless_monthly_themes
    FOR ALL USING (has_role(auth.uid(), 'admin'));

-- ============================================
-- ROLE PLAY SESSIONS
-- ============================================
CREATE TABLE public.egoless_roleplay_sessions (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    group_id uuid NOT NULL REFERENCES public.egoless_groups(id) ON DELETE CASCADE,
    month_number integer NOT NULL,
    year integer NOT NULL DEFAULT 2026,
    scheduled_date timestamp with time zone,
    teams_link text,
    status text DEFAULT 'scheduled' CHECK (status IN ('scheduled', 'completed', 'cancelled')),
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now()
);

ALTER TABLE public.egoless_roleplay_sessions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can read sessions" ON public.egoless_roleplay_sessions
    FOR SELECT USING (true);

CREATE POLICY "Admins can manage sessions" ON public.egoless_roleplay_sessions
    FOR ALL USING (has_role(auth.uid(), 'admin'));

CREATE POLICY "Tutors can manage their group sessions" ON public.egoless_roleplay_sessions
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM public.egoless_groups eg
            WHERE eg.id = egoless_roleplay_sessions.group_id
            AND eg.tutor_id = auth.uid()
        )
    );

-- ============================================
-- TUTOR REPORTS
-- ============================================
CREATE TABLE public.egoless_tutor_reports (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    session_id uuid NOT NULL REFERENCES public.egoless_roleplay_sessions(id) ON DELETE CASCADE,
    tutor_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    attendance_notes text,
    issues_found text,
    common_errors text,
    general_notes text,
    submitted_at timestamp with time zone DEFAULT now(),
    UNIQUE(session_id) -- One report per session
);

ALTER TABLE public.egoless_tutor_reports ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Tutors can manage own reports" ON public.egoless_tutor_reports
    FOR ALL USING (auth.uid() = tutor_id);

CREATE POLICY "Admins can read all reports" ON public.egoless_tutor_reports
    FOR SELECT USING (has_role(auth.uid(), 'admin'));

-- ============================================
-- CLINIC KPI (Monthly data)
-- ============================================
CREATE TABLE public.egoless_clinic_kpi (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    clinic_id uuid NOT NULL REFERENCES public.clinics(id) ON DELETE CASCADE,
    month_number integer NOT NULL CHECK (month_number >= 1 AND month_number <= 12),
    year integer NOT NULL DEFAULT 2026,
    ticket_medio_accettato numeric(12,2),
    accept_pv_percentage numeric(5,2),
    is_baseline boolean DEFAULT false,
    created_by uuid REFERENCES public.profiles(id),
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now(),
    UNIQUE(clinic_id, month_number, year, is_baseline)
);

ALTER TABLE public.egoless_clinic_kpi ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can read KPI" ON public.egoless_clinic_kpi
    FOR SELECT USING (true);

CREATE POLICY "Admins can manage KPI" ON public.egoless_clinic_kpi
    FOR ALL USING (has_role(auth.uid(), 'admin'));

-- ============================================
-- COURSE COMPLETIONS TRACKING
-- ============================================
CREATE TABLE public.egoless_course_completions (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    clinic_id uuid NOT NULL REFERENCES public.clinics(id) ON DELETE CASCADE,
    theme_id uuid NOT NULL REFERENCES public.egoless_monthly_themes(id) ON DELETE CASCADE,
    completed_by uuid REFERENCES public.profiles(id),
    completed_at timestamp with time zone DEFAULT now(),
    verified_by uuid REFERENCES public.profiles(id),
    UNIQUE(clinic_id, theme_id)
);

ALTER TABLE public.egoless_course_completions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can read completions" ON public.egoless_course_completions
    FOR SELECT USING (true);

CREATE POLICY "Admins can manage completions" ON public.egoless_course_completions
    FOR ALL USING (has_role(auth.uid(), 'admin'));

-- ============================================
-- HELPER FUNCTION: Get user's group
-- ============================================
CREATE OR REPLACE FUNCTION public.get_user_egoless_group(user_id uuid)
RETURNS uuid
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
    SELECT eg.id
    FROM egoless_groups eg
    JOIN egoless_group_clinics egc ON eg.id = egc.group_id
    JOIN user_clinic_associations uca ON egc.clinic_id = uca.clinic_id
    WHERE uca.user_id = $1
    LIMIT 1;
$$;

-- ============================================
-- HELPER FUNCTION: Calculate clinic score
-- ============================================
CREATE OR REPLACE FUNCTION public.calculate_clinic_score(
    baseline_ticket numeric,
    current_ticket numeric,
    baseline_accept numeric,
    current_accept numeric
)
RETURNS numeric
LANGUAGE sql
IMMUTABLE
AS $$
    SELECT CASE 
        WHEN baseline_ticket IS NULL OR baseline_ticket = 0 
             OR baseline_accept IS NULL OR baseline_accept = 0 
        THEN 0
        ELSE (
            (((current_ticket - baseline_ticket) / baseline_ticket) * 100 * 0.70) +
            (((current_accept - baseline_accept) / baseline_accept) * 100 * 0.30)
        )
    END;
$$;

-- ============================================
-- UPDATE TRIGGERS
-- ============================================
CREATE OR REPLACE FUNCTION public.update_egoless_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$;

CREATE TRIGGER update_egoless_program_updated_at
    BEFORE UPDATE ON public.egoless_program
    FOR EACH ROW EXECUTE FUNCTION public.update_egoless_updated_at();

CREATE TRIGGER update_egoless_groups_updated_at
    BEFORE UPDATE ON public.egoless_groups
    FOR EACH ROW EXECUTE FUNCTION public.update_egoless_updated_at();

CREATE TRIGGER update_egoless_monthly_themes_updated_at
    BEFORE UPDATE ON public.egoless_monthly_themes
    FOR EACH ROW EXECUTE FUNCTION public.update_egoless_updated_at();

CREATE TRIGGER update_egoless_roleplay_sessions_updated_at
    BEFORE UPDATE ON public.egoless_roleplay_sessions
    FOR EACH ROW EXECUTE FUNCTION public.update_egoless_updated_at();

CREATE TRIGGER update_egoless_clinic_kpi_updated_at
    BEFORE UPDATE ON public.egoless_clinic_kpi
    FOR EACH ROW EXECUTE FUNCTION public.update_egoless_updated_at();