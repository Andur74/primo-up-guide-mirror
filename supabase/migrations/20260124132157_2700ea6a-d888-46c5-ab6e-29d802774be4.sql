
-- =============================================
-- EGOLESS QUIZ GAMIFICATION SYSTEM
-- =============================================

-- 1. Tabella principale Quiz
CREATE TABLE public.egoless_quizzes (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  week_number INTEGER NOT NULL,
  month_number INTEGER NOT NULL,
  year INTEGER NOT NULL DEFAULT 2026,
  title TEXT NOT NULL,
  description TEXT,
  theme_id UUID REFERENCES public.egoless_monthly_themes(id) ON DELETE SET NULL,
  is_ai_generated BOOLEAN DEFAULT false,
  starts_at TIMESTAMP WITH TIME ZONE NOT NULL,
  ends_at TIMESTAMP WITH TIME ZONE NOT NULL,
  time_limit_minutes INTEGER DEFAULT 10,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'active', 'completed')),
  notification_sent BOOLEAN DEFAULT false,
  results_published BOOLEAN DEFAULT false,
  created_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- 2. Tabella Domande Quiz
CREATE TABLE public.egoless_quiz_questions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  quiz_id UUID NOT NULL REFERENCES public.egoless_quizzes(id) ON DELETE CASCADE,
  question_order INTEGER NOT NULL DEFAULT 1,
  question_text TEXT NOT NULL,
  points INTEGER DEFAULT 10,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- 3. Tabella Risposte (opzioni per ogni domanda)
