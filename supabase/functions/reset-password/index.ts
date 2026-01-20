import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { Resend } from "https://esm.sh/resend@2.0.0";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

const FROM_EMAIL = "Primo Up <no-reply@primogroup.it>";
const TEMP_PASSWORD = "TEMP123";

Deno.serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const resendApiKey = Deno.env.get('RESEND_API_KEY');
    
    const supabase = createClient(supabaseUrl, supabaseServiceKey);
    const resend = resendApiKey ? new Resend(resendApiKey) : null;

    const { action, email, userId, newPassword } = await req.json();

    console.log(`[reset-password] Action: ${action}`);

    // Action: Request password reset
    if (action === 'request-reset') {
      if (!email) {
        return new Response(
          JSON.stringify({ success: false, error: 'Email richiesta' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      // Check if email exists in profiles
      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('id, first_name, last_name, email')
        .eq('email', email.toLowerCase().trim())
        .maybeSingle();

      if (profileError) {
        console.error('[reset-password] Error checking email:', profileError);
        return new Response(
          JSON.stringify({ success: false, error: 'Errore durante la verifica' }),
          { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      if (!profile) {
        // Don't reveal if email exists or not for security
        console.log(`[reset-password] Email not found: ${email}`);
        return new Response(
          JSON.stringify({ success: true, message: 'Se l\'email è registrata, riceverai le istruzioni' }),
          { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      console.log(`[reset-password] User found: ${profile.id}`);

      // Update user's password to temporary password using Supabase Auth Admin
      const { error: updateAuthError } = await supabase.auth.admin.updateUserById(
        profile.id,
        { password: TEMP_PASSWORD }
      );

      if (updateAuthError) {
        console.error('[reset-password] Error updating auth password:', updateAuthError);
        return new Response(
          JSON.stringify({ success: false, error: 'Errore durante il reset' }),
          { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      // Mark user as needing password change
      const { error: profileUpdateError } = await supabase
        .from('profiles')
        .update({ must_change_password: true })
        .eq('id', profile.id);

      if (profileUpdateError) {
        console.error('[reset-password] Error updating profile:', profileUpdateError);
      }

      console.log(`[reset-password] Password reset to temp for user: ${profile.id}`);

      // Send email with temporary password
      if (resend) {
        try {
          const emailHtml = `
            <!DOCTYPE html>
            <html>
            <head>
              <meta charset="utf-8">
              <meta name="viewport" content="width=device-width, initial-scale=1.0">
            </head>
            <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; margin: 0; padding: 20px; background-color: #f5f5f5;">
              <div style="max-width: 600px; margin: 0 auto; background: white; border-radius: 12px; overflow: hidden; box-shadow: 0 2px 8px rgba(0,0,0,0.1);">
                <div style="background: linear-gradient(135deg, #0077b6 0%, #00a8e8 100%); padding: 30px; text-align: center;">
                  <h1 style="color: white; margin: 0; font-size: 24px;">🔐 Reset Password</h1>
                </div>
                <div style="padding: 30px;">
                  <p style="font-size: 16px; color: #333; margin-bottom: 20px;">
                    Ciao <strong>${profile.first_name || ''}</strong>,
                  </p>
                  <p style="font-size: 16px; color: #333; margin-bottom: 20px;">
                    Hai richiesto il reset della tua password. Ecco la tua password temporanea:
                  </p>
                  <div style="background: linear-gradient(135deg, #f8f9fa 0%, #e9ecef 100%); border-radius: 12px; padding: 25px; text-align: center; margin: 25px 0; border: 2px solid #dee2e6;">
                    <p style="margin: 0 0 10px 0; font-size: 14px; color: #666;">Password Temporanea:</p>
                    <p style="margin: 0; font-size: 32px; font-weight: bold; font-family: monospace; color: #0077b6; letter-spacing: 4px;">${TEMP_PASSWORD}</p>
                  </div>
                  <div style="background: #fff3cd; border-left: 4px solid #ffc107; padding: 15px; margin: 20px 0; border-radius: 0 8px 8px 0;">
                    <p style="margin: 0; font-size: 14px; color: #856404;">
                      <strong>⚠️ Importante:</strong> Al primo accesso ti verrà richiesto di modificare la password con una nuova password personale.
                    </p>
                  </div>
                  <div style="text-align: center; margin: 30px 0;">
                    <a href="https://primoup-des.lovable.app/auth" style="display: inline-block; background: linear-gradient(135deg, #0077b6 0%, #00a8e8 100%); color: white; text-decoration: none; padding: 15px 40px; border-radius: 8px; font-weight: bold; font-size: 16px;">
                      Accedi all'app
                    </a>
                  </div>
                  <p style="font-size: 14px; color: #666; margin-top: 30px;">
                    Se non hai richiesto tu il reset della password, ignora questa email.
                  </p>
                </div>
                <div style="background: #f8f9fa; padding: 20px; text-align: center; border-top: 1px solid #eee;">
                  <p style="margin: 0; color: #888; font-size: 12px;">Primo Up Academy</p>
                </div>
              </div>
            </body>
            </html>
          `;

          await resend.emails.send({
            from: FROM_EMAIL,
            to: [profile.email],
            subject: '🔐 Reset Password - Primo Up',
            html: emailHtml,
          });

          console.log(`[reset-password] Reset email sent to ${profile.email}`);
        } catch (emailError) {
          console.error('[reset-password] Error sending email:', emailError);
          // Continue even if email fails - password is already reset
        }
      }

      return new Response(
        JSON.stringify({ success: true, message: 'Email inviata con la password temporanea' }),
        { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Action: Change password (after login with temp password)
    if (action === 'change-password') {
      if (!userId || !newPassword) {
        return new Response(
          JSON.stringify({ success: false, error: 'UserId e nuova password richiesti' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      if (newPassword.length < 6) {
        return new Response(
          JSON.stringify({ success: false, error: 'La password deve essere di almeno 6 caratteri' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      if (newPassword === TEMP_PASSWORD) {
        return new Response(
          JSON.stringify({ success: false, error: 'Non puoi usare la password temporanea' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      // Update password in auth
      const { error: updateAuthError } = await supabase.auth.admin.updateUserById(
        userId,
        { password: newPassword }
      );

      if (updateAuthError) {
        console.error('[reset-password] Error updating password:', updateAuthError);
        return new Response(
          JSON.stringify({ success: false, error: 'Errore durante l\'aggiornamento' }),
          { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      // Clear the must_change_password flag
      const { error: profileUpdateError } = await supabase
        .from('profiles')
        .update({ must_change_password: false })
        .eq('id', userId);

      if (profileUpdateError) {
        console.error('[reset-password] Error updating profile:', profileUpdateError);
      }

      console.log(`[reset-password] Password changed successfully for user: ${userId}`);

      return new Response(
        JSON.stringify({ success: true, message: 'Password aggiornata con successo' }),
        { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Action: Check if user must change password
    if (action === 'check-must-change') {
      if (!userId) {
        return new Response(
          JSON.stringify({ success: false, error: 'UserId richiesto' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      const { data: profile, error } = await supabase
        .from('profiles')
        .select('must_change_password')
        .eq('id', userId)
        .single();

      if (error) {
        console.error('[reset-password] Error checking profile:', error);
        return new Response(
          JSON.stringify({ success: false, error: 'Errore durante la verifica' }),
          { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      return new Response(
        JSON.stringify({ success: true, mustChangePassword: profile?.must_change_password || false }),
        { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    return new Response(
      JSON.stringify({ error: 'Azione non valida' }),
      { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('[reset-password] Error:', error);
    return new Response(
      JSON.stringify({ error: 'Errore interno del server' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
