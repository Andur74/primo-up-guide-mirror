-- Create notification_settings table for admin configuration
CREATE TABLE public.notification_settings (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  event_type TEXT NOT NULL UNIQUE,
  is_automatic BOOLEAN DEFAULT false,
  title_template TEXT NOT NULL,
  body_template TEXT NOT NULL,
  icon_url TEXT DEFAULT '/pwa-192x192.png',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_by UUID REFERENCES auth.users(id)
);

-- Enable RLS
ALTER TABLE public.notification_settings ENABLE ROW LEVEL SECURITY;

-- Policies
CREATE POLICY "Authenticated users can read notification settings"
ON public.notification_settings
FOR SELECT
USING (auth.uid() IS NOT NULL);

CREATE POLICY "Admins can manage notification settings"
ON public.notification_settings
FOR ALL
USING (has_role(auth.uid(), 'admin'::app_role));

-- Add user_id to push_subscriptions for targeted notifications
ALTER TABLE public.push_subscriptions 
ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users(id);

-- Create index for faster lookups
CREATE INDEX IF NOT EXISTS idx_push_subscriptions_user_id ON public.push_subscriptions(user_id);

-- Create notification_logs table for tracking sent notifications
CREATE TABLE public.notification_logs (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  event_type TEXT NOT NULL,
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  url TEXT,
  recipients_count INTEGER DEFAULT 0,
  success_count INTEGER DEFAULT 0,
  failure_count INTEGER DEFAULT 0,
  sent_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.notification_logs ENABLE ROW LEVEL SECURITY;

-- Policies
CREATE POLICY "Admins can manage notification logs"
ON public.notification_logs
FOR ALL
USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Authenticated users can read notification logs"
ON public.notification_logs
FOR SELECT
USING (auth.uid() IS NOT NULL);

-- Insert default notification settings
INSERT INTO public.notification_settings (event_type, is_automatic, title_template, body_template) VALUES
('credentials_sent', true, '🔑 Credenziali PrimoUp', 'Le tue credenziali PrimoUp sono state inviate! Controlla la tua email.'),
('activation_confirmed', true, '✅ Attivazione Confermata', 'Il tuo account è stato attivato con successo!'),
('training_assigned', true, '📚 Nuova Formazione', 'Sei stato assegnato a una sessione di formazione. Controlla i dettagli.'),
('training_reminder', true, '⏰ Promemoria Formazione', 'Ricorda: hai una sessione di formazione domani!'),
('migration_reminder', true, '📅 Promemoria Migrazione', 'La migrazione della tua clinica è in arrivo. Verifica di essere pronto!'),
('new_post', false, '📢 Nuovo Annuncio', '{{title}} - Leggi l''ultimo aggiornamento da PrimoUp.'),
('new_tutorial', false, '🎬 Nuovo Tutorial', 'È disponibile un nuovo tutorial: {{title}}'),
('new_story', false, '📱 Nuova Story', 'C''è una nuova story da guardare!');