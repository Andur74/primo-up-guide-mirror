
-- Return CM profiles for clinics in a given group, with perimeter checks.
CREATE OR REPLACE FUNCTION public.get_group_clinic_cms(p_group_id uuid)
RETURNS TABLE(
  clinic_id uuid,
  cm_user_id uuid,
  first_name text,
  last_name text,
  email text
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $$
  WITH allowed AS (
    SELECT 1 AS ok
    WHERE
      public.is_admin_or_hq(auth.uid())
      OR public.is_tutor_of_group(auth.uid(), p_group_id)
      OR EXISTS (
        SELECT 1
        FROM public.user_clinic_associations uca
        JOIN public.egoless_group_clinics egc
          ON egc.clinic_id = uca.clinic_id
        WHERE uca.user_id = auth.uid()
          AND egc.group_id = p_group_id
      )
  )
  SELECT DISTINCT ON (egc.clinic_id)
    egc.clinic_id,
    p.id AS cm_user_id,
    p.first_name,
    p.last_name,
    p.email
  FROM public.egoless_group_clinics egc
  JOIN public.user_clinic_associations uca
    ON uca.clinic_id = egc.clinic_id
  JOIN public.user_roles ur
    ON ur.user_id = uca.user_id
   AND ur.role = 'cm'
  JOIN public.profiles p
    ON p.id = uca.user_id
  WHERE egc.group_id = p_group_id
    AND EXISTS (SELECT 1 FROM allowed)
  ORDER BY egc.clinic_id, COALESCE(uca.is_primary, false) DESC;
$$;

-- Lock down execution
REVOKE ALL ON FUNCTION public.get_group_clinic_cms(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_group_clinic_cms(uuid) TO authenticated;
