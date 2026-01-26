-- Create pdf_chunks table for storing indexed PDF content
CREATE TABLE public.pdf_chunks (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    theme_id UUID NOT NULL REFERENCES public.egoless_monthly_themes(id) ON DELETE CASCADE,
    pdf_path TEXT NOT NULL,
    page_number INTEGER NOT NULL,
    text_content TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Create index for efficient theme-based queries
CREATE INDEX idx_pdf_chunks_theme_id ON public.pdf_chunks(theme_id);

-- Create index for full-text search (useful for keyword matching)
CREATE INDEX idx_pdf_chunks_text_search ON public.pdf_chunks USING GIN(to_tsvector('italian', text_content));

-- Enable RLS
ALTER TABLE public.pdf_chunks ENABLE ROW LEVEL SECURITY;

-- Policy: Authenticated users can read all chunks
CREATE POLICY "Authenticated users can read pdf_chunks"
ON public.pdf_chunks
FOR SELECT
TO authenticated
USING (true);

-- Note: INSERT/UPDATE/DELETE are only allowed via service_role (edge functions)
-- No policy needed for those as service_role bypasses RLS

-- Add comment for documentation
COMMENT ON TABLE public.pdf_chunks IS 'Stores extracted text from PDF documents page by page for semantic AI search';