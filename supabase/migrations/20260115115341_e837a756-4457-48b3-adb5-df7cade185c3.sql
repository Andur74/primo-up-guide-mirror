-- Add column to track temporary password and force password change
ALTER TABLE public.profiles 
ADD COLUMN IF NOT EXISTS must_change_password boolean DEFAULT false;

-- Add comment for clarity
COMMENT ON COLUMN public.profiles.must_change_password IS 'True if user logged in with temporary password and must change it';