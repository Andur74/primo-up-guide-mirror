-- ================================================
-- MIGRATION: Engagement System (Streaks + Activity Feed)
-- ================================================

-- 1. Daily Streaks Table
CREATE TABLE public.user_daily_streaks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  current_streak INTEGER DEFAULT 0,
  longest_streak INTEGER DEFAULT 0,
  last_activity_date DATE,
  streak_started_at DATE,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(user_id)
);

-- Enable RLS
ALTER TABLE public.user_daily_streaks ENABLE ROW LEVEL SECURITY;

-- RLS Policies for streaks
CREATE POLICY "Users can view own streak"
  ON public.user_daily_streaks FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own streak"
  ON public.user_daily_streaks FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own streak"
  ON public.user_daily_streaks FOR UPDATE
  USING (auth.uid() = user_id);

-- 2. Activity Feed Table
CREATE TABLE public.user_activity_feed (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  event_type TEXT NOT NULL, -- 'quiz_completed', 'rank_change', 'simulator_ok', 'streak_milestone', 'level_up'
  event_data JSONB DEFAULT '{}'::jsonb,
  visibility TEXT DEFAULT 'company', -- 'group' | 'company' | 'public'
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.user_activity_feed ENABLE ROW LEVEL SECURITY;

-- Index for quick queries
CREATE INDEX idx_activity_feed_created ON public.user_activity_feed(created_at DESC);
CREATE INDEX idx_activity_feed_event_type ON public.user_activity_feed(event_type);

-- RLS: All authenticated users can read company-wide activities
CREATE POLICY "Users can view company activities"
  ON public.user_activity_feed FOR SELECT
  USING (auth.uid() IS NOT NULL AND visibility = 'company');

-- System/triggers can insert (via service role)
CREATE POLICY "System can insert activities"
  ON public.user_activity_feed FOR INSERT
  WITH CHECK (true);

-- 3. Function: Log quiz completion to activity feed
CREATE OR REPLACE FUNCTION public.log_quiz_completion()
RETURNS TRIGGER AS $$
DECLARE
  user_name TEXT;
  quiz_title TEXT;
BEGIN
  -- Only trigger when quiz is completed (completed_at changes from NULL to a value)
  IF NEW.completed_at IS NOT NULL AND OLD.completed_at IS NULL THEN
    -- Get user name
    SELECT CONCAT(first_name, ' ', LEFT(last_name, 1), '.') INTO user_name
    FROM public.profiles WHERE id = NEW.user_id;
    
    -- Get quiz title
    SELECT title INTO quiz_title
    FROM public.egoless_quizzes WHERE id = NEW.quiz_id;
    
    INSERT INTO public.user_activity_feed (user_id, event_type, event_data, visibility)
    VALUES (
      NEW.user_id, 
      'quiz_completed',
      jsonb_build_object(
        'score', NEW.score, 
        'max_score', NEW.max_score,
        'quiz_id', NEW.quiz_id,
        'quiz_title', quiz_title,
        'user_name', user_name
      ),
      'company'
    );
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- 4. Trigger for quiz completion
CREATE TRIGGER on_quiz_completion
  AFTER UPDATE ON public.egoless_quiz_attempts
  FOR EACH ROW
  EXECUTE FUNCTION public.log_quiz_completion();

-- 5. Function: Log simulator completion
CREATE OR REPLACE FUNCTION public.log_simulator_completion()
RETURNS TRIGGER AS $$
DECLARE
  user_name TEXT;
BEGIN
  -- Only trigger when session is completed with outcome
  IF NEW.outcome IS NOT NULL AND OLD.outcome IS NULL THEN
    -- Get user name
    SELECT CONCAT(first_name, ' ', LEFT(last_name, 1), '.') INTO user_name
    FROM public.profiles WHERE id = NEW.user_id;
    
    INSERT INTO public.user_activity_feed (user_id, event_type, event_data, visibility)
    VALUES (
      NEW.user_id, 
      CASE WHEN NEW.outcome = 'ok' THEN 'simulator_ok' ELSE 'simulator_ko' END,
      jsonb_build_object(
        'outcome', NEW.outcome,
        'user_name', user_name
      ),
      'company'
    );
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- 6. Trigger for simulator completion
CREATE TRIGGER on_simulator_completion
  AFTER UPDATE ON public.egoless_simulator_sessions
  FOR EACH ROW
  EXECUTE FUNCTION public.log_simulator_completion();

-- 7. Function: Update daily streak
CREATE OR REPLACE FUNCTION public.update_user_streak(p_user_id UUID)
RETURNS void AS $$
DECLARE
  today DATE := CURRENT_DATE;
  yesterday DATE := CURRENT_DATE - INTERVAL '1 day';
  existing_streak RECORD;
BEGIN
  SELECT * INTO existing_streak 
  FROM public.user_daily_streaks 
  WHERE user_id = p_user_id;
  
  IF NOT FOUND THEN
    -- First activity ever
    INSERT INTO public.user_daily_streaks (user_id, current_streak, longest_streak, last_activity_date, streak_started_at)
    VALUES (p_user_id, 1, 1, today, today);
  ELSIF existing_streak.last_activity_date = today THEN
    -- Already logged today, do nothing
    NULL;
  ELSIF existing_streak.last_activity_date = yesterday THEN
    -- Consecutive day
    UPDATE public.user_daily_streaks
    SET current_streak = current_streak + 1,
        longest_streak = GREATEST(longest_streak, current_streak + 1),
        last_activity_date = today,
        updated_at = now()
    WHERE user_id = p_user_id;
  ELSE
    -- Streak broken, reset
    UPDATE public.user_daily_streaks
    SET current_streak = 1,
        last_activity_date = today,
        streak_started_at = today,
        updated_at = now()
    WHERE user_id = p_user_id;
  END IF;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- 8. Enable realtime for activity feed
ALTER PUBLICATION supabase_realtime ADD TABLE public.user_activity_feed;