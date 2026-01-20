
-- Drop existing foreign keys that reference auth.users
ALTER TABLE public.internal_messages
DROP CONSTRAINT IF EXISTS internal_messages_sender_id_fkey;

ALTER TABLE public.internal_messages
DROP CONSTRAINT IF EXISTS internal_messages_recipient_id_fkey;

-- Add foreign key relationships to profiles instead
ALTER TABLE public.internal_messages
ADD CONSTRAINT internal_messages_sender_id_fkey 
FOREIGN KEY (sender_id) REFERENCES public.profiles(id) ON DELETE CASCADE;

ALTER TABLE public.internal_messages
ADD CONSTRAINT internal_messages_recipient_id_fkey 
FOREIGN KEY (recipient_id) REFERENCES public.profiles(id) ON DELETE CASCADE;

-- Create a function to get basic profile info for messaging (security definer to bypass RLS)
CREATE OR REPLACE FUNCTION public.get_profiles_for_messaging()
RETURNS TABLE (
  id uuid,
  first_name text,
  last_name text,
  email text
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT id, first_name, last_name, email
  FROM public.profiles
  ORDER BY first_name, last_name;
$$;

-- Grant execute permission to authenticated users
GRANT EXECUTE ON FUNCTION public.get_profiles_for_messaging() TO authenticated;

-- Create a policy to allow authenticated users to read basic profile info for messaging purposes
CREATE POLICY "Authenticated users can read profiles for messaging"
ON public.profiles
FOR SELECT
USING (auth.uid() IS NOT NULL);
