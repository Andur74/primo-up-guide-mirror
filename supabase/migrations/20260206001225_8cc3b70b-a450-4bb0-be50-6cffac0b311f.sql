
-- Return CM profiles for a set of clinic IDs (for AM dashboard)
-- Uses SECURITY DEFINER to bypass RLS restrictions
CREATE OR REPLACE FUNCTION public.get_clinic_cms(p_clinic_ids uuid[])
RETURNS TABLE(
  clinic_id uuid,
  cm_user_id uuid,
  first_name text,
  last_name text
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT DISTINCT ON (uca.clinic_id)
    uca.clinic_id,
    p.id AS cm_user_id,
    p.first_name,
    p.last_name
  FROM public.user_clinic_associations uca
  JOIN public.user_roles ur
    ON ur.user_id = uca.user_id
   AND ur.role = 'cm'
  JOIN public.profiles p
    ON p.id = uca.user_id
  WHERE uca.clinic_id = ANY(p_clinic_ids)
  ORDER BY uca.clinic_id, COALESCE(uca.is_primary, false) DESC;
$$;

-- Lock down execution
REVOKE ALL ON FUNCTION public.get_clinic_cms(uuid[]) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_clinic_cms(uuid[]) TO authenticated;
