-- Add column for PDF file path in monthly themes
ALTER TABLE public.egoless_monthly_themes 
ADD COLUMN IF NOT EXISTS pdf_path TEXT;

-- Create storage bucket for theme materials
INSERT INTO storage.buckets (id, name, public)
VALUES ('theme-materials', 'theme-materials', true)
ON CONFLICT (id) DO NOTHING;

-- Allow authenticated users to upload theme materials
CREATE POLICY "Admins can upload theme materials"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'theme-materials' 
  AND public.is_admin_or_hq(auth.uid())
);

-- Allow public read access to theme materials
CREATE POLICY "Theme materials are publicly readable"
ON storage.objects FOR SELECT
TO public
USING (bucket_id = 'theme-materials');

-- Allow admins to delete theme materials
CREATE POLICY "Admins can delete theme materials"
ON storage.objects FOR DELETE
TO authenticated
USING (
  bucket_id = 'theme-materials' 
  AND public.is_admin_or_hq(auth.uid())
);