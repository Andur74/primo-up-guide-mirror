import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { Resend } from "https://esm.sh/resend@2.0.0";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

const ADMIN_SECRET_KEY = "54321";
// Use Resend test domain for now - can be updated to primogroup.it once domain is verified
const FROM_EMAIL = "Egoless 2026 <onboarding@resend.dev>";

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

    const { action, inviteCode, adminKey, role, userId, clinicIds, firstName, lastName, email } = await req.json();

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

      // Send welcome email to all registered users
      if (resend && email && firstName) {
        try {
          // Load welcome template from database
          const { data: template } = await supabase
            .from('email_templates')
            .select('subject, html_content')
            .eq('name', 'welcome_egoless')
            .eq('is_active', true)
            .single();

          let emailSubject = 'Benvenuto in Egoless 2026! 🎯';
          let emailHtml = '';

          if (template) {
            // Use template from database with variable replacement
            emailSubject = template.subject.replace(/\{\{recipient_name\}\}/g, firstName);
            emailHtml = template.html_content.replace(/\{\{recipient_name\}\}/g, firstName);
          } else {
            // Fallback to hardcoded template
            emailHtml = `
              <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
                <div style="text-align: center; padding: 30px; background: linear-gradient(135deg, #1e3a5f, #2d5a87); border-radius: 12px;">
                  <h1 style="color: white; margin: 0; font-size: 28px;">Benvenuto in Egoless 2026! 🎯</h1>
                </div>
                <div style="padding: 30px 20px;">
                  <p style="font-size: 16px; color: #333;">Ciao <strong>${firstName}</strong>,</p>
                  <p style="font-size: 16px; color: #555; line-height: 1.6;">
                    La tua registrazione è stata completata con successo!
                  </p>
                  <p style="font-size: 16px; color: #555; line-height: 1.6;">
                    Egoless 2026 è il programma di formazione commerciale pensato per i Clinic Manager. 
                    Accedi all'app per scoprire tutti i contenuti formativi.
                  </p>
                  <div style="text-align: center; margin: 30px 0;">
                    <a href="https://egoless2026.lovable.app" 
                       style="background: #1e3a5f; color: white; padding: 14px 28px; text-decoration: none; border-radius: 8px; font-weight: bold;">
                      Accedi all'App
                    </a>
                  </div>
                  <p style="font-size: 14px; color: #888; margin-top: 30px;">
                    A presto,<br>
                    <strong>Il Team Egoless</strong>
                  </p>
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
        JSON.stringify({ success: true }),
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