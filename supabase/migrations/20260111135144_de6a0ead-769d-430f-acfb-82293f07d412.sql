-- Create email_templates table for storing editable templates
CREATE TABLE public.email_templates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  template_type TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  subject TEXT NOT NULL,
  html_content TEXT NOT NULL,
  variables JSONB DEFAULT '[]'::jsonb,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.email_templates ENABLE ROW LEVEL SECURITY;

-- Anyone authenticated can read templates
CREATE POLICY "Authenticated users can read templates"
ON public.email_templates
FOR SELECT
USING (auth.uid() IS NOT NULL);

-- Only admins can manage templates
CREATE POLICY "Admins can manage templates"
ON public.email_templates
FOR ALL
USING (has_role(auth.uid(), 'admin'::app_role));

-- Add columns to email_schedules
ALTER TABLE public.email_schedules
  ADD COLUMN IF NOT EXISTS email_address TEXT,
  ADD COLUMN IF NOT EXISTS recipient_name TEXT,
  ADD COLUMN IF NOT EXISTS event_id UUID REFERENCES public.training_events(id) ON DELETE CASCADE,
  ADD COLUMN IF NOT EXISTS metadata JSONB DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS error_message TEXT;

-- Create newsletter_sends table to track bulk sends
CREATE TABLE public.newsletter_sends (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  subject TEXT NOT NULL,
  html_content TEXT NOT NULL,
  recipient_filter TEXT NOT NULL DEFAULT 'all',
  recipient_count INTEGER DEFAULT 0,
  sent_count INTEGER DEFAULT 0,
  failed_count INTEGER DEFAULT 0,
  status TEXT DEFAULT 'pending',
  created_at TIMESTAMPTZ DEFAULT now(),
  completed_at TIMESTAMPTZ,
  created_by UUID REFERENCES auth.users(id)
);

-- Enable RLS
ALTER TABLE public.newsletter_sends ENABLE ROW LEVEL SECURITY;

-- Only admins can manage newsletters
CREATE POLICY "Admins can manage newsletters"
ON public.newsletter_sends
FOR ALL
USING (has_role(auth.uid(), 'admin'::app_role));

-- Authenticated users can read newsletters
CREATE POLICY "Authenticated users can read newsletters"
ON public.newsletter_sends
FOR SELECT
USING (auth.uid() IS NOT NULL);

-- Create trigger for updated_at on email_templates
CREATE TRIGGER update_email_templates_updated_at
BEFORE UPDATE ON public.email_templates
FOR EACH ROW
EXECUTE FUNCTION public.update_posts_updated_at();

-- Insert default templates
INSERT INTO public.email_templates (template_type, name, subject, html_content, variables) VALUES
('migration_reminder_14d', 'Promemoria Migrazione - 14 giorni', 'Migrazione {{clinic_name}} tra 14 giorni', 
'<div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
  <div style="background: linear-gradient(135deg, #0ea5e9, #22c55e); padding: 30px; text-align: center;">
    <h1 style="color: white; margin: 0;">Primo Up</h1>
  </div>
  <div style="padding: 30px; background: #f9fafb;">
    <h2 style="color: #1f2937;">Ciao {{recipient_name}},</h2>
    <p style="color: #4b5563; font-size: 16px;">La clinica <strong>{{clinic_name}}</strong> migrerà a Primo il <strong>{{migration_date}}</strong> (tra 14 giorni).</p>
    <h3 style="color: #1f2937;">Checklist preparazione:</h3>
    <ul style="color: #4b5563;">
      <li>Verifica accesso al portale Primo Up</li>
      <li>Completa i tutorial di formazione</li>
      <li>Controlla la documentazione pre-migrazione</li>
    </ul>
    <p style="color: #4b5563;">Per supporto contatta il team IT.</p>
  </div>
  <div style="background: #1f2937; padding: 20px; text-align: center;">
    <p style="color: #9ca3af; font-size: 12px; margin: 0;">© 2026 Primo Up - DentalPro</p>
  </div>
</div>',
'["recipient_name", "clinic_name", "migration_date"]'::jsonb),

