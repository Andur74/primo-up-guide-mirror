-- Add prize columns to egoless_simulator_contests
ALTER TABLE public.egoless_simulator_contests
ADD COLUMN IF NOT EXISTS prize_1st TEXT DEFAULT NULL,
ADD COLUMN IF NOT EXISTS prize_2nd TEXT DEFAULT NULL,
ADD COLUMN IF NOT EXISTS prize_3rd TEXT DEFAULT NULL;

-- Create table for quiz monthly prizes
CREATE TABLE IF NOT EXISTS public.egoless_quiz_monthly_prizes (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  month_number INTEGER NOT NULL CHECK (month_number >= 1 AND month_number <= 12),
  year INTEGER NOT NULL DEFAULT 2026,
  prize_1st TEXT DEFAULT NULL,
  prize_2nd TEXT DEFAULT NULL,
  prize_3rd TEXT DEFAULT NULL,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  CONSTRAINT egoless_quiz_monthly_prizes_unique_month_year UNIQUE (month_number, year)
);

-- Enable RLS
ALTER TABLE public.egoless_quiz_monthly_prizes ENABLE ROW LEVEL SECURITY;

-- RLS: Anyone can read prizes (for displaying in banners)
CREATE POLICY "Anyone can read quiz monthly prizes" 
ON public.egoless_quiz_monthly_prizes 
FOR SELECT 
USING (true);

-- RLS: Only admins can manage prizes
CREATE POLICY "Admins can manage quiz monthly prizes" 
ON public.egoless_quiz_monthly_prizes 
FOR ALL 
USING (has_role(auth.uid(), 'admin'::app_role));

-- Trigger for updated_at
CREATE TRIGGER update_egoless_quiz_monthly_prizes_updated_at
BEFORE UPDATE ON public.egoless_quiz_monthly_prizes
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();