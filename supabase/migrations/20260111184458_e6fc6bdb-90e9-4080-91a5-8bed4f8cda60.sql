-- Add new columns to profiles for Primo Up credentials management
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS fiscal_code TEXT;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS has_primoup_credentials BOOLEAN DEFAULT false;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS primoup_username TEXT;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS primoup_password TEXT;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS credentials_status TEXT DEFAULT 'not_needed';
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS welcome_email_sent_at TIMESTAMPTZ;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS activation_confirmed_at TIMESTAMPTZ;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS activation_confirmed_by UUID;

-- Add unique constraint on primoup_username to detect conflicts
CREATE UNIQUE INDEX IF NOT EXISTS idx_profiles_primoup_username ON public.profiles(primoup_username) WHERE primoup_username IS NOT NULL;

-- Add check constraint for credentials_status valid values
ALTER TABLE public.profiles DROP CONSTRAINT IF EXISTS check_credentials_status;
ALTER TABLE public.profiles ADD CONSTRAINT check_credentials_status 
  CHECK (credentials_status IN ('not_needed', 'pending_generation', 'conflict', 'email_sent', 'activated'));

-- Add comment for documentation
COMMENT ON COLUMN public.profiles.credentials_status IS 'Status of Primo Up credentials: not_needed, pending_generation, conflict, email_sent, activated';
COMMENT ON COLUMN public.profiles.primoup_password IS 'Temporary generated password - user should change after first login';