('migration_reminder_7d', 'Promemoria Migrazione - 7 giorni', 'Migrazione {{clinic_name}} tra 7 giorni', 
'<div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
  <div style="background: linear-gradient(135deg, #f59e0b, #ef4444); padding: 30px; text-align: center;">
    <h1 style="color: white; margin: 0;">⚠️ Primo Up</h1>
  </div>
  <div style="padding: 30px; background: #f9fafb;">
    <h2 style="color: #1f2937;">Ciao {{recipient_name}},</h2>
    <p style="color: #4b5563; font-size: 16px;"><strong>Manca solo 1 settimana!</strong></p>
    <p style="color: #4b5563; font-size: 16px;">La clinica <strong>{{clinic_name}}</strong> migrerà il <strong>{{migration_date}}</strong>.</p>
    <h3 style="color: #1f2937;">Verifiche finali:</h3>
    <ul style="color: #4b5563;">
      <li>Assicurati di aver completato i tutorial</li>
      <li>Scarica eventuali report necessari dal vecchio sistema</li>
      <li>Verifica che tutti i colleghi siano pronti</li>
    </ul>
  </div>
  <div style="background: #1f2937; padding: 20px; text-align: center;">
    <p style="color: #9ca3af; font-size: 12px; margin: 0;">© 2026 Primo Up - DentalPro</p>
  </div>
</div>',
'["recipient_name", "clinic_name", "migration_date"]'::jsonb),

('migration_reminder_1d', 'Promemoria Migrazione - Domani', '🚨 Migrazione {{clinic_name}} DOMANI!', 
'<div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
  <div style="background: linear-gradient(135deg, #ef4444, #dc2626); padding: 30px; text-align: center;">
    <h1 style="color: white; margin: 0;">🚨 MIGRAZIONE DOMANI!</h1>
  </div>
  <div style="padding: 30px; background: #f9fafb;">
    <h2 style="color: #1f2937;">Ciao {{recipient_name}},</h2>
    <p style="color: #ef4444; font-size: 18px; font-weight: bold;">La clinica {{clinic_name}} migra DOMANI {{migration_date}}!</p>
    <h3 style="color: #1f2937;">Ricorda:</h3>
    <ul style="color: #4b5563;">
      <li>Arriva puntuale in clinica</li>
      <li>Tieni a portata le credenziali di accesso</li>
      <li>In caso di problemi, contatta immediatamente il supporto</li>
    </ul>
    <p style="color: #4b5563;"><strong>Supporto emergenze:</strong> [numero supporto]</p>
  </div>
  <div style="background: #1f2937; padding: 20px; text-align: center;">
    <p style="color: #9ca3af; font-size: 12px; margin: 0;">© 2026 Primo Up - DentalPro</p>
  </div>
</div>',
'["recipient_name", "clinic_name", "migration_date"]'::jsonb),

('training_assignment', 'Assegnazione Formazione', 'Sei stato iscritto a una formazione Primo Up', 
'<div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
  <div style="background: linear-gradient(135deg, #8b5cf6, #6366f1); padding: 30px; text-align: center;">
    <h1 style="color: white; margin: 0;">📚 Formazione Primo Up</h1>
  </div>
  <div style="padding: 30px; background: #f9fafb;">
    <h2 style="color: #1f2937;">Ciao {{recipient_name}},</h2>
    <p style="color: #4b5563; font-size: 16px;">Sei stato iscritto a una sessione di formazione:</p>
    <div style="background: white; border-left: 4px solid #8b5cf6; padding: 20px; margin: 20px 0;">
      <p style="margin: 5px 0;"><strong>📅 Data:</strong> {{event_date}}</p>
      <p style="margin: 5px 0;"><strong>🕐 Orario:</strong> {{start_time}} - {{end_time}}</p>
      <p style="margin: 5px 0;"><strong>📍 Luogo:</strong> {{location}}</p>
      <p style="margin: 5px 0;"><strong>👨‍🏫 Formatore:</strong> {{trainer}}</p>
      <p style="margin: 5px 0;"><strong>📋 Tipo:</strong> {{event_type}}</p>
    </div>
    <p style="color: #4b5563;">Ti aspettiamo!</p>
  </div>
  <div style="background: #1f2937; padding: 20px; text-align: center;">
    <p style="color: #9ca3af; font-size: 12px; margin: 0;">© 2026 Primo Up - DentalPro</p>
  </div>
</div>',
'["recipient_name", "event_date", "start_time", "end_time", "location", "trainer", "event_type"]'::jsonb),

