
-- Create enum for roles
CREATE TYPE public.app_role AS ENUM ('cm', 'am', 'aso', 'rec', 'hq', 'admin');

-- Create clinics table with 2026 migration dates
CREATE TABLE public.clinics (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  migration_date DATE NOT NULL,
  area TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Insert all clinics with 2026 dates
INSERT INTO public.clinics (name, migration_date, area) VALUES
  ('Oddone DeS', '2026-01-12', 'DeS'),
  ('Cellini DeS', '2026-01-16', 'DeS'),
  ('Carasco DeS', '2026-01-19', 'DeS'),
  ('Rozzano DeS', '2026-01-20', 'DeS'),
  ('Manerbio DeS', '2026-01-21', 'DeS'),
  ('San Giuseppe DeS', '2026-01-23', 'DeS'),
  ('Gemelli DeS', '2026-02-02', 'DeS'),
  ('Cassano DeS', '2026-02-04', 'DeS'),
  ('Castellanza DeS', '2026-02-06', 'DeS'),
  ('Reggio DeS', '2026-02-09', 'DeS'),
  ('Portogruaro DeS', '2026-02-11', 'DeS'),
  ('Carrara NP', '2026-02-13', 'NP'),
  ('Massa NP', '2026-02-16', 'NP'),
  ('Viareggio NP', '2026-02-18', 'NP'),
  ('Sarzana NP', '2026-02-20', 'NP'),
  ('Livorno NP', '2026-03-02', 'NP'),
  ('Lucca NP', '2026-03-03', 'NP'),
  ('Pistoia NP', '2026-03-05', 'NP'),
  ('Prato NP', '2026-03-06', 'NP'),
  ('Incisa Valdarno NP', '2026-03-09', 'NP'),
  ('Santa Croce NP', '2026-03-10', 'NP'),
  ('Scandicci NP', '2026-03-12', 'NP'),
  ('Sesto Fiorentino NP', '2026-03-13', 'NP'),
  ('Firenze Gramsci NP', '2026-03-16', 'NP'),
  ('Firenze Novoli NP', '2026-03-18', 'NP'),
  ('MM Castellanza DeS', '2026-03-24', 'DeS'),
  ('Lainate DeS', '2026-03-30', 'DeS'),
  ('Murat DeS', '2026-04-01', 'DeS'),
  ('Cornaredo DeS', '2026-04-03', 'DeS'),
  ('Camozzi DeS', '2026-04-13', 'DeS'),
  ('Gessate', '2026-04-15', NULL),
  ('Buscate DeS', '2026-04-17', 'DeS'),
  ('Static DeS', '2026-04-20', 'DeS'),
  ('Arese DeS', '2026-04-22', 'DeS'),
  ('Lecco DeS', '2026-05-04', 'DeS'),
  ('Lazzate DeS', '2026-05-06', 'DeS');

-- Enable RLS on clinics
ALTER TABLE public.clinics ENABLE ROW LEVEL SECURITY;

-- Anyone authenticated can read clinics
CREATE POLICY "Anyone can read clinics"
ON public.clinics
FOR SELECT
TO authenticated
USING (true);

-- Create profiles table
CREATE TABLE public.profiles (
  id UUID NOT NULL PRIMARY KEY,
  first_name TEXT,
  last_name TEXT,
  email TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS on profiles
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- Users can read their own profile
CREATE POLICY "Users can read own profile"
ON public.profiles
FOR SELECT
TO authenticated
USING (auth.uid() = id);

-- Users can update their own profile
CREATE POLICY "Users can update own profile"
ON public.profiles
FOR UPDATE
TO authenticated
USING (auth.uid() = id);

-- Service role can insert profiles (for trigger)
CREATE POLICY "Service role can insert profiles"
ON public.profiles
FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = id);

-- Create user_roles table (separate for security)
CREATE TABLE public.user_roles (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  role public.app_role NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE (user_id, role)
);

-- Enable RLS on user_roles
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

-- Users can read their own role
CREATE POLICY "Users can read own role"
ON public.user_roles
FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

-- Create security definer function to check roles (avoids RLS recursion)
CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = _user_id
      AND role = _role
  )
