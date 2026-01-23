-- Create trigger to automatically create profile when user signs up
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Create missing profiles for existing users
INSERT INTO public.profiles (id, first_name, last_name, email)
SELECT 
  u.id, 
  u.raw_user_meta_data->>'first_name', 
  u.raw_user_meta_data->>'last_name', 
  u.email
FROM auth.users u
LEFT JOIN public.profiles p ON p.id = u.id
WHERE p.id IS NULL;

-- Insert welcome email template
INSERT INTO public.email_templates (template_type, name, subject, html_content, variables, is_active)
VALUES (
  'welcome',
  'welcome_egoless',
  'Benvenuto in Egoless 2026! 🎯',
  '<div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
  <div style="text-align: center; padding: 30px; background: linear-gradient(135deg, #1e3a5f, #2d5a87); border-radius: 12px;">
    <h1 style="color: white; margin: 0; font-size: 28px;">Benvenuto in Egoless 2026! 🎯</h1>
  </div>
  <div style="padding: 30px 20px;">
    <p style="font-size: 16px; color: #333;">Ciao <strong>{{recipient_name}}</strong>,</p>
    <p style="font-size: 16px; color: #555; line-height: 1.6;">
      La tua registrazione è stata completata con successo!
    </p>
    <p style="font-size: 16px; color: #555; line-height: 1.6;">
      Egoless 2026 è il programma di formazione commerciale pensato per i Clinic Manager. 
      Accedi all''app per scoprire tutti i contenuti formativi.
    </p>
    <div style="text-align: center; margin: 30px 0;">
      <a href="https://egoless2026.lovable.app" 
         style="background: #1e3a5f; color: white; padding: 14px 28px; text-decoration: none; border-radius: 8px; font-weight: bold;">
        Accedi all''App
      </a>
    </div>
    <p style="font-size: 14px; color: #888; margin-top: 30px;">
      A presto,<br>
      <strong>Il Team Egoless</strong>
    </p>
  </div>
</div>',
  '["recipient_name"]'::jsonb,
  true
);