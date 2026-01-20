-- Allow public read access to clinics table (needed for registration clinic selection)
-- This creates a permissive policy for anonymous and authenticated users
DROP POLICY IF EXISTS "Anyone can read clinics" ON public.clinics;
DROP POLICY IF EXISTS "Public can read clinics" ON public.clinics;

CREATE POLICY "Public can read clinics"
ON public.clinics
FOR SELECT
TO anon, authenticated
USING (true);