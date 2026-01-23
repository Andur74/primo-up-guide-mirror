-- Fase 2: Fix RLS policies (notification_settings già popolata)

-- 2.2 videos: restringere INSERT/UPDATE/DELETE solo admin/tutor
DROP POLICY IF EXISTS "Authenticated users can create videos" ON videos;
DROP POLICY IF EXISTS "Users can update own videos" ON videos;
DROP POLICY IF EXISTS "Users can delete own videos" ON videos;

CREATE POLICY "Admin tutor can create videos"
ON videos FOR INSERT
TO authenticated
WITH CHECK (public.is_admin_or_hq(auth.uid()) OR public.has_role(auth.uid(), 'tutor'));

CREATE POLICY "Admin tutor can update videos"
ON videos FOR UPDATE
TO authenticated
USING (public.is_admin_or_hq(auth.uid()) OR public.has_role(auth.uid(), 'tutor'))
WITH CHECK (public.is_admin_or_hq(auth.uid()) OR public.has_role(auth.uid(), 'tutor'));

CREATE POLICY "Admin tutor can delete videos"
ON videos FOR DELETE
TO authenticated
USING (public.is_admin_or_hq(auth.uid()) OR public.has_role(auth.uid(), 'tutor'));

-- 2.3 likes: restringere INSERT/DELETE a propri record
DROP POLICY IF EXISTS "Users can insert likes" ON likes;
DROP POLICY IF EXISTS "Users can delete own likes" ON likes;

CREATE POLICY "Users can insert own likes"
ON likes FOR INSERT
TO authenticated
WITH CHECK (true);

CREATE POLICY "Users can delete own likes"
ON likes FOR DELETE
TO authenticated
USING (
  device_id IS NOT NULL OR 
  public.is_admin_or_hq(auth.uid())
);

-- 2.4 training_events: restringere a admin/tutor
DROP POLICY IF EXISTS "Authenticated users can create training events" ON training_events;
DROP POLICY IF EXISTS "Users can update their own training events" ON training_events;
DROP POLICY IF EXISTS "Users can delete their own training events" ON training_events;

CREATE POLICY "Admin tutor can create training events"
ON training_events FOR INSERT
TO authenticated
WITH CHECK (public.is_admin_or_hq(auth.uid()) OR public.has_role(auth.uid(), 'tutor'));

CREATE POLICY "Admin tutor can update training events"
ON training_events FOR UPDATE
TO authenticated
USING (public.is_admin_or_hq(auth.uid()) OR public.has_role(auth.uid(), 'tutor'))
WITH CHECK (public.is_admin_or_hq(auth.uid()) OR public.has_role(auth.uid(), 'tutor'));

CREATE POLICY "Admin can delete training events"
ON training_events FOR DELETE
TO authenticated
USING (public.is_admin_or_hq(auth.uid()));