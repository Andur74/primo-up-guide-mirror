-- Create courses table for external Rise 360 courses
CREATE TABLE public.courses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  description TEXT,
  url TEXT NOT NULL,
  thumbnail_url TEXT,
  category TEXT DEFAULT 'Formazione Base',
  sort_order INTEGER DEFAULT 0,
  is_published BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.courses ENABLE ROW LEVEL SECURITY;

-- Policy: Authenticated users can read published courses
CREATE POLICY "Authenticated users can read published courses"
  ON public.courses
  FOR SELECT
  TO authenticated
  USING (is_published = true);

-- Policy: Admins can manage all courses
CREATE POLICY "Admins can manage courses"
  ON public.courses
  FOR ALL
  USING (has_role(auth.uid(), 'admin'::app_role));

-- Insert the first course
INSERT INTO public.courses (title, url, description, category, sort_order)
VALUES (
  'Primo Up per CM e REC',
  'https://share.articulate.com/z9YYA6C9ItmCpMQic97Qk',
  'Corso introduttivo a Primo Up per Clinic Manager e Receptionist',
  'Formazione Base',
  1
);