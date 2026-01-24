-- Insert email templates for quiz automation with JSONB format
INSERT INTO public.email_templates (template_type, name, subject, html_content, variables, is_active) VALUES
('quiz_start', 'Quiz Settimanale - Avvio', '🧠 Nuovo Quiz Settimanale disponibile!', 
'<div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
  <h1 style="color: #1a365d;">🧠 Quiz Settimana {{week_number}}</h1>
  <p>Ciao {{user_name}},</p>
  <p>È disponibile il nuovo <strong>Quiz Settimanale</strong> del programma Egoless!</p>
  <div style="background: #f0f7ff; padding: 20px; border-radius: 8px; margin: 20px 0;">
    <p><strong>📋 Quiz:</strong> {{quiz_title}}</p>
    <p><strong>⏰ Scadenza:</strong> {{deadline}}</p>
    <p><strong>⏱️ Tempo limite:</strong> {{time_limit}} minuti</p>
  </div>
  <p>Completa il quiz per guadagnare punti e scalare la classifica!</p>
  <a href="{{quiz_url}}" style="display: inline-block; background: #3182ce; color: white; padding: 12px 24px; border-radius: 6px; text-decoration: none; margin: 20px 0;">Inizia il Quiz</a>
  <p style="color: #666; font-size: 12px;">Hai tempo fino a {{deadline}} per completarlo.</p>
</div>',
'["user_name", "week_number", "quiz_title", "deadline", "time_limit", "quiz_url"]'::jsonb, true),

('quiz_reminder', 'Quiz Settimanale - Reminder', '⏰ Hai ancora {{hours_remaining}}h per completare il quiz!',
'<div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
  <h1 style="color: #c53030;">⏰ Reminder Quiz</h1>
  <p>Ciao {{user_name}},</p>
  <p>Non hai ancora completato il <strong>Quiz della Settimana {{week_number}}</strong>!</p>
  <div style="background: #fff5f5; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #c53030;">
    <p><strong>⏳ Tempo rimanente:</strong> {{hours_remaining}} ore</p>
    <p><strong>📋 Quiz:</strong> {{quiz_title}}</p>
  </div>
  <p>Non perdere l''opportunità di guadagnare punti!</p>
  <a href="{{quiz_url}}" style="display: inline-block; background: #c53030; color: white; padding: 12px 24px; border-radius: 6px; text-decoration: none; margin: 20px 0;">Completa Ora</a>
</div>',
'["user_name", "week_number", "quiz_title", "hours_remaining", "quiz_url"]'::jsonb, true),

('quiz_results', 'Quiz Settimanale - Risultati', '🏆 Classifica Quiz Settimana {{week_number}}',
'<div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
  <h1 style="color: #2f855a;">🏆 Risultati Quiz</h1>
  <p>Ciao {{user_name}},</p>
  <p>Il Quiz della <strong>Settimana {{week_number}}</strong> è terminato!</p>
  <div style="background: #f0fff4; padding: 20px; border-radius: 8px; margin: 20px 0;">
    <p><strong>📊 Il tuo punteggio:</strong> {{your_score}} punti</p>
    <p><strong>🎯 La tua posizione:</strong> #{{your_position}} su {{total_participants}}</p>
  </div>
  <h3>🥇 Top 3 della settimana:</h3>
  <ol style="background: #fffaf0; padding: 20px 40px; border-radius: 8px;">
    {{top_3_list}}
  </ol>
  <p>Continua così per scalare la classifica mensile!</p>
  <a href="{{leaderboard_url}}" style="display: inline-block; background: #2f855a; color: white; padding: 12px 24px; border-radius: 6px; text-decoration: none; margin: 20px 0;">Vedi Classifica Completa</a>
</div>',
'["user_name", "week_number", "your_score", "your_position", "total_participants", "top_3_list", "leaderboard_url"]'::jsonb, true)
ON CONFLICT (template_type) DO NOTHING;