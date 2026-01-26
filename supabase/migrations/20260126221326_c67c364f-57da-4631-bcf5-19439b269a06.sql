-- Create storage bucket for course files
INSERT INTO storage.buckets (id, name, public)
VALUES ('courses', 'courses', true)
ON CONFLICT (id) DO NOTHING;

-- Allow authenticated users to read course files
CREATE POLICY "Anyone can view course files"
ON storage.objects FOR SELECT
USING (bucket_id = 'courses');

-- Allow admins to upload course files
CREATE POLICY "Admins can upload course files"
ON storage.objects FOR INSERT
WITH CHECK (
  bucket_id = 'courses' 
  AND EXISTS (
    SELECT 1 FROM public.user_roles 
    WHERE user_id = auth.uid() 
    AND role = 'admin'
  )
);

-- Allow admins to update course files
CREATE POLICY "Admins can update course files"
ON storage.objects FOR UPDATE
USING (
  bucket_id = 'courses' 
  AND EXISTS (
    SELECT 1 FROM public.user_roles 
    WHERE user_id = auth.uid() 
    AND role = 'admin'
  )
);

-- Allow admins to delete course files
CREATE POLICY "Admins can delete course files"
ON storage.objects FOR DELETE
USING (
  bucket_id = 'courses' 
  AND EXISTS (
    SELECT 1 FROM public.user_roles 
    WHERE user_id = auth.uid() 
    AND role = 'admin'
  )
);