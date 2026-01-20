import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { Resend } from "https://esm.sh/resend@2.0.0";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

const ADMIN_SECRET_KEY = "54321";
const CONFLICT_NOTIFICATION_EMAIL = "b.amorese@primogroup.it";
const FROM_EMAIL = "Primo Up <no-reply@primogroup.it>";

// Generate Primo Up username: initial_name.surname@centrides.it
function generateUsername(firstName: string, lastName: string): string {
  const initial = firstName.charAt(0).toLowerCase();
  const surname = lastName.toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "") // Remove accents
    .replace(/[^a-z]/g, ""); // Remove non-letters
  return `${initial}.${surname}@centrides.it`;
}

// Generate Primo Up password: FIRST_3_NAME + LAST_3_SURNAME + "2026!" (uppercase)
function generatePassword(firstName: string, lastName: string): string {
  const cleanFirst = firstName
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z]/g, "")
    .toUpperCase();
  const cleanLast = lastName
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z]/g, "")
    .toUpperCase();
  
  const first3 = cleanFirst.slice(0, 3).padEnd(3, 'X');
  // Get LAST 3 characters of surname instead of first 3
  const last3 = cleanLast.length >= 3 
    ? cleanLast.slice(-3) 
    : cleanLast.padStart(3, 'X');
  
  return `${first3}${last3}2026!`;
}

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

    const { action, inviteCode, adminKey, role, userId, clinicIds, hasPrimoUpCredentials, fiscalCode, firstName, lastName, email } = await req.json();

    console.log(`[validate-registration] Action: ${action}, Role: ${role}`);

    // Action: validate invite code
    if (action === 'validate-code') {
      if (!inviteCode) {
        return new Response(
          JSON.stringify({ valid: false, error: 'Codice invito richiesto' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      const { data: codeData, error: codeError } = await supabase
        .from('invitation_codes')
        .select('*')
        .eq('code', inviteCode.toUpperCase())
        .eq('is_active', true)
        .single();

      if (codeError || !codeData) {
        console.log(`[validate-registration] Invalid code: ${inviteCode}`);
        return new Response(
          JSON.stringify({ valid: false, error: 'Codice invito non valido o scaduto' }),
          { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      // Check if code has expired
      if (codeData.expires_at && new Date(codeData.expires_at) < new Date()) {
        console.log(`[validate-registration] Code expired: ${inviteCode}`);
        return new Response(
          JSON.stringify({ valid: false, error: 'Codice invito scaduto' }),
          { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      // Check if max uses reached
      if (codeData.max_uses !== null && codeData.current_uses >= codeData.max_uses) {
        console.log(`[validate-registration] Code max uses reached: ${inviteCode}`);
        return new Response(
          JSON.stringify({ valid: false, error: 'Codice invito esaurito' }),
          { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      console.log(`[validate-registration] Code valid: ${inviteCode}`);
      return new Response(
        JSON.stringify({ valid: true }),
        { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Action: validate admin key
    if (action === 'validate-admin') {
      if (role !== 'admin') {
        return new Response(
          JSON.stringify({ valid: true }),
          { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      if (!adminKey) {
        return new Response(
          JSON.stringify({ valid: false, error: 'Chiave admin richiesta' }),
          { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      if (adminKey !== ADMIN_SECRET_KEY) {
        console.log(`[validate-registration] Invalid admin key attempt`);
        return new Response(
          JSON.stringify({ valid: false, error: 'Chiave admin non valida' }),
          { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      console.log(`[validate-registration] Admin key validated`);
      return new Response(
        JSON.stringify({ valid: true }),
        { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Action: setup user data (role and clinic associations) - bypasses RLS
    if (action === 'setup-user-data') {
      if (!userId || !role) {
        return new Response(
          JSON.stringify({ success: false, error: 'UserId e ruolo richiesti' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      console.log(`[validate-registration] Setting up user data for user: ${userId}, role: ${role}`);

      // Insert user role using service role (bypasses RLS)
      const { error: roleError } = await supabase
        .from('user_roles')
        .insert({ user_id: userId, role: role });

      if (roleError) {
        console.error(`[validate-registration] Error inserting role:`, roleError);
        return new Response(
          JSON.stringify({ success: false, error: 'Errore durante l\'assegnazione del ruolo' }),
          { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      console.log(`[validate-registration] Role ${role} assigned to user ${userId}`);

      // Insert clinic associations if provided and role is not HQ or admin
      if (clinicIds && clinicIds.length > 0 && !['hq', 'admin'].includes(role)) {
        // Note: medico role also requires clinic associations, handled here
        const associations = clinicIds.map((clinicId: string, index: number) => ({
          user_id: userId,
          clinic_id: clinicId,
          is_primary: index === 0,
        }));

        const { error: clinicError } = await supabase
          .from('user_clinic_associations')
          .insert(associations);

        if (clinicError) {
          console.error(`[validate-registration] Error inserting clinic associations:`, clinicError);
        } else {
          console.log(`[validate-registration] ${associations.length} clinic associations created for user ${userId}`);
        }
      }

      // Handle Primo Up credentials generation
      let credentialsStatus = 'not_needed';
      let primoUpUsername: string | null = null;
      let primoUpPassword: string | null = null;

      if (hasPrimoUpCredentials === false && firstName && lastName) {
        // Generate credentials
        primoUpUsername = generateUsername(firstName, lastName);
        primoUpPassword = generatePassword(firstName, lastName);

        console.log(`[validate-registration] Generated username: ${primoUpUsername}`);

        // Check if username already exists
        const { data: existingUser } = await supabase
          .from('profiles')
          .select('id, primoup_username')
          .eq('primoup_username', primoUpUsername)
          .maybeSingle();

        if (existingUser) {
          // Conflict detected
          credentialsStatus = 'conflict';
          console.log(`[validate-registration] Username conflict detected: ${primoUpUsername}`);

          // Send conflict notification email
          if (resend) {
            try {
              await resend.emails.send({
                from: FROM_EMAIL,
                to: [CONFLICT_NOTIFICATION_EMAIL],
                subject: '[ATTENZIONE] Conflitto username Primo Up',
                html: `
                  <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                    <h2 style="color: #dc2626;">⚠️ Conflitto Username Primo Up</h2>
                    <p>È stato rilevato un conflitto nella generazione delle credenziali:</p>
                    <table style="border-collapse: collapse; width: 100%; margin: 20px 0;">
                      <tr style="background: #f3f4f6;">
                        <td style="padding: 10px; border: 1px solid #e5e7eb;"><strong>Utente</strong></td>
                        <td style="padding: 10px; border: 1px solid #e5e7eb;">${firstName} ${lastName}</td>
                      </tr>
                      <tr>
                        <td style="padding: 10px; border: 1px solid #e5e7eb;"><strong>Email</strong></td>
                        <td style="padding: 10px; border: 1px solid #e5e7eb;">${email}</td>
                      </tr>
                      <tr style="background: #f3f4f6;">
                        <td style="padding: 10px; border: 1px solid #e5e7eb;"><strong>Username richiesto</strong></td>
                        <td style="padding: 10px; border: 1px solid #e5e7eb;">${primoUpUsername} (già esistente)</td>
                      </tr>
                      <tr>
                        <td style="padding: 10px; border: 1px solid #e5e7eb;"><strong>Codice Fiscale</strong></td>
                        <td style="padding: 10px; border: 1px solid #e5e7eb;">${fiscalCode || 'Non fornito'}</td>
                      </tr>
                    </table>
                    <p style="color: #dc2626;"><strong>È necessario un intervento manuale per risolvere il conflitto.</strong></p>
                  </div>
                `,
              });
              console.log(`[validate-registration] Conflict notification sent to ${CONFLICT_NOTIFICATION_EMAIL}`);
            } catch (emailError) {
              console.error('[validate-registration] Error sending conflict notification:', emailError);
            }
          }
        } else {
          // No conflict, proceed with welcome email
          credentialsStatus = 'email_sent';

          if (resend && email) {
            try {
              // Load template from database
              const { data: template } = await supabase
                .from('email_templates')
                .select('subject, html_content')
                .eq('template_type', 'credentials_welcome')
                .eq('is_active', true)
                .single();

              let emailSubject = 'Benvenuto nel mondo Primo Up! 🎉';
              let emailHtml = '';

              if (template) {
                // Use template from database with variable replacement
                emailSubject = template.subject
                  .replace(/\{\{recipient_name\}\}/g, firstName)
                  .replace(/\{\{primoup_username\}\}/g, primoUpUsername)
                  .replace(/\{\{primoup_password\}\}/g, primoUpPassword);
                
                emailHtml = template.html_content
                  .replace(/\{\{recipient_name\}\}/g, firstName)
                  .replace(/\{\{primoup_username\}\}/g, primoUpUsername)
                  .replace(/\{\{primoup_password\}\}/g, primoUpPassword);
              } else {
                // Fallback to hardcoded template
                emailHtml = `
                  <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                    <div style="text-align: center; padding: 20px; background: linear-gradient(135deg, #3b82f6, #1d4ed8); color: white;">
                      <h1 style="margin: 0;">Benvenuto in Primo Up!</h1>
                    </div>
                    <div style="padding: 30px;">
                      <p style="font-size: 16px;">Caro/a <strong>${firstName}</strong>,</p>
                      <p>Ecco le tue credenziali per accedere all'area di prova:</p>
                      <div style="background: #f3f4f6; border-radius: 8px; padding: 20px; margin: 20px 0;">
                        <p style="margin: 5px 0;">📧 <strong>Username:</strong> ${primoUpUsername}</p>
                        <p style="margin: 5px 0;">🔑 <strong>Password:</strong> ${primoUpPassword}</p>
                      </div>
                      <p style="color: #ef4444; font-size: 14px;">La tua utenza verrà attivata entro 48 ore.</p>
                      <p style="margin-top: 30px;">A presto,<br><strong>Il Team Primo Up</strong></p>
                    </div>
                  </div>
                `;
              }

              await resend.emails.send({
                from: FROM_EMAIL,
                to: [email],
                subject: emailSubject,
                html: emailHtml,
              });
              console.log(`[validate-registration] Welcome email sent to ${email} using ${template ? 'DB template' : 'fallback'}`);
            } catch (emailError) {
              console.error('[validate-registration] Error sending welcome email:', emailError);
              // Don't fail registration if email fails
            }
          }
        }
      }

      // Update profile with credentials info
      const profileUpdate: Record<string, any> = {
        has_primoup_credentials: hasPrimoUpCredentials ?? true,
        credentials_status: credentialsStatus,
      };

      if (fiscalCode) {
        profileUpdate.fiscal_code = fiscalCode;
      }

      if (primoUpUsername && credentialsStatus !== 'conflict') {
        profileUpdate.primoup_username = primoUpUsername;
        profileUpdate.primoup_password = primoUpPassword;
        profileUpdate.welcome_email_sent_at = new Date().toISOString();
      }

      const { error: profileUpdateError } = await supabase
        .from('profiles')
        .update(profileUpdate)
        .eq('id', userId);

      if (profileUpdateError) {
        console.error('[validate-registration] Error updating profile:', profileUpdateError);
      }

      // Increment invite code usage
      if (inviteCode) {
        const { data: codeData } = await supabase
          .from('invitation_codes')
          .select('current_uses')
          .eq('code', inviteCode.toUpperCase())
          .single();

        if (codeData) {
          await supabase
            .from('invitation_codes')
            .update({ current_uses: (codeData.current_uses || 0) + 1 })
            .eq('code', inviteCode.toUpperCase());
          
          console.log(`[validate-registration] Invite code ${inviteCode} usage incremented`);
        }
      }

      return new Response(
        JSON.stringify({ success: true, credentialsStatus }),
        { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Action: complete registration (increment invite code usage) - legacy, kept for compatibility
    if (action === 'complete-registration') {
      if (!inviteCode) {
        return new Response(
          JSON.stringify({ success: false, error: 'Codice invito richiesto' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      // Get current uses and increment
      const { data: codeData } = await supabase
        .from('invitation_codes')
        .select('current_uses')
        .eq('code', inviteCode.toUpperCase())
        .single();

      if (codeData) {
        await supabase
          .from('invitation_codes')
          .update({ current_uses: (codeData.current_uses || 0) + 1 })
          .eq('code', inviteCode.toUpperCase());
      }

      console.log(`[validate-registration] Registration completed for code: ${inviteCode}`);
      return new Response(
        JSON.stringify({ success: true }),
        { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    return new Response(
      JSON.stringify({ error: 'Azione non valida' }),
      { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('[validate-registration] Error:', error);
    return new Response(
      JSON.stringify({ error: 'Errore interno del server' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});