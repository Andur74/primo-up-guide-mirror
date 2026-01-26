-- Create table for course PDF chunks (similar to pdf_chunks for themes)
CREATE TABLE public.course_pdf_chunks (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  course_id UUID NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
  pdf_path TEXT NOT NULL,
  page_number INTEGER NOT NULL,
  text_content TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create index for full-text search with Italian config
CREATE INDEX course_pdf_chunks_text_search_idx ON public.course_pdf_chunks 
  USING gin(to_tsvector('italian', text_content));

-- Create index for course_id lookup
CREATE INDEX course_pdf_chunks_course_id_idx ON public.course_pdf_chunks(course_id);

-- Enable RLS
ALTER TABLE public.course_pdf_chunks ENABLE ROW LEVEL SECURITY;

-- Allow all authenticated users to read chunks
CREATE POLICY "Authenticated users can read course PDF chunks"
  ON public.course_pdf_chunks
  FOR SELECT
  TO authenticated
  USING (true);

-- Only admins can insert/update/delete
CREATE POLICY "Admins can manage course PDF chunks"
  ON public.course_pdf_chunks
  FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.user_roles
      WHERE user_id = auth.uid() AND role IN ('admin', 'hq')
    )
  );