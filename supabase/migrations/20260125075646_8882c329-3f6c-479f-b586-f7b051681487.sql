
-- =====================================================
-- EGOLESS SIMULATOR MODULE - DATABASE SCHEMA
-- =====================================================

-- First, create the update_updated_at_column function if it doesn't exist
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 1. CONTESTS TABLE
CREATE TABLE public.egoless_simulator_contests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  description TEXT,
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'active', 'closed')),
  created_by UUID,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- 2. CONTEST PHASES TABLE (5 per contest)
CREATE TABLE public.egoless_simulator_contest_phases (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  contest_id UUID REFERENCES egoless_simulator_contests(id) ON DELETE CASCADE NOT NULL,
  phase_number INTEGER NOT NULL CHECK (phase_number BETWEEN 1 AND 5),
  name TEXT NOT NULL DEFAULT '',
  objective TEXT NOT NULL DEFAULT '',
  ai_prompt TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(contest_id, phase_number)
);

-- 3. SESSIONS TABLE
CREATE TABLE public.egoless_simulator_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  contest_id UUID REFERENCES egoless_simulator_contests(id) ON DELETE CASCADE NOT NULL,
  status TEXT NOT NULL DEFAULT 'in_progress' CHECK (status IN ('in_progress', 'completed', 'abandoned')),
  current_phase INTEGER DEFAULT 1,
  started_at TIMESTAMPTZ DEFAULT now(),
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 4. SESSION TURNS TABLE
CREATE TABLE public.egoless_simulator_session_turns (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID REFERENCES egoless_simulator_sessions(id) ON DELETE CASCADE NOT NULL,
  phase_number INTEGER NOT NULL CHECK (phase_number BETWEEN 1 AND 5),
  user_message TEXT NOT NULL,
  ai_response TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(session_id, phase_number)
);

-- =====================================================
-- ROW LEVEL SECURITY POLICIES
-- =====================================================

-- CONTESTS RLS
ALTER TABLE egoless_simulator_contests ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users see active and closed contests" 
  ON egoless_simulator_contests
  FOR SELECT TO authenticated 
  USING (status IN ('active', 'closed') OR has_role(auth.uid(), 'admin'));

CREATE POLICY "Admin manages contests" 
  ON egoless_simulator_contests
  FOR ALL TO authenticated 
  USING (has_role(auth.uid(), 'admin'))
  WITH CHECK (has_role(auth.uid(), 'admin'));

-- PHASES RLS
ALTER TABLE egoless_simulator_contest_phases ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated read phases" 
  ON egoless_simulator_contest_phases
  FOR SELECT TO authenticated 
  USING (true);

CREATE POLICY "Admin manages phases" 
  ON egoless_simulator_contest_phases
  FOR ALL TO authenticated 
  USING (has_role(auth.uid(), 'admin'))
  WITH CHECK (has_role(auth.uid(), 'admin'));

-- SESSIONS RLS
ALTER TABLE egoless_simulator_sessions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "User sees own sessions" 
  ON egoless_simulator_sessions
  FOR SELECT TO authenticated 
  USING (user_id = auth.uid());

CREATE POLICY "User creates own sessions" 
  ON egoless_simulator_sessions
  FOR INSERT TO authenticated 
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "User updates own sessions" 
  ON egoless_simulator_sessions
  FOR UPDATE TO authenticated 
  USING (user_id = auth.uid());

CREATE POLICY "Tutor sees group CM sessions" 
  ON egoless_simulator_sessions
  FOR SELECT TO authenticated 
  USING (
    has_role(auth.uid(), 'tutor') AND
    EXISTS (
      SELECT 1 FROM egoless_groups g
      JOIN egoless_group_clinics gc ON g.id = gc.group_id
      JOIN user_clinic_associations uca ON gc.clinic_id = uca.clinic_id
      WHERE g.tutor_id = auth.uid() 
      AND uca.user_id = egoless_simulator_sessions.user_id
    )
  );