CREATE TABLE public.egoless_quiz_answers (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  question_id UUID NOT NULL REFERENCES public.egoless_quiz_questions(id) ON DELETE CASCADE,
  answer_text TEXT NOT NULL,
  answer_order INTEGER NOT NULL DEFAULT 1,
  is_correct BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- 4. Tabella Tentativi (un tentativo per utente per quiz)
CREATE TABLE public.egoless_quiz_attempts (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  quiz_id UUID NOT NULL REFERENCES public.egoless_quizzes(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  score INTEGER DEFAULT 0,
  max_score INTEGER DEFAULT 100,
  time_taken_seconds INTEGER,
  started_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  completed_at TIMESTAMP WITH TIME ZONE,
  UNIQUE(quiz_id, user_id)
);

-- 5. Tabella Risposte Utente (quale risposta ha selezionato per ogni domanda)
CREATE TABLE public.egoless_quiz_responses (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  attempt_id UUID NOT NULL REFERENCES public.egoless_quiz_attempts(id) ON DELETE CASCADE,
  question_id UUID NOT NULL REFERENCES public.egoless_quiz_questions(id) ON DELETE CASCADE,
  selected_answer_id UUID REFERENCES public.egoless_quiz_answers(id) ON DELETE SET NULL,
  is_correct BOOLEAN DEFAULT false,
  answered_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  UNIQUE(attempt_id, question_id)
);

-- 6. Tabella Statistiche Utente (punteggio cumulativo mensile e status)
CREATE TABLE public.egoless_user_quiz_stats (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  month_number INTEGER NOT NULL,
  year INTEGER NOT NULL DEFAULT 2026,
  total_points INTEGER DEFAULT 0,
  quizzes_completed INTEGER DEFAULT 0,
  current_status TEXT DEFAULT 'Egoless Junior' CHECK (current_status IN ('Egoless Junior', 'Egoless Rising', 'Egoless Pro', 'Egoless Master')),
  is_monthly_winner BOOLEAN DEFAULT false,
  prize_awarded BOOLEAN DEFAULT false,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  UNIQUE(user_id, month_number, year)
);

-- =============================================
-- ENABLE RLS
-- =============================================
ALTER TABLE public.egoless_quizzes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.egoless_quiz_questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.egoless_quiz_answers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.egoless_quiz_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.egoless_quiz_responses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.egoless_user_quiz_stats ENABLE ROW LEVEL SECURITY;

-- =============================================
-- RLS POLICIES - egoless_quizzes
-- =============================================
CREATE POLICY "Admins can manage quizzes"
  ON public.egoless_quizzes FOR ALL
  USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Users can read active/completed quizzes"
  ON public.egoless_quizzes FOR SELECT
  USING (status IN ('active', 'completed'));

-- =============================================
-- RLS POLICIES - egoless_quiz_questions
-- =============================================
CREATE POLICY "Admins can manage questions"
  ON public.egoless_quiz_questions FOR ALL
  USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Users can read questions of active quizzes"
  ON public.egoless_quiz_questions FOR SELECT
  USING (EXISTS (
    SELECT 1 FROM public.egoless_quizzes 
    WHERE id = quiz_id AND status IN ('active', 'completed')
  ));

-- =============================================
-- RLS POLICIES - egoless_quiz_answers
-- =============================================
CREATE POLICY "Admins can manage answers"
  ON public.egoless_quiz_answers FOR ALL
  USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Users can read answers of active quizzes"
  ON public.egoless_quiz_answers FOR SELECT
  USING (EXISTS (
    SELECT 1 FROM public.egoless_quiz_questions q
    JOIN public.egoless_quizzes quiz ON quiz.id = q.quiz_id
    WHERE q.id = question_id AND quiz.status IN ('active', 'completed')
  ));

-- =============================================
-- RLS POLICIES - egoless_quiz_attempts
-- =============================================
CREATE POLICY "Admins can read all attempts"
  ON public.egoless_quiz_attempts FOR SELECT
  USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Users can manage own attempts"
  ON public.egoless_quiz_attempts FOR ALL
  USING (auth.uid() = user_id);

-- =============================================
-- RLS POLICIES - egoless_quiz_responses
-- =============================================
CREATE POLICY "Admins can read all responses"
  ON public.egoless_quiz_responses FOR SELECT
  USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Users can manage own responses"
  ON public.egoless_quiz_responses FOR ALL
  USING (EXISTS (
    SELECT 1 FROM public.egoless_quiz_attempts 
    WHERE id = attempt_id AND user_id = auth.uid()
  ));

-- =============================================
-- RLS POLICIES - egoless_user_quiz_stats
-- =============================================
CREATE POLICY "Admins can manage all stats"
  ON public.egoless_user_quiz_stats FOR ALL
  USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Anyone can read stats for leaderboard"
  ON public.egoless_user_quiz_stats FOR SELECT
  USING (true);

CREATE POLICY "Users can insert own stats"
  ON public.egoless_user_quiz_stats FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own stats"
  ON public.egoless_user_quiz_stats FOR UPDATE
  USING (auth.uid() = user_id);

-- =============================================
-- FUNCTION: Update user quiz stats after attempt completion
-- =============================================
CREATE OR REPLACE FUNCTION public.update_user_quiz_stats()
RETURNS TRIGGER AS $$
DECLARE
  v_month INTEGER;
  v_year INTEGER;
  v_total_points INTEGER;
  v_quizzes_count INTEGER;
  v_new_status TEXT;
BEGIN
  -- Only trigger when attempt is completed
  IF NEW.completed_at IS NOT NULL AND OLD.completed_at IS NULL THEN
    -- Get quiz month/year
    SELECT month_number, year INTO v_month, v_year
    FROM public.egoless_quizzes WHERE id = NEW.quiz_id;
    
    -- Calculate total points for this user this month
    SELECT COALESCE(SUM(a.score), 0), COUNT(*)
    INTO v_total_points, v_quizzes_count
    FROM public.egoless_quiz_attempts a
    JOIN public.egoless_quizzes q ON q.id = a.quiz_id
    WHERE a.user_id = NEW.user_id 
      AND q.month_number = v_month 
      AND q.year = v_year
      AND a.completed_at IS NOT NULL;
    
    -- Determine status based on points
    v_new_status := CASE
      WHEN v_total_points >= 400 THEN 'Egoless Master'
      WHEN v_total_points >= 250 THEN 'Egoless Pro'
      WHEN v_total_points >= 100 THEN 'Egoless Rising'
      ELSE 'Egoless Junior'
    END;
    
    -- Upsert stats
    INSERT INTO public.egoless_user_quiz_stats (user_id, month_number, year, total_points, quizzes_completed, current_status)
    VALUES (NEW.user_id, v_month, v_year, v_total_points, v_quizzes_count, v_new_status)
    ON CONFLICT (user_id, month_number, year) 
    DO UPDATE SET 
      total_points = EXCLUDED.total_points,
      quizzes_completed = EXCLUDED.quizzes_completed,
      current_status = EXCLUDED.current_status,
      updated_at = now();
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- =============================================
-- TRIGGER: Auto-update stats on attempt completion
-- =============================================
CREATE TRIGGER trigger_update_quiz_stats
  AFTER UPDATE ON public.egoless_quiz_attempts
  FOR EACH ROW
  EXECUTE FUNCTION public.update_user_quiz_stats();

-- =============================================
-- INDEXES for performance
-- =============================================
CREATE INDEX idx_quizzes_status ON public.egoless_quizzes(status);
CREATE INDEX idx_quizzes_dates ON public.egoless_quizzes(starts_at, ends_at);
CREATE INDEX idx_attempts_user ON public.egoless_quiz_attempts(user_id);
CREATE INDEX idx_attempts_quiz ON public.egoless_quiz_attempts(quiz_id);
CREATE INDEX idx_stats_user_month ON public.egoless_user_quiz_stats(user_id, month_number, year);
CREATE INDEX idx_stats_leaderboard ON public.egoless_user_quiz_stats(month_number, year, total_points DESC);
