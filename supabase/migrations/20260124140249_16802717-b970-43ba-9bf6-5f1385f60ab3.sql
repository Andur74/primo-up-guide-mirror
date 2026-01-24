-- Add automation columns to egoless_monthly_themes
ALTER TABLE public.egoless_monthly_themes
ADD COLUMN IF NOT EXISTS ai_prompt TEXT,
ADD COLUMN IF NOT EXISTS quiz_day_of_week INTEGER DEFAULT 1,
ADD COLUMN IF NOT EXISTS quiz_duration_days INTEGER DEFAULT 3,
ADD COLUMN IF NOT EXISTS quiz_time_limit_minutes INTEGER DEFAULT 10,
ADD COLUMN IF NOT EXISTS quiz_auto_generation BOOLEAN DEFAULT false;

-- Add comment for documentation
COMMENT ON COLUMN public.egoless_monthly_themes.ai_prompt IS 'Custom AI prompt for generating quiz questions';
COMMENT ON COLUMN public.egoless_monthly_themes.quiz_day_of_week IS 'Day of week for quiz start (0=Sunday, 1=Monday, etc)';
COMMENT ON COLUMN public.egoless_monthly_themes.quiz_duration_days IS 'Number of days the quiz remains active';
COMMENT ON COLUMN public.egoless_monthly_themes.quiz_time_limit_minutes IS 'Time limit in minutes for completing the quiz';
COMMENT ON COLUMN public.egoless_monthly_themes.quiz_auto_generation IS 'Whether to auto-generate quizzes for this theme';