-- Create table for quiz scheduling
CREATE TABLE public.egoless_quiz_schedule (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  theme_id UUID NOT NULL REFERENCES public.egoless_monthly_themes(id) ON DELETE CASCADE,
  month_number INTEGER NOT NULL,
  year INTEGER NOT NULL DEFAULT EXTRACT(YEAR FROM now()),
  week_number INTEGER NOT NULL,
  scheduled_start TIMESTAMP WITH TIME ZONE NOT NULL,
  scheduled_end TIMESTAMP WITH TIME ZONE NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  quiz_id UUID REFERENCES public.egoless_quizzes(id) ON DELETE SET NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  UNIQUE(theme_id, month_number, year, week_number)
);

-- Enable RLS
ALTER TABLE public.egoless_quiz_schedule ENABLE ROW LEVEL SECURITY;

-- Admin/HQ can manage schedules
CREATE POLICY "Admin and HQ can manage quiz schedules"
  ON public.egoless_quiz_schedule
  FOR ALL
  USING (public.is_admin_or_hq(auth.uid()));

-- All authenticated users can view schedules
CREATE POLICY "Authenticated users can view quiz schedules"
  ON public.egoless_quiz_schedule
  FOR SELECT
  USING (auth.uid() IS NOT NULL);

-- Add trigger for updated_at
CREATE TRIGGER update_egoless_quiz_schedule_updated_at
  BEFORE UPDATE ON public.egoless_quiz_schedule
  FOR EACH ROW
  EXECUTE FUNCTION public.update_egoless_updated_at();

-- Add index for efficient queries
CREATE INDEX idx_quiz_schedule_theme_month ON public.egoless_quiz_schedule(theme_id, month_number, year);
CREATE INDEX idx_quiz_schedule_status ON public.egoless_quiz_schedule(status);