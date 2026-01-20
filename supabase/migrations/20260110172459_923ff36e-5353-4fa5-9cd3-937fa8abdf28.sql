-- Fix existing admin user who registered but role wasn't saved due to RLS
INSERT INTO public.user_roles (user_id, role)
VALUES ('0c29be13-54e7-4ce7-82bb-42ba0eacb6c0', 'admin')
ON CONFLICT (user_id, role) DO NOTHING;