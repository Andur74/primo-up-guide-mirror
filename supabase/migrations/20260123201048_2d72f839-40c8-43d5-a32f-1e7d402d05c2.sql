-- Insert all planned email templates with JSONB variables
INSERT INTO email_templates (template_type, name, subject, html_content, variables, is_active)
VALUES
-- Roleplay Invitation
('roleplay_invitation', 'Convocazione Role Play', 'Convocazione Role Play - {{month}} {{year}}', 
'<div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
  <div style="text-align: center; padding: 30px; background: linear-gradient(135deg, #1e3a5f, #2d5a87); border-radius: 12px;">
    <h1 style="color: white; margin: 0; font-size: 28px;">Convocazione Role Play 🎭</h1>
  </div>
  <div style="padding: 30px 20px;">
    <p style="font-size: 16px; color: #333;">Ciao <strong>{{recipient_name}}</strong>,</p>
    <p style="font-size: 16px; color: #555; line-height: 1.6;">
      Sei stato convocato per la sessione di Role Play del mese di <strong>{{month}} {{year}}</strong>.
    </p>
    <div style="background: #f5f5f5; padding: 20px; border-radius: 8px; margin: 20px 0;">
      <p style="margin: 0 0 10px 0;"><strong>📅 Data:</strong> {{date}}</p>
      <p style="margin: 0 0 10px 0;"><strong>🕐 Orario:</strong> {{time}}</p>
      <p style="margin: 0 0 10px 0;"><strong>👤 Tutor:</strong> {{tutor_name}}</p>
      <p style="margin: 0;"><strong>📍 Modalità:</strong> {{location_type}}</p>
    </div>
    <p style="font-size: 14px; color: #888; margin-top: 30px;">
      A presto,<br>
      <strong>Il Team Egoless</strong>
    </p>
  </div>
</div>', 
'["recipient_name", "month", "year", "date", "time", "tutor_name", "location_type", "teams_link"]'::jsonb, true),

-- Roleplay Reminder 7 days
('roleplay_reminder_7d', 'Promemoria Role Play (7 giorni)', 'Promemoria: Role Play tra 7 giorni - {{month}} {{year}}', 
'<div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
  <div style="text-align: center; padding: 30px; background: linear-gradient(135deg, #f59e0b, #d97706); border-radius: 12px;">
    <h1 style="color: white; margin: 0; font-size: 28px;">Promemoria Role Play ⏰</h1>
  </div>
  <div style="padding: 30px 20px;">
    <p style="font-size: 16px; color: #333;">Ciao <strong>{{recipient_name}}</strong>,</p>
    <p style="font-size: 16px; color: #555; line-height: 1.6;">
      Ti ricordiamo che tra <strong>7 giorni</strong> si terrà la sessione di Role Play.
    </p>
    <div style="background: #fff7ed; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #f59e0b;">
      <p style="margin: 0 0 10px 0;"><strong>📅 Data:</strong> {{date}}</p>
      <p style="margin: 0 0 10px 0;"><strong>🕐 Orario:</strong> {{time}}</p>
      <p style="margin: 0 0 10px 0;"><strong>👤 Tutor:</strong> {{tutor_name}}</p>
      <p style="margin: 0;"><strong>📍 Modalità:</strong> {{location_type}}</p>
    </div>
    <p style="font-size: 14px; color: #888; margin-top: 30px;">
      A presto,<br>
      <strong>Il Team Egoless</strong>
    </p>
  </div>
</div>', 
'["recipient_name", "month", "year", "date", "time", "tutor_name", "location_type", "teams_link"]'::jsonb, true),

-- Roleplay Reminder 1 day
('roleplay_reminder_1d', 'Promemoria Role Play (1 giorno)', 'Domani: Role Play - {{month}} {{year}}', 
'<div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
  <div style="text-align: center; padding: 30px; background: linear-gradient(135deg, #ef4444, #dc2626); border-radius: 12px;">
    <h1 style="color: white; margin: 0; font-size: 28px;">Role Play Domani! 🚨</h1>
  </div>
  <div style="padding: 30px 20px;">
    <p style="font-size: 16px; color: #333;">Ciao <strong>{{recipient_name}}</strong>,</p>
    <p style="font-size: 16px; color: #555; line-height: 1.6;">
      Ti ricordiamo che <strong>domani</strong> si terrà la sessione di Role Play!
    </p>
    <div style="background: #fef2f2; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #ef4444;">
      <p style="margin: 0 0 10px 0;"><strong>📅 Data:</strong> {{date}}</p>
      <p style="margin: 0 0 10px 0;"><strong>🕐 Orario:</strong> {{time}}</p>
      <p style="margin: 0 0 10px 0;"><strong>👤 Tutor:</strong> {{tutor_name}}</p>
      <p style="margin: 0;"><strong>📍 Modalità:</strong> {{location_type}}</p>
    </div>
    <p style="font-size: 14px; color: #888; margin-top: 30px;">
      A presto,<br>
      <strong>Il Team Egoless</strong>
    </p>
  </div>
</div>', 
'["recipient_name", "month", "year", "date", "time", "tutor_name", "location_type", "teams_link"]'::jsonb, true),

