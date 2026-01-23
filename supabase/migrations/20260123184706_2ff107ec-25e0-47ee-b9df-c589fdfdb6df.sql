-- Tabella per configurare l'invio email (speculare a notification_settings)
CREATE TABLE public.email_settings (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  event_type TEXT NOT NULL UNIQUE,
  is_enabled BOOLEAN NOT NULL DEFAULT false,
  subject_template TEXT NOT NULL,
  body_template TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_by UUID REFERENCES auth.users(id)
);

-- Enable RLS
ALTER TABLE public.email_settings ENABLE ROW LEVEL SECURITY;

-- Admin-only policies
CREATE POLICY "Admins can view email settings"
ON public.email_settings FOR SELECT
TO authenticated
USING (public.is_admin_or_hq(auth.uid()));

CREATE POLICY "Admins can update email settings"
ON public.email_settings FOR UPDATE
TO authenticated
USING (public.is_admin_or_hq(auth.uid()))
WITH CHECK (public.is_admin_or_hq(auth.uid()));

-- Trigger for updated_at
CREATE TRIGGER update_email_settings_updated_at
BEFORE UPDATE ON public.email_settings
FOR EACH ROW
EXECUTE FUNCTION public.update_egoless_updated_at();

-- Inserisci i template email per gli eventi che hanno senso come email
-- Non tutti gli eventi delle notifiche push devono avere anche email
INSERT INTO public.email_settings (event_type, is_enabled, subject_template, body_template) VALUES
('welcome_egoless', true, '🎯 Benvenuto in Egoless 2026!', 'Ciao {{name}},\n\nBenvenuto nel programma Egoless 2026!\n\nLa tua registrazione è stata completata con successo. Ora puoi accedere all''app per iniziare il tuo percorso formativo.\n\nA presto!\nIl team Egoless'),
('account_activated', true, '✅ Il tuo account Egoless è attivo', 'Ciao {{name}},\n\nOttima notizia! Il tuo account Egoless 2026 è stato attivato dall''amministratore.\n\nOra hai accesso completo a tutte le funzionalità dell''app.\n\nAccedi subito: {{app_url}}\n\nBuon lavoro!\nIl team Egoless'),
('roleplay_invite', true, '🎭 Convocazione Role Play - {{date}}', 'Ciao {{name}},\n\nSei stato convocato per una sessione di Role Play:\n\n📅 Data: {{date}}\n🔗 Link Teams: {{teams_link}}\n\nPrepara i tuoi casi e le tue domande!\n\nA presto,\nIl team Egoless'),
('roleplay_reminder_24h', false, '⏰ Promemoria: Role Play domani', 'Ciao {{name}},\n\nTi ricordiamo che domani hai una sessione di Role Play programmata.\n\n📅 Data: {{date}}\n🔗 Link Teams: {{teams_link}}\n\nNon mancare!\n\nIl team Egoless'),
('new_theme', true, '📚 Nuovo Tema del Mese: {{title}}', 'Ciao {{name}},\n\nÈ online il nuovo tema del mese di {{month}}!\n\n📖 {{title}}\n\nAccedi all''app per scoprire i materiali e i contenuti formativi.\n\nBuono studio!\nIl team Egoless'),
('new_course', true, '🎓 Nuovo Corso Disponibile: {{title}}', 'Ciao {{name}},\n\nUn nuovo corso è disponibile nella piattaforma Egoless:\n\n🎓 {{title}}\n\nAccedi all''app per iniziare a seguirlo.\n\nBuona formazione!\nIl team Egoless'),
('kpi_updated', false, '📊 Nuovi dati KPI disponibili', 'Ciao {{name}},\n\nSono stati caricati i nuovi dati KPI di {{month}} {{year}}.\n\nAccedi all''app per visualizzare la classifica aggiornata.\n\nIn bocca al lupo!\nIl team Egoless');