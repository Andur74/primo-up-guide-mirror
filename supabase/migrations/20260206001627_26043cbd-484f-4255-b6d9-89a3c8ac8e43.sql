-- Create table to track course clicks
CREATE TABLE public.course_clicks (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  course_id UUID NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  device_id TEXT,
  clicked_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create index for efficient counting
CREATE INDEX idx_course_clicks_course_id ON public.course_clicks(course_id);
CREATE INDEX idx_course_clicks_clicked_at ON public.course_clicks(clicked_at);

-- Enable RLS
ALTER TABLE public.course_clicks ENABLE ROW LEVEL SECURITY;

-- Allow authenticated users to insert their own clicks
CREATE POLICY "Users can record their clicks"
ON public.course_clicks
FOR INSERT
WITH CHECK (auth.uid() = user_id OR user_id IS NULL);

-- Allow admins to view all clicks
CREATE POLICY "Admins can view all clicks"
ON public.course_clicks
FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = auth.uid() AND role IN ('admin', 'hq')
  )
);

-- Create a view for click counts per course
CREATE OR REPLACE VIEW public.course_click_counts AS
SELECT 
  course_id,
  COUNT(*) as total_clicks,
  COUNT(DISTINCT COALESCE(user_id::text, device_id)) as unique_clicks
FROM public.course_clicks
GROUP BY course_id;