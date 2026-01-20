-- Insert migration reminder email template
INSERT INTO public.email_templates (
  name,
  template_type,
  subject,
  html_content,
  variables,
  is_active
) VALUES (
  'Promemoria Stop Dentalware',
  'migration_reminder',
  '⚠️ Promemoria: Stop Dentalware oggi alle 17:00 - {{clinic_name}}',
  '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
</head>
<body style="font-family: -apple-system, BlinkMacSystemFont, ''Segoe UI'', Roboto, sans-serif; margin: 0; padding: 0; background: #f5f5f5;">
  <div style="max-width: 600px; margin: 0 auto; background: white;">
    <!-- Header -->
    <div style="background: linear-gradient(135deg, #f59e0b, #d97706); padding: 30px; text-align: center;">
      <h1 style="color: white; margin: 0; font-size: 24px;">⚠️ Promemoria: Stop Inserimento Dati</h1>
    </div>
    
    <!-- Content -->
    <div style="padding: 30px;">
      <p style="font-size: 16px; color: #333;">Ciao <strong>{{recipient_name}}</strong>,</p>
      
      <p style="color: #555;">
        Ti ricordiamo che la clinica <strong>{{clinic_name}}</strong> migrerà a PrimoUP il <strong>{{migration_date}}</strong>.
      </p>
      
      <!-- Alert Box -->
      <div style="background: #fef2f2; border: 2px solid #dc2626; border-radius: 12px; padding: 20px; margin: 25px 0;">
        <h2 style="color: #dc2626; margin: 0 0 15px 0; font-size: 18px;">
          🔴 IMPORTANTE
        </h2>
        <p style="color: #991b1b; margin: 0; font-size: 16px; font-weight: bold;">
          Oggi, entro le ore 17:00, devi terminare l''inserimento dati su Dentalware.
        </p>
      </div>
      
      <!-- Warning Box -->
      <div style="background: #fffbeb; border: 1px solid #f59e0b; border-radius: 12px; padding: 20px; margin: 25px 0;">
        <p style="color: #92400e; margin: 0;">
          ⚠️ <strong>I dati inseriti dopo le 17:00 NON verranno importati automaticamente su PrimoUP.</strong>
        </p>
      </div>
      
      <!-- Info Box -->
      <div style="background: #eff6ff; border: 1px solid #3b82f6; border-radius: 12px; padding: 20px; margin: 25px 0;">
        <h3 style="color: #1d4ed8; margin: 0 0 10px 0; font-size: 16px;">
          📝 In caso di urgenze
        </h3>
        <p style="color: #1e40af; margin: 0;">
          Se hai necessità di inserire dati dopo le 17:00, dovrai ricaricarli manualmente su PrimoUP <strong>il giorno della migrazione</strong>.
        </p>
      </div>
      
      <p style="margin-top: 30px; color: #333;">
        Grazie per la collaborazione!<br><br>
        <strong>Il Team Primo Up</strong>
      </p>
    </div>
    
    <!-- Footer -->
    <div style="background: #f8fafc; padding: 20px; text-align: center; border-top: 1px solid #e2e8f0;">
      <p style="margin: 0; color: #999; font-size: 12px;">
        Questa email è stata inviata automaticamente da Primo Up Academy.
      </p>
    </div>
  </div>
</body>
</html>',
  '["recipient_name", "clinic_name", "migration_date"]'::jsonb,
  true
)
ON CONFLICT (template_type) DO UPDATE SET
  name = EXCLUDED.name,
  subject = EXCLUDED.subject,
  html_content = EXCLUDED.html_content,
  variables = EXCLUDED.variables,
  is_active = EXCLUDED.is_active,
  updated_at = now();