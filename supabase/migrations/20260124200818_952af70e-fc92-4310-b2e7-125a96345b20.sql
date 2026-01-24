
-- Update the function to exclude AM, admin, and HQ users from roleplay notifications
-- Only Clinic Managers should receive roleplay surveys and invitations

CREATE OR REPLACE FUNCTION public.get_group_user_emails(p_group_id uuid)
 RETURNS TABLE(user_id uuid, email text, first_name text)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  RETURN QUERY
  SELECT DISTINCT p.id, p.email, p.first_name
  FROM profiles p
  JOIN user_clinic_associations uca ON p.id = uca.user_id
  JOIN egoless_group_clinics egc ON uca.clinic_id = egc.clinic_id
  WHERE egc.group_id = p_group_id
  AND p.email IS NOT NULL
  -- Exclude AM, admin, and HQ users - only include clinic managers
  AND NOT EXISTS (
    SELECT 1 FROM user_roles ur 
    WHERE ur.user_id = p.id 
    AND ur.role IN ('am', 'admin', 'hq')
  );
END;
$function$;

-- Also update get_group_user_ids to be consistent
CREATE OR REPLACE FUNCTION public.get_group_user_ids(p_group_id uuid)
 RETURNS uuid[]
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT ARRAY_AGG(DISTINCT uca.user_id)
  FROM egoless_group_clinics egc
  JOIN user_clinic_associations uca ON egc.clinic_id = uca.clinic_id
  -- Exclude AM, admin, and HQ users - only include clinic managers
  WHERE egc.group_id = p_group_id
  AND NOT EXISTS (
    SELECT 1 FROM user_roles ur 
    WHERE ur.user_id = uca.user_id 
    AND ur.role IN ('am', 'admin', 'hq')
  );
$function$;
