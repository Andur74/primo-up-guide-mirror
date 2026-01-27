-- Add simulator_points column to track points from simulator sessions
ALTER TABLE public.egoless_user_quiz_stats 
ADD COLUMN IF NOT EXISTS simulator_points integer DEFAULT 0;

-- Create RPC function to increment simulator points
CREATE OR REPLACE FUNCTION public.increment_simulator_points(
  p_user_id uuid,
  p_points integer DEFAULT 15,
  p_month integer DEFAULT NULL,
  p_year integer DEFAULT 2026
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_month integer;
BEGIN
  -- Use current month if not provided
  v_month := COALESCE(p_month, EXTRACT(MONTH FROM now())::integer);
  
  -- Insert or update the stats record
  INSERT INTO public.egoless_user_quiz_stats (
    user_id, 
    month_number, 
    year, 
    simulator_points,
    total_points,
    quizzes_completed,
    current_status
  )
  VALUES (
    p_user_id, 
    v_month, 
    p_year, 
    p_points,
    p_points,
    0,
    'Egoless Junior'
  )
  ON CONFLICT (user_id, month_number, year) 
  DO UPDATE SET 
    simulator_points = COALESCE(egoless_user_quiz_stats.simulator_points, 0) + p_points,
    total_points = COALESCE(egoless_user_quiz_stats.total_points, 0) + p_points,
    updated_at = now();
    
  -- Update status based on new total
  UPDATE public.egoless_user_quiz_stats
  SET current_status = CASE
    WHEN total_points >= 700 THEN 'Egoless Master'
    WHEN total_points >= 400 THEN 'Egoless Pro'
    WHEN total_points >= 150 THEN 'Egoless Rising'
    ELSE 'Egoless Junior'
  END
  WHERE user_id = p_user_id 
    AND month_number = v_month 
    AND year = p_year;
END;
$$;

-- Update existing trigger function to use new thresholds
CREATE OR REPLACE FUNCTION public.update_quiz_stats_status()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  NEW.current_status := CASE
    WHEN NEW.total_points >= 700 THEN 'Egoless Master'
    WHEN NEW.total_points >= 400 THEN 'Egoless Pro'
    WHEN NEW.total_points >= 150 THEN 'Egoless Rising'
    ELSE 'Egoless Junior'
  END;
  RETURN NEW;
END;
$$;

-- Create trigger if not exists
DROP TRIGGER IF EXISTS update_quiz_stats_status_trigger ON public.egoless_user_quiz_stats;
CREATE TRIGGER update_quiz_stats_status_trigger
  BEFORE INSERT OR UPDATE OF total_points ON public.egoless_user_quiz_stats
  FOR EACH ROW
  EXECUTE FUNCTION public.update_quiz_stats_status();