$$;

-- Create function to get user role
CREATE OR REPLACE FUNCTION public.get_user_role(_user_id uuid)
RETURNS public.app_role
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT role
  FROM public.user_roles
  WHERE user_id = _user_id
  LIMIT 1
$$;

-- Admin can manage all user_roles
CREATE POLICY "Admins can manage user_roles"
ON public.user_roles
FOR ALL
TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

-- Create user_clinic_associations table
CREATE TABLE public.user_clinic_associations (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  clinic_id UUID NOT NULL REFERENCES public.clinics(id) ON DELETE CASCADE,
  is_primary BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE (user_id, clinic_id)
);

-- Enable RLS on user_clinic_associations
ALTER TABLE public.user_clinic_associations ENABLE ROW LEVEL SECURITY;

-- Users can read their own associations
CREATE POLICY "Users can read own clinic associations"
ON public.user_clinic_associations
FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

-- Admins can manage all associations
CREATE POLICY "Admins can manage clinic associations"
ON public.user_clinic_associations
FOR ALL
TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

-- Create invitation_codes table
CREATE TABLE public.invitation_codes (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  is_active BOOLEAN DEFAULT true,
  max_uses INTEGER,
  current_uses INTEGER DEFAULT 0,
  expires_at TIMESTAMP WITH TIME ZONE,
  created_by UUID,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS on invitation_codes
ALTER TABLE public.invitation_codes ENABLE ROW LEVEL SECURITY;

-- Anyone can check if a code is valid (for registration)
CREATE POLICY "Anyone can check codes"
ON public.invitation_codes
FOR SELECT
USING (true);

-- Only admins can manage invitation codes
CREATE POLICY "Admins can manage invitation codes"
ON public.invitation_codes
FOR ALL
TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

-- Insert initial invitation code
INSERT INTO public.invitation_codes (code, is_active, max_uses, current_uses)
VALUES ('PRIMOUP2026', true, NULL, 0);

-- Create email_schedules table (prepared for Resend)
CREATE TABLE public.email_schedules (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  clinic_id UUID REFERENCES public.clinics(id) ON DELETE SET NULL,
  email_type TEXT NOT NULL,
  scheduled_at TIMESTAMP WITH TIME ZONE NOT NULL,
  sent BOOLEAN DEFAULT false,
  sent_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS on email_schedules
ALTER TABLE public.email_schedules ENABLE ROW LEVEL SECURITY;

-- Users can read their own email schedules
CREATE POLICY "Users can read own email schedules"
ON public.email_schedules
FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

-- Admins can manage all email schedules
CREATE POLICY "Admins can manage email schedules"
ON public.email_schedules
FOR ALL
TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

-- Create trigger function to handle new user registration
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, first_name, last_name, email)
  VALUES (
    NEW.id,
    NEW.raw_user_meta_data ->> 'first_name',
    NEW.raw_user_meta_data ->> 'last_name',
    NEW.email
  );
  RETURN NEW;
END;
$$;

-- Create trigger on auth.users
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Create function to check if user is admin or HQ
CREATE OR REPLACE FUNCTION public.is_admin_or_hq(_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = _user_id
      AND role IN ('admin', 'hq')
  )
$$;

-- Admins and HQ can read all profiles
CREATE POLICY "Admins and HQ can read all profiles"
ON public.profiles
FOR SELECT
TO authenticated
USING (public.is_admin_or_hq(auth.uid()));

-- Admins and HQ can read all clinic associations  
CREATE POLICY "Admins and HQ can read all clinic associations"
ON public.user_clinic_associations
FOR SELECT
TO authenticated
USING (public.is_admin_or_hq(auth.uid()));
