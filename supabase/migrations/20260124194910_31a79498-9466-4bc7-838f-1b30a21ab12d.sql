-- Tabella pre-survey per sessioni roleplay
CREATE TABLE public.roleplay_pre_surveys (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID NOT NULL,
  user_id UUID NOT NULL,
  
  -- Comprensione tema mensile (1-5)
  theme_understanding INTEGER,
  
  -- Messa in pratica (1-5)
  practical_application INTEGER,
  
  -- Difficoltà principali (testo libero)
  main_difficulties TEXT,
  
  -- Argomento da approfondire (testo libero)
  topic_to_deepen TEXT,
  
  -- Caso/situazione da discutere nel role play (testo)
  roleplay_scenario TEXT,
  
  -- Domanda libera per il tutor (testo)
  question_for_tutor TEXT,
  
  -- Stato d'animo/motivazione (1-5)
  motivation_level INTEGER,
  
  submitted_at TIMESTAMPTZ DEFAULT now(),
  
  CONSTRAINT unique_session_user UNIQUE(session_id, user_id),
  CONSTRAINT fk_session FOREIGN KEY (session_id) REFERENCES egoless_roleplay_sessions(id) ON DELETE CASCADE
);

-- Colonne per l'analisi IA alla sessione
ALTER TABLE egoless_roleplay_sessions 
  ADD COLUMN IF NOT EXISTS ai_summary TEXT,
  ADD COLUMN IF NOT EXISTS ai_suggestions JSONB,
  ADD COLUMN IF NOT EXISTS survey_sent_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS survey_deadline TIMESTAMPTZ;

-- RLS
ALTER TABLE roleplay_pre_surveys ENABLE ROW LEVEL SECURITY;

-- Utenti vedono solo le proprie risposte
CREATE POLICY "Users can view own survey responses"
ON roleplay_pre_surveys FOR SELECT TO authenticated
USING (user_id = auth.uid());

-- Utenti possono inserire la propria survey
CREATE POLICY "Users can insert own survey response"
ON roleplay_pre_surveys FOR INSERT TO authenticated
WITH CHECK (user_id = auth.uid());

-- Utenti possono aggiornare la propria survey
CREATE POLICY "Users can update own survey response"
ON roleplay_pre_surveys FOR UPDATE TO authenticated
USING (user_id = auth.uid());

-- Tutor del gruppo può vedere tutte le risposte
CREATE POLICY "Tutors can view group survey responses"
ON roleplay_pre_surveys FOR SELECT TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM egoless_roleplay_sessions s
    JOIN egoless_groups g ON s.group_id = g.id
    WHERE s.id = session_id AND g.tutor_id = auth.uid()
  )
);

-- Admin può gestire tutto
CREATE POLICY "Admins can manage all surveys"
ON roleplay_pre_surveys FOR ALL TO authenticated
USING (has_role(auth.uid(), 'admin'::app_role));

-- Funzione per ottenere gli utenti di un gruppo (per invio survey)
CREATE OR REPLACE FUNCTION public.get_group_user_emails(p_group_id UUID)
RETURNS TABLE(user_id UUID, email TEXT, first_name TEXT)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  RETURN QUERY
  SELECT DISTINCT p.id, p.email, p.first_name
  FROM profiles p
  JOIN user_clinic_associations uca ON p.id = uca.user_id
  JOIN egoless_group_clinics egc ON uca.clinic_id = egc.clinic_id
  WHERE egc.group_id = p_group_id
  AND p.email IS NOT NULL;
END;
$$;