-- Training Invitation
('training_invitation', 'Convocazione Formazione', 'Convocazione Formazione - {{event_date}}', 
'<div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
  <div style="text-align: center; padding: 30px; background: linear-gradient(135deg, #059669, #047857); border-radius: 12px;">
    <h1 style="color: white; margin: 0; font-size: 28px;">Convocazione Formazione 🎓</h1>
  </div>
  <div style="padding: 30px 20px;">
    <p style="font-size: 16px; color: #333;">Ciao <strong>{{recipient_name}}</strong>,</p>
    <p style="font-size: 16px; color: #555; line-height: 1.6;">
      Sei stato convocato per una sessione di formazione.
    </p>
    <div style="background: #ecfdf5; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #059669;">
      <p style="margin: 0 0 10px 0;"><strong>📅 Data:</strong> {{event_date}}</p>
      <p style="margin: 0 0 10px 0;"><strong>🕐 Orario:</strong> {{start_time}} - {{end_time}}</p>
      <p style="margin: 0 0 10px 0;"><strong>📍 Luogo:</strong> {{location}}</p>
      <p style="margin: 0;"><strong>👤 Formatore:</strong> {{trainer}}</p>
    </div>
    <p style="font-size: 14px; color: #888; margin-top: 30px;">
      A presto,<br>
      <strong>Il Team Egoless</strong>
    </p>
  </div>
</div>', 
'["recipient_name", "event_date", "start_time", "end_time", "location", "trainer"]'::jsonb, true),

-- Training Cancellation
('training_cancellation', 'Annullamento Formazione', 'Formazione Annullata - {{event_date}}', 
'<div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
  <div style="text-align: center; padding: 30px; background: linear-gradient(135deg, #6b7280, #4b5563); border-radius: 12px;">
    <h1 style="color: white; margin: 0; font-size: 28px;">Formazione Annullata ❌</h1>
  </div>
  <div style="padding: 30px 20px;">
    <p style="font-size: 16px; color: #333;">Ciao <strong>{{recipient_name}}</strong>,</p>
    <p style="font-size: 16px; color: #555; line-height: 1.6;">
      Ti informiamo che la sessione di formazione prevista è stata <strong>annullata</strong>.
    </p>
    <div style="background: #f3f4f6; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #6b7280;">
      <p style="margin: 0 0 10px 0;"><strong>📅 Data prevista:</strong> {{event_date}}</p>
      <p style="margin: 0 0 10px 0;"><strong>📍 Luogo:</strong> {{location}}</p>
      <p style="margin: 0;"><strong>👤 Formatore:</strong> {{trainer}}</p>
    </div>
    <p style="font-size: 16px; color: #555; line-height: 1.6;">
      Riceverai una nuova convocazione appena verrà riprogrammata.
    </p>
    <p style="font-size: 14px; color: #888; margin-top: 30px;">
      A presto,<br>
      <strong>Il Team Egoless</strong>
    </p>
  </div>
</div>', 
'["recipient_name", "event_date", "location", "trainer"]'::jsonb, true),

-- Training Date Changed
('training_date_changed', 'Cambio Data Formazione', 'Cambio Data Formazione', 
'<div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
  <div style="text-align: center; padding: 30px; background: linear-gradient(135deg, #8b5cf6, #7c3aed); border-radius: 12px;">
    <h1 style="color: white; margin: 0; font-size: 28px;">Data Formazione Modificata 📅</h1>
  </div>
  <div style="padding: 30px 20px;">
    <p style="font-size: 16px; color: #333;">Ciao <strong>{{recipient_name}}</strong>,</p>
    <p style="font-size: 16px; color: #555; line-height: 1.6;">
      Ti informiamo che la data della sessione di formazione è stata modificata.
    </p>
    <div style="background: #faf5ff; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #8b5cf6;">
      <p style="margin: 0 0 10px 0; text-decoration: line-through; color: #888;"><strong>Vecchia data:</strong> {{old_date}}</p>
      <p style="margin: 0 0 10px 0; color: #7c3aed;"><strong>✨ Nuova data:</strong> {{new_date}}</p>
      <p style="margin: 0 0 10px 0;"><strong>🕐 Orario:</strong> {{start_time}} - {{end_time}}</p>
      <p style="margin: 0 0 10px 0;"><strong>📍 Luogo:</strong> {{location}}</p>
      <p style="margin: 0;"><strong>👤 Formatore:</strong> {{trainer}}</p>
    </div>
    <p style="font-size: 14px; color: #888; margin-top: 30px;">
      A presto,<br>
      <strong>Il Team Egoless</strong>
    </p>
  </div>
</div>', 
'["recipient_name", "old_date", "new_date", "start_time", "end_time", "location", "trainer"]'::jsonb, true),