CREATE POLICY "AM sees area CM sessions" 
  ON egoless_simulator_sessions
  FOR SELECT TO authenticated 
  USING (
    has_role(auth.uid(), 'am') AND
    EXISTS (
      SELECT 1 FROM user_clinic_associations am_uca
      JOIN user_clinic_associations cm_uca ON am_uca.clinic_id = cm_uca.clinic_id
      WHERE am_uca.user_id = auth.uid() 
      AND cm_uca.user_id = egoless_simulator_sessions.user_id
    )
  );

CREATE POLICY "Admin sees all sessions" 
  ON egoless_simulator_sessions
  FOR SELECT TO authenticated 
  USING (has_role(auth.uid(), 'admin'));

-- TURNS RLS
ALTER TABLE egoless_simulator_session_turns ENABLE ROW LEVEL SECURITY;

CREATE POLICY "User sees own turns" 
  ON egoless_simulator_session_turns
  FOR SELECT TO authenticated 
  USING (
    EXISTS (
      SELECT 1 FROM egoless_simulator_sessions s 
      WHERE s.id = session_id AND s.user_id = auth.uid()
    )
  );

CREATE POLICY "User inserts own turns" 
  ON egoless_simulator_session_turns
  FOR INSERT TO authenticated 
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM egoless_simulator_sessions s 
      WHERE s.id = session_id AND s.user_id = auth.uid()
    )
  );

CREATE POLICY "Tutor sees group CM turns" 
  ON egoless_simulator_session_turns
  FOR SELECT TO authenticated 
  USING (
    has_role(auth.uid(), 'tutor') AND
    EXISTS (
      SELECT 1 FROM egoless_simulator_sessions sess
      JOIN egoless_groups g ON EXISTS (
        SELECT 1 FROM egoless_group_clinics gc
        JOIN user_clinic_associations uca ON gc.clinic_id = uca.clinic_id
        WHERE gc.group_id = g.id AND uca.user_id = sess.user_id
      )
      WHERE sess.id = session_id AND g.tutor_id = auth.uid()
    )
  );

CREATE POLICY "AM sees area CM turns" 
  ON egoless_simulator_session_turns
  FOR SELECT TO authenticated 
  USING (
    has_role(auth.uid(), 'am') AND
    EXISTS (
      SELECT 1 FROM egoless_simulator_sessions sess
      JOIN user_clinic_associations cm_uca ON cm_uca.user_id = sess.user_id
      JOIN user_clinic_associations am_uca ON am_uca.clinic_id = cm_uca.clinic_id
      WHERE sess.id = session_id AND am_uca.user_id = auth.uid()
    )
  );

CREATE POLICY "Admin sees all turns" 
  ON egoless_simulator_session_turns
  FOR SELECT TO authenticated 
  USING (has_role(auth.uid(), 'admin'));

-- =====================================================
-- TRIGGER: Auto-create 5 phases when contest is created
-- =====================================================

CREATE OR REPLACE FUNCTION create_simulator_contest_phases()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO egoless_simulator_contest_phases (contest_id, phase_number, name, objective)
  VALUES 
    (NEW.id, 1, 'Fase 1', ''),
    (NEW.id, 2, 'Fase 2', ''),
    (NEW.id, 3, 'Fase 3', ''),
    (NEW.id, 4, 'Fase 4', ''),
    (NEW.id, 5, 'Fase 5', '');
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_create_simulator_contest_phases
  AFTER INSERT ON egoless_simulator_contests
  FOR EACH ROW EXECUTE FUNCTION create_simulator_contest_phases();

-- =====================================================
-- UPDATED_AT TRIGGERS
-- =====================================================

CREATE TRIGGER update_simulator_contests_updated_at
  BEFORE UPDATE ON egoless_simulator_contests
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_simulator_phases_updated_at
  BEFORE UPDATE ON egoless_simulator_contest_phases
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
