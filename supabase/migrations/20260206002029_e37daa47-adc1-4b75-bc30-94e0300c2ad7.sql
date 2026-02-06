-- Drop the problematic SECURITY DEFINER view
DROP VIEW IF EXISTS public.course_click_counts;

-- Create a SECURITY DEFINER function instead (safer pattern)
CREATE OR REPLACE FUNCTION public.get_course_click_counts()
RETURNS TABLE(
  course_id uuid,
  total_clicks bigint,
  unique_clicks bigint
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT 
    course_id,
    COUNT(*) as total_clicks,
    COUNT(DISTINCT COALESCE(user_id::text, device_id)) as unique_clicks
  FROM public.course_clicks
  GROUP BY course_id;
$$;

-- Lock down execution to authenticated users only
REVOKE ALL ON FUNCTION public.get_course_click_counts() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_course_click_counts() TO authenticated;