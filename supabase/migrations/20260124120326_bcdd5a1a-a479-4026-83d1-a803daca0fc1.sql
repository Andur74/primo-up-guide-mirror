-- Fix RLS: allow admin/hq to read ANY user's clinic associations (for "View As" feature)
DROP POLICY IF EXISTS "Admins and HQ can read all clinic associations" ON public.user_clinic_associations;

CREATE POLICY "Admins and HQ can read all clinic associations"
  ON public.user_clinic_associations
  FOR SELECT
  USING (
    is_admin_or_hq(auth.uid())
    OR auth.uid() = user_id
  );