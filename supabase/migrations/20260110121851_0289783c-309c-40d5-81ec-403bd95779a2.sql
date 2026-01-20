-- Create training_events table for pre-migration training sessions
CREATE TABLE public.training_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_date DATE NOT NULL,
  event_type TEXT NOT NULL CHECK (event_type IN ('aula', 'clinica')),
  start_time TIME NOT NULL,
  end_time TIME NOT NULL,
  location TEXT NOT NULL,
  trainer TEXT NOT NULL,
  participants TEXT[] NOT NULL DEFAULT '{}',
  clinic_name TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Enable Row Level Security
ALTER TABLE public.training_events ENABLE ROW LEVEL SECURITY;

-- RLS policies: everyone can read, admin operations allowed
CREATE POLICY "Anyone can read training events" 
ON public.training_events 
FOR SELECT 
USING (true);

CREATE POLICY "Anyone can insert training events" 
ON public.training_events 
FOR INSERT 
WITH CHECK (true);

CREATE POLICY "Anyone can update training events" 
ON public.training_events 
FOR UPDATE 
USING (true);

CREATE POLICY "Anyone can delete training events" 
ON public.training_events 
FOR DELETE 
USING (true);