('training_reminder_2d', 'Promemoria Formazione - 2 giorni', 'Formazione Primo Up tra 2 giorni', 
'<div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
  <div style="background: linear-gradient(135deg, #8b5cf6, #a855f7); padding: 30px; text-align: center;">
    <h1 style="color: white; margin: 0;">📚 Promemoria Formazione</h1>
  </div>
  <div style="padding: 30px; background: #f9fafb;">
    <h2 style="color: #1f2937;">Ciao {{recipient_name}},</h2>
    <p style="color: #4b5563; font-size: 16px;">Ti ricordiamo che tra <strong>2 giorni</strong> hai una formazione:</p>
    <div style="background: white; border-left: 4px solid #8b5cf6; padding: 20px; margin: 20px 0;">
      <p style="margin: 5px 0;"><strong>📅 Data:</strong> {{event_date}}</p>
      <p style="margin: 5px 0;"><strong>🕐 Orario:</strong> {{start_time}} - {{end_time}}</p>
      <p style="margin: 5px 0;"><strong>📍 Luogo:</strong> {{location}}</p>
    </div>
  </div>
  <div style="background: #1f2937; padding: 20px; text-align: center;">
    <p style="color: #9ca3af; font-size: 12px; margin: 0;">© 2026 Primo Up - DentalPro</p>
  </div>
</div>',
'["recipient_name", "event_date", "start_time", "end_time", "location"]'::jsonb),

('training_reminder_1d', 'Promemoria Formazione - Domani', '📚 Formazione Primo Up DOMANI!', 
'<div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
  <div style="background: linear-gradient(135deg, #f59e0b, #ef4444); padding: 30px; text-align: center;">
    <h1 style="color: white; margin: 0;">📚 Formazione DOMANI!</h1>
  </div>
  <div style="padding: 30px; background: #f9fafb;">
    <h2 style="color: #1f2937;">Ciao {{recipient_name}},</h2>
    <p style="color: #ef4444; font-size: 18px; font-weight: bold;">La tua formazione è DOMANI!</p>
    <div style="background: white; border-left: 4px solid #ef4444; padding: 20px; margin: 20px 0;">
      <p style="margin: 5px 0;"><strong>📅 Data:</strong> {{event_date}}</p>
      <p style="margin: 5px 0;"><strong>🕐 Orario:</strong> {{start_time}} - {{end_time}}</p>
      <p style="margin: 5px 0;"><strong>📍 Luogo:</strong> {{location}}</p>
    </div>
    <p style="color: #4b5563;">Non mancare!</p>
  </div>
  <div style="background: #1f2937; padding: 20px; text-align: center;">
    <p style="color: #9ca3af; font-size: 12px; margin: 0;">© 2026 Primo Up - DentalPro</p>
  </div>
</div>',
'["recipient_name", "event_date", "start_time", "end_time", "location"]'::jsonb),

('newsletter', 'Newsletter', 'Novità da Primo Up', 
'<div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
  <div style="background: linear-gradient(135deg, #0ea5e9, #22c55e); padding: 30px; text-align: center;">
    <h1 style="color: white; margin: 0;">📰 Primo Up News</h1>
  </div>
  <div style="padding: 30px; background: #f9fafb;">
    <h2 style="color: #1f2937;">Ciao {{recipient_name}},</h2>
    {{content}}
  </div>
  <div style="background: #1f2937; padding: 20px; text-align: center;">
    <p style="color: #9ca3af; font-size: 12px; margin: 0;">© 2026 Primo Up - DentalPro</p>
  </div>
</div>',
'["recipient_name", "content"]'::jsonb);