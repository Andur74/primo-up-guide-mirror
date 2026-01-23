-- Add author_id to posts table to track who created the post
ALTER TABLE public.posts 
ADD COLUMN author_id UUID REFERENCES auth.users(id);

-- Index for faster queries
CREATE INDEX idx_posts_author ON public.posts(author_id);

-- Drop existing policies and create new ones for admin and tutor
DROP POLICY IF EXISTS "Chiunque puo inserire post" ON public.posts;
CREATE POLICY "Admin e Tutor possono inserire post" ON public.posts 
  FOR INSERT TO authenticated 
  WITH CHECK (
    public.has_role(auth.uid(), 'admin') OR 
    public.has_role(auth.uid(), 'tutor')
  );

DROP POLICY IF EXISTS "Chiunque puo modificare post" ON public.posts;
-- Admins can update any post, tutors can only update their own and cannot pin
CREATE POLICY "Gestione modifica post" ON public.posts 
  FOR UPDATE TO authenticated
  USING (
    public.has_role(auth.uid(), 'admin') OR 
    (author_id = auth.uid() AND public.has_role(auth.uid(), 'tutor'))
  )
  WITH CHECK (
    public.has_role(auth.uid(), 'admin') OR 
    (author_id = auth.uid() AND public.has_role(auth.uid(), 'tutor'))
  );

DROP POLICY IF EXISTS "Chiunque puo eliminare post" ON public.posts;
-- Admins can delete any post, tutors can delete their own
CREATE POLICY "Gestione eliminazione post" ON public.posts 
  FOR DELETE TO authenticated
  USING (
    public.has_role(auth.uid(), 'admin') OR 
    (author_id = auth.uid() AND public.has_role(auth.uid(), 'tutor'))
  );

-- Create function to get all user IDs belonging to a group's clinics
CREATE OR REPLACE FUNCTION public.get_group_user_ids(p_group_id UUID)
RETURNS UUID[]
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT ARRAY_AGG(DISTINCT uca.user_id)
  FROM egoless_group_clinics egc
  JOIN user_clinic_associations uca ON egc.clinic_id = uca.clinic_id
  WHERE egc.group_id = p_group_id;
$$;

-- Create function to check if user is tutor of a specific group
CREATE OR REPLACE FUNCTION public.is_tutor_of_group(p_user_id UUID, p_group_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM egoless_groups
    WHERE id = p_group_id AND tutor_id = p_user_id
  );
$$;