-- New Theme Announcement
('new_theme', 'Nuovo Tema del Mese', 'Nuovo Tema del Mese: {{theme_title}}', 
'<div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
  <div style="text-align: center; padding: 30px; background: linear-gradient(135deg, #ec4899, #db2777); border-radius: 12px;">
    <h1 style="color: white; margin: 0; font-size: 28px;">Nuovo Tema del Mese! 📚</h1>
  </div>
  <div style="padding: 30px 20px;">
    <p style="font-size: 16px; color: #333;">Ciao <strong>{{recipient_name}}</strong>,</p>
    <p style="font-size: 16px; color: #555; line-height: 1.6;">
      È disponibile il nuovo tema formativo del mese!
    </p>
    <div style="background: #fdf2f8; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #ec4899;">
      <h2 style="margin: 0 0 10px 0; color: #db2777;">{{theme_title}}</h2>
      <p style="margin: 0; color: #555;">{{theme_description}}</p>
    </div>
    <div style="text-align: center; margin: 30px 0;">
      <a href="https://egoless2026.lovable.app" style="background: #ec4899; color: white; padding: 14px 28px; text-decoration: none; border-radius: 8px; font-weight: bold;">
        Scopri il Tema
      </a>
    </div>
    <p style="font-size: 14px; color: #888; margin-top: 30px;">
      A presto,<br>
      <strong>Il Team Egoless</strong>
    </p>
  </div>
</div>', 
'["recipient_name", "theme_title", "theme_description"]'::jsonb, true),

-- New KPI Data
('kpi_updated', 'Nuovi Dati KPI Disponibili', 'Nuovi Dati KPI - {{month}} {{year}}', 
'<div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
  <div style="text-align: center; padding: 30px; background: linear-gradient(135deg, #0ea5e9, #0284c7); border-radius: 12px;">
    <h1 style="color: white; margin: 0; font-size: 28px;">Nuovi Dati KPI 📊</h1>
  </div>
  <div style="padding: 30px 20px;">
    <p style="font-size: 16px; color: #333;">Ciao <strong>{{recipient_name}}</strong>,</p>
    <p style="font-size: 16px; color: #555; line-height: 1.6;">
      Sono disponibili i nuovi dati KPI per <strong>{{month}} {{year}}</strong>.
    </p>
    <div style="text-align: center; margin: 30px 0;">
      <a href="https://egoless2026.lovable.app" style="background: #0ea5e9; color: white; padding: 14px 28px; text-decoration: none; border-radius: 8px; font-weight: bold;">
        Visualizza i tuoi KPI
      </a>
    </div>
    <p style="font-size: 14px; color: #888; margin-top: 30px;">
      A presto,<br>
      <strong>Il Team Egoless</strong>
    </p>
  </div>
</div>', 
'["recipient_name", "month", "year"]'::jsonb, true),

-- Account Activated
('account_activated', 'Account Attivato', 'Il tuo account Egoless 2026 è attivo! ✅', 
'<div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
  <div style="text-align: center; padding: 30px; background: linear-gradient(135deg, #22c55e, #16a34a); border-radius: 12px;">
    <h1 style="color: white; margin: 0; font-size: 28px;">Account Attivato! ✅</h1>
  </div>
  <div style="padding: 30px 20px;">
    <p style="font-size: 16px; color: #333;">Ciao <strong>{{recipient_name}}</strong>,</p>
    <p style="font-size: 16px; color: #555; line-height: 1.6;">
      Il tuo account Egoless 2026 è stato attivato con successo!
    </p>
    <p style="font-size: 16px; color: #555; line-height: 1.6;">
      Ora puoi accedere a tutti i contenuti formativi e partecipare alle sessioni di Role Play.
    </p>
    <div style="text-align: center; margin: 30px 0;">
      <a href="https://egoless2026.lovable.app" style="background: #22c55e; color: white; padding: 14px 28px; text-decoration: none; border-radius: 8px; font-weight: bold;">
        Accedi all''App
      </a>
    </div>
    <p style="font-size: 14px; color: #888; margin-top: 30px;">
      A presto,<br>
      <strong>Il Team Egoless</strong>
    </p>
  </div>
</div>', 
'["recipient_name"]'::jsonb, true),

-- Newsletter
('newsletter', 'Newsletter', '{{subject}}', 
'<div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
  <div style="text-align: center; padding: 30px; background: linear-gradient(135deg, #1e3a5f, #2d5a87); border-radius: 12px;">
    <h1 style="color: white; margin: 0; font-size: 28px;">{{subject}}</h1>
  </div>
  <div style="padding: 30px 20px;">
    {{content}}
  </div>
  <div style="text-align: center; padding: 20px; border-top: 1px solid #eee;">
    <p style="font-size: 12px; color: #888;">
      Egoless 2026 - Programma di Formazione Commerciale
    </p>
  </div>
</div>', 
'["subject", "content"]'::jsonb, true)

ON CONFLICT (template_type) DO NOTHING;