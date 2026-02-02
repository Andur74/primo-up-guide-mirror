import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { Resend } from "https://esm.sh/resend@2.0.0";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const resend = new Resend(Deno.env.get("RESEND_API_KEY"));

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const FROM_EMAIL = "Egoless 2026 <no-reply@primogroup.it>";

interface TrainingData {
  event_date: string;
  start_time: string;
  end_time: string;
  location: string;
  trainer: string;
  event_type: string;
  clinic_name?: string;
}

interface ParticipantInfo {
  name: string;
  email: string;
  isRegistered?: boolean;
}

interface RoleplayData {
  date: string;
  time: string;
  location_type: 'physical' | 'teams';
  location: string;
  tutor_name: string;
  group_name: string;
  month_name: string;
  has_teams_link?: boolean;
  teams_link?: string;
  is_reminder_7d?: boolean;
  is_reminder_1d?: boolean;
}

interface SendEmailRequest {
  action: string;
  to?: string;
  subject?: string;
  html_content?: string;
  template_type?: string;
  variables?: Record<string, string>;
  recipients?: Array<{ email: string; name: string; variables?: Record<string, string> }>;
  newsletter_id?: string;
  // Training specific
  training_data?: TrainingData;
  participant?: ParticipantInfo;
  participants?: ParticipantInfo[];
  // For date change
  old_date?: string;
  new_date?: string;
  // Roleplay specific
  roleplay_data?: RoleplayData;
  admin_emails?: string[];
}

// Replace template variables
function replaceVariables(content: string, variables: Record<string, string>): string {
  let result = content;
  for (const [key, value] of Object.entries(variables)) {
    const regex = new RegExp(`\\{\\{${key}\\}\\}`, 'g');
    result = result.replace(regex, value || '');
  }
  return result;
}

serve(async (req: Request): Promise<Response> => {
  // Handle CORS preflight requests
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const body: SendEmailRequest = await req.json();
    console.log("Received request:", JSON.stringify(body));

    const { action } = body;

    // ============== ROLEPLAY INVITATION ==============
    if (action === "send-roleplay-invitation") {
      const { roleplay_data, participants } = body;

      if (!roleplay_data || !participants || participants.length === 0) {
        throw new Error("roleplay_data and participants are required");
      }

      console.log(`Sending roleplay invitation to ${participants.length} participants`);

      let sentCount = 0;
      let failedCount = 0;

      for (const participant of participants) {
        if (!participant.email) continue;

        try {
          const locationSection = roleplay_data.location_type === 'teams' 
            ? `
              <tr>
                <td style="padding: 8px 0; color: #666;">📍 Modalità</td>
                <td style="padding: 8px 0; color: #333; font-weight: bold;">Riunione Microsoft Teams</td>
              </tr>
              <tr>
                <td colspan="2" style="padding: 8px 0;">
                  <div style="background: #fffbeb; border: 1px solid #fcd34d; border-radius: 8px; padding: 12px; color: #92400e; font-size: 14px;">
                    ℹ️ Il link per il collegamento sarà inviato nei prossimi giorni con il reminder.
                  </div>
                </td>
              </tr>
            `
            : `
              <tr>
                <td style="padding: 8px 0; color: #666;">📍 Luogo</td>
                <td style="padding: 8px 0; color: #333; font-weight: bold;">${roleplay_data.location}</td>
              </tr>
            `;

          const htmlContent = `
            <!DOCTYPE html>
            <html>
            <head>
              <meta charset="utf-8">
              <meta name="viewport" content="width=device-width, initial-scale=1.0">
            </head>
            <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; margin: 0; padding: 0; background: #f5f5f5;">
              <div style="max-width: 600px; margin: 0 auto; background: white;">
                <div style="background: linear-gradient(135deg, #8b5cf6, #7c3aed); padding: 30px; text-align: center;">
                  <h1 style="color: white; margin: 0; font-size: 24px;">🎭 Convocazione Role Play</h1>
                  <p style="color: rgba(255,255,255,0.9); margin: 10px 0 0;">Programma Egoless 2026</p>
                </div>
                
                <div style="padding: 30px;">
                  <p style="font-size: 16px; color: #333;">Ciao <strong>${participant.name}</strong>,</p>
                  
                  <p style="color: #555;">Sei convocato/a per la sessione Role Play del mese di <strong>${roleplay_data.month_name}</strong>.</p>
                  
                  <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 20px; margin: 20px 0;">
                    <table style="width: 100%; border-collapse: collapse;">
                      <tr>
                        <td style="padding: 8px 0; color: #666; width: 100px;">📅 Data</td>
                        <td style="padding: 8px 0; color: #333; font-weight: bold;">${roleplay_data.date}</td>
                      </tr>
                      <tr>
                        <td style="padding: 8px 0; color: #666;">⏰ Ora</td>
                        <td style="padding: 8px 0; color: #333; font-weight: bold;">${roleplay_data.time}</td>
                      </tr>
                      ${locationSection}
                      <tr>
                        <td style="padding: 8px 0; color: #666;">👨‍🏫 Tutor</td>
                        <td style="padding: 8px 0; color: #333; font-weight: bold;">${roleplay_data.tutor_name}</td>
                      </tr>
                      <tr>
                        <td style="padding: 8px 0; color: #666;">👥 Gruppo</td>
                        <td style="padding: 8px 0; color: #333; font-weight: bold;">${roleplay_data.group_name}</td>
                      </tr>
                    </table>
                  </div>
                  
                  <p style="color: #555; margin-top: 25px;">Ti aspettiamo!</p>
                  
                  <p style="margin-top: 30px; color: #333;">
                    A presto,<br>
                    <strong>Il Team Egoless 2026</strong>
                  </p>
                </div>
                
                <div style="background: #f8fafc; padding: 20px; text-align: center; border-top: 1px solid #e2e8f0;">
                  <p style="margin: 0; color: #999; font-size: 12px;">
                    Questa email è stata inviata automaticamente da Primo Up Academy.
                  </p>
                </div>
              </div>
            </body>
            </html>
          `;

          await resend.emails.send({
            from: FROM_EMAIL,
            to: [participant.email],
            subject: `🎭 Convocazione Role Play - ${roleplay_data.date}`,
            html: htmlContent,
          });

          sentCount++;
          console.log(`Roleplay invitation sent to ${participant.email}`);
        } catch (error: any) {
          failedCount++;
          console.error(`Failed to send roleplay invitation to ${participant.email}:`, error);
        }
      }

      return new Response(
        JSON.stringify({ success: true, sent_count: sentCount, failed_count: failedCount }),
        { status: 200, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    // ============== ROLEPLAY TEAMS LINK REQUEST TO ADMIN ==============
    if (action === "send-roleplay-teams-request") {
      const { roleplay_data, admin_emails } = body;

      if (!roleplay_data || !admin_emails || admin_emails.length === 0) {
        throw new Error("roleplay_data and admin_emails are required");
      }

      console.log(`Sending Teams link request to ${admin_emails.length} admins`);

      let sentCount = 0;
      let failedCount = 0;

      for (const adminEmail of admin_emails) {
        try {
          const htmlContent = `
            <!DOCTYPE html>
            <html>
            <head>
              <meta charset="utf-8">
              <meta name="viewport" content="width=device-width, initial-scale=1.0">
            </head>
            <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; margin: 0; padding: 0; background: #f5f5f5;">
              <div style="max-width: 600px; margin: 0 auto; background: white;">
                <div style="background: linear-gradient(135deg, #0078d4, #0063b1); padding: 30px; text-align: center;">
                  <h1 style="color: white; margin: 0; font-size: 24px;">🗓 Richiesta Evento Teams</h1>
                  <p style="color: rgba(255,255,255,0.9); margin: 10px 0 0;">Role Play Egoless</p>
                </div>
                
                <div style="padding: 30px;">
                  <p style="font-size: 16px; color: #333;">Ciao Admin,</p>
                  
                  <p style="color: #555;">È stata programmata una nuova sessione Role Play che richiede la creazione di un evento <strong>Microsoft Teams</strong>.</p>
                  
                  <div style="background: #f0f9ff; border: 1px solid #bae6fd; border-radius: 12px; padding: 20px; margin: 20px 0;">
                    <h3 style="margin: 0 0 15px; color: #0369a1;">📋 Dettagli Sessione</h3>
                    <table style="width: 100%; border-collapse: collapse;">
                      <tr>
                        <td style="padding: 8px 0; color: #666; width: 100px;">📅 Data</td>
                        <td style="padding: 8px 0; color: #333; font-weight: bold;">${roleplay_data.date}</td>
                      </tr>
                      <tr>
                        <td style="padding: 8px 0; color: #666;">⏰ Ora</td>
                        <td style="padding: 8px 0; color: #333; font-weight: bold;">${roleplay_data.time}</td>
                      </tr>
                      <tr>
                        <td style="padding: 8px 0; color: #666;">👥 Gruppo</td>
                        <td style="padding: 8px 0; color: #333; font-weight: bold;">${roleplay_data.group_name}</td>
                      </tr>
                      <tr>
                        <td style="padding: 8px 0; color: #666;">👨‍🏫 Tutor</td>
                        <td style="padding: 8px 0; color: #333; font-weight: bold;">${roleplay_data.tutor_name}</td>
                      </tr>
                      <tr>
                        <td style="padding: 8px 0; color: #666;">📚 Mese</td>
                        <td style="padding: 8px 0; color: #333; font-weight: bold;">${roleplay_data.month_name}</td>
                      </tr>
                    </table>
                  </div>
                  
                  <div style="background: #fef3c7; border: 1px solid #f59e0b; border-radius: 8px; padding: 15px; margin: 20px 0;">
                    <p style="margin: 0; color: #92400e; font-weight: bold;">⚠️ Azione Richiesta</p>
                    <p style="margin: 10px 0 0; color: #78350f;">
                      Crea l'evento Teams e inserisci il link nell'area admin delle sessioni Role Play.
                    </p>
                  </div>
                  
                  <p style="margin-top: 30px; color: #333;">
                    Grazie,<br>
                    <strong>Sistema Automatico Egoless</strong>
                  </p>
                </div>
                
                <div style="background: #f8fafc; padding: 20px; text-align: center; border-top: 1px solid #e2e8f0;">
                  <p style="margin: 0; color: #999; font-size: 12px;">
                    Questa email è stata inviata automaticamente da Primo Up Academy.
                  </p>
                </div>
              </div>
            </body>
            </html>
          `;

          await resend.emails.send({
            from: FROM_EMAIL,
            to: [adminEmail],
            subject: `🗓 Richiesta evento Teams - Role Play ${roleplay_data.group_name} del ${roleplay_data.date}`,
            html: htmlContent,
          });

          sentCount++;
          console.log(`Teams request sent to admin ${adminEmail}`);
        } catch (error: any) {
          failedCount++;
          console.error(`Failed to send Teams request to ${adminEmail}:`, error);
        }
      }

      return new Response(
        JSON.stringify({ success: true, sent_count: sentCount, failed_count: failedCount }),
        { status: 200, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    // ============== ROLEPLAY REMINDER (7 days or 1 day) ==============
    if (action === "send-roleplay-reminder") {
      const { roleplay_data, participants } = body;

      if (!roleplay_data || !participants || participants.length === 0) {
        throw new Error("roleplay_data and participants are required");
      }

      const reminderType = roleplay_data.is_reminder_1d ? "1 giorno" : "7 giorni";
      console.log(`Sending roleplay reminder (${reminderType}) to ${participants.length} participants`);

      let sentCount = 0;
      let failedCount = 0;

      for (const participant of participants) {
        if (!participant.email) continue;

        try {
          const teamsLinkSection = roleplay_data.location_type === 'teams' && roleplay_data.teams_link
            ? `
              <tr>
                <td colspan="2" style="padding: 12px 0;">
                  <a href="${roleplay_data.teams_link}" 
                     style="display: inline-block; background: #0078d4; color: white; padding: 12px 24px; border-radius: 8px; text-decoration: none; font-weight: bold;">
                    🔗 Collegati su Teams
                  </a>
                </td>
              </tr>
            `
            : roleplay_data.location_type === 'teams'
            ? `
              <tr>
                <td colspan="2" style="padding: 8px 0;">
                  <div style="background: #fef3c7; border: 1px solid #f59e0b; border-radius: 8px; padding: 12px; color: #92400e; font-size: 14px;">
                    ⚠️ Il link Teams non è ancora disponibile. Verrà comunicato a breve.
                  </div>
                </td>
              </tr>
            `
            : '';

          const locationInfo = roleplay_data.location_type === 'teams' 
            ? 'Riunione Microsoft Teams'
            : roleplay_data.location;

          const urgencyBanner = roleplay_data.is_reminder_1d
            ? `<div style="background: #fef2f2; border: 1px solid #fecaca; border-radius: 8px; padding: 12px; margin-bottom: 20px; text-align: center;">
                <strong style="color: #dc2626;">⏰ DOMANI!</strong>
               </div>`
            : '';

          const headerColor = roleplay_data.is_reminder_1d 
            ? 'linear-gradient(135deg, #f59e0b, #d97706)'
            : 'linear-gradient(135deg, #8b5cf6, #7c3aed)';

          const htmlContent = `
            <!DOCTYPE html>
            <html>
            <head>
              <meta charset="utf-8">
              <meta name="viewport" content="width=device-width, initial-scale=1.0">
            </head>
            <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; margin: 0; padding: 0; background: #f5f5f5;">
              <div style="max-width: 600px; margin: 0 auto; background: white;">
                <div style="background: ${headerColor}; padding: 30px; text-align: center;">
                  <h1 style="color: white; margin: 0; font-size: 24px;">⏰ Reminder Role Play</h1>
                  <p style="color: rgba(255,255,255,0.9); margin: 10px 0 0;">${roleplay_data.is_reminder_1d ? 'Domani!' : 'Tra 7 giorni'}</p>
                </div>
                
                <div style="padding: 30px;">
                  ${urgencyBanner}
                  
                  <p style="font-size: 16px; color: #333;">Ciao <strong>${participant.name}</strong>,</p>
                  
                  <p style="color: #555;">Ti ricordiamo la sessione Role Play in programma:</p>
                  
                  <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 20px; margin: 20px 0;">
                    <table style="width: 100%; border-collapse: collapse;">
                      <tr>
                        <td style="padding: 8px 0; color: #666; width: 100px;">📅 Data</td>
                        <td style="padding: 8px 0; color: #333; font-weight: bold;">${roleplay_data.date}</td>
                      </tr>
                      <tr>
                        <td style="padding: 8px 0; color: #666;">⏰ Ora</td>
                        <td style="padding: 8px 0; color: #333; font-weight: bold;">${roleplay_data.time}</td>
                      </tr>
                      <tr>
                        <td style="padding: 8px 0; color: #666;">📍 Luogo</td>
                        <td style="padding: 8px 0; color: #333; font-weight: bold;">${locationInfo}</td>
                      </tr>
                      <tr>
                        <td style="padding: 8px 0; color: #666;">👨‍🏫 Tutor</td>
                        <td style="padding: 8px 0; color: #333; font-weight: bold;">${roleplay_data.tutor_name}</td>
                      </tr>
                      ${teamsLinkSection}
                    </table>
                  </div>
                  
                  <p style="color: #555; margin-top: 25px;">Ti aspettiamo!</p>
                  
                  <p style="margin-top: 30px; color: #333;">
                    A presto,<br>
                    <strong>Il Team Egoless 2026</strong>
                  </p>
                </div>
                
                <div style="background: #f8fafc; padding: 20px; text-align: center; border-top: 1px solid #e2e8f0;">
                  <p style="margin: 0; color: #999; font-size: 12px;">
                    Questa email è stata inviata automaticamente da Primo Up Academy.
                  </p>
                </div>
              </div>
            </body>
            </html>
          `;

          const subjectPrefix = roleplay_data.is_reminder_1d ? "⏰ DOMANI" : "⏰ Reminder";
          await resend.emails.send({
            from: FROM_EMAIL,
            to: [participant.email],
            subject: `${subjectPrefix} Role Play - ${roleplay_data.date}`,
            html: htmlContent,
          });

          sentCount++;
          console.log(`Roleplay reminder sent to ${participant.email}`);
        } catch (error: any) {
          failedCount++;
          console.error(`Failed to send roleplay reminder to ${participant.email}:`, error);
        }
      }

      return new Response(
        JSON.stringify({ success: true, sent_count: sentCount, failed_count: failedCount }),
        { status: 200, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    // ============== EXISTING ACTIONS ==============

    if (action === "send-single" || action === "send-test") {
      // Send a single email
      let subject = body.subject || "";
      let htmlContent = body.html_content || "";

      // If template_type is provided, load template from DB
      if (body.template_type) {
        const { data: template, error: templateError } = await supabase
          .from("email_templates")
          .select("*")
          .eq("template_type", body.template_type)
          .single();

        if (templateError) {
          console.error("Error loading template:", templateError);
          throw new Error(`Template not found: ${body.template_type}`);
        }

        subject = template.subject;
        htmlContent = template.html_content;
      }

      // Replace variables
      if (body.variables) {
        subject = replaceVariables(subject, body.variables);
        htmlContent = replaceVariables(htmlContent, body.variables);
      }

      if (!body.to) {
        throw new Error("Recipient email (to) is required");
      }

      console.log(`Sending email to ${body.to} with subject: ${subject}`);

      const emailResponse = await resend.emails.send({
        from: FROM_EMAIL,
        to: [body.to],
        subject: subject,
        html: htmlContent,
      });

      console.log("Email sent successfully:", emailResponse);

      return new Response(
        JSON.stringify({ success: true, data: emailResponse }),
        {
          status: 200,
          headers: { "Content-Type": "application/json", ...corsHeaders },
        }
      );
    }

    if (action === "send-newsletter") {
      // Send newsletter to multiple recipients
      const { recipients, subject, html_content, newsletter_id } = body;

      if (!recipients || recipients.length === 0) {
        throw new Error("Recipients array is required for newsletter");
      }

      if (!subject || !html_content) {
        throw new Error("Subject and html_content are required for newsletter");
      }

      console.log(`Sending newsletter to ${recipients.length} recipients`);

      let sentCount = 0;
      let failedCount = 0;
      const errors: string[] = [];

      for (const recipient of recipients) {
        try {
          // Replace variables for each recipient
          const personalizedHtml = replaceVariables(html_content, {
            recipient_name: recipient.name || "Utente",
            ...recipient.variables,
          });
          const personalizedSubject = replaceVariables(subject, {
            recipient_name: recipient.name || "Utente",
            ...recipient.variables,
          });

          await resend.emails.send({
            from: FROM_EMAIL,
            to: [recipient.email],
            subject: personalizedSubject,
            html: personalizedHtml,
          });

          sentCount++;
          console.log(`Email sent to ${recipient.email}`);
        } catch (error: any) {
          failedCount++;
          errors.push(`${recipient.email}: ${error.message}`);
          console.error(`Failed to send to ${recipient.email}:`, error);
        }
      }

      // Update newsletter_sends record if provided
      if (newsletter_id) {
        await supabase
          .from("newsletter_sends")
          .update({
            sent_count: sentCount,
            failed_count: failedCount,
            status: failedCount === 0 ? "completed" : "partial",
            completed_at: new Date().toISOString(),
          })
          .eq("id", newsletter_id);
      }

      return new Response(
        JSON.stringify({
          success: true,
          sent_count: sentCount,
          failed_count: failedCount,
          errors: errors.length > 0 ? errors : undefined,
        }),
        {
          status: 200,
          headers: { "Content-Type": "application/json", ...corsHeaders },
        }
      );
    }

    if (action === "send-training-invitation") {
      const { training_data, participant } = body;

      if (!training_data || !participant) {
        throw new Error("training_data and participant are required for training invitation");
      }

      console.log(`Sending training invitation to ${participant.email}`);

      // Try to load template from database
      const { data: template } = await supabase
        .from("email_templates")
        .select("*")
        .eq("template_type", "training_invitation")
        .eq("is_active", true)
        .single();

      // Format date
      const eventDate = new Date(training_data.event_date);
      const dateFormatted = eventDate.toLocaleDateString("it-IT", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
      });

      const eventTypeLabel = training_data.event_type === "aula" ? "Formazione in Aula" : "Formazione in Clinica";
      const eventTypeColor = training_data.event_type === "aula" ? "#3b82f6" : "#22c55e";

      // Default registration URL
      const registrationUrl = "https://primoup-des.lovable.app/auth";

      let htmlContent: string;
      let subject: string;

      if (template) {
        // Use template from database
        const variables: Record<string, string> = {
          participant_name: participant.name,
          event_date: dateFormatted,
          event_type: eventTypeLabel,
          event_type_color: eventTypeColor,
          start_time: training_data.start_time.slice(0, 5),
          end_time: training_data.end_time.slice(0, 5),
          location: training_data.location,
          trainer: training_data.trainer,
          clinic_name: training_data.clinic_name || "",
          clinic_row: training_data.clinic_name ? `
            <tr>
              <td style="padding: 8px 0; color: #666;">🏥 Clinica</td>
              <td style="padding: 8px 0; color: #333; font-weight: bold;">${training_data.clinic_name}</td>
            </tr>
          ` : "",
          registration_url: registrationUrl,
          registration_section: !participant.isRegistered ? `
            <div style="background: linear-gradient(135deg, #1d4ed8, #3b82f6); border-radius: 12px; padding: 25px; margin: 25px 0; color: white;">
              <h2 style="margin: 0 0 15px 0; font-size: 20px;">🚀 Registrati a Primo Up Academy!</h2>
              <p style="margin: 0 0 15px 0; opacity: 0.9;">
                Accedi a tutorial esclusivi, materiali formativi, resta aggiornato sulle novità e gestisci il tuo percorso formativo direttamente dall'app.
              </p>
              <ul style="margin: 0 0 20px 0; padding-left: 20px; opacity: 0.9;">
                <li>📚 Tutorial e guide step-by-step</li>
                <li>📅 Calendario formazioni personale</li>
                <li>🔔 Notifiche per non perdere nessun aggiornamento</li>
                <li>📱 Accesso da qualsiasi dispositivo</li>
              </ul>
              <a href="${registrationUrl}" 
                 style="display: inline-block; background: white; color: #1d4ed8; padding: 12px 25px; border-radius: 8px; text-decoration: none; font-weight: bold;">
                Registrati ora →
              </a>
            </div>
          ` : "",
        };

        subject = replaceVariables(template.subject, variables);
        htmlContent = replaceVariables(template.html_content, variables);
      } else {
        // Use default hardcoded template
        const registrationSection = !participant.isRegistered ? `
          <div style="background: linear-gradient(135deg, #1d4ed8, #3b82f6); border-radius: 12px; padding: 25px; margin: 25px 0; color: white;">
            <h2 style="margin: 0 0 15px 0; font-size: 20px;">🚀 Registrati a Primo Up Academy!</h2>
            <p style="margin: 0 0 15px 0; opacity: 0.9;">
              Accedi a tutorial esclusivi, materiali formativi, resta aggiornato sulle novità e gestisci il tuo percorso formativo direttamente dall'app.
            </p>
            <ul style="margin: 0 0 20px 0; padding-left: 20px; opacity: 0.9;">
              <li>📚 Tutorial e guide step-by-step</li>
              <li>📅 Calendario formazioni personale</li>
              <li>🔔 Notifiche per non perdere nessun aggiornamento</li>
              <li>📱 Accesso da qualsiasi dispositivo</li>
            </ul>
            <a href="${registrationUrl}" 
               style="display: inline-block; background: white; color: #1d4ed8; padding: 12px 25px; border-radius: 8px; text-decoration: none; font-weight: bold;">
              Registrati ora →
            </a>
          </div>
        ` : '';

        subject = `📅 Formazione: ${dateFormatted} - ${training_data.location}`;
        htmlContent = `
          <!DOCTYPE html>
          <html>
          <head>
            <meta charset="utf-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
          </head>
          <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; margin: 0; padding: 0; background: #f5f5f5;">
            <div style="max-width: 600px; margin: 0 auto; background: white;">
              <!-- Header -->
              <div style="background: linear-gradient(135deg, #22c55e, #16a34a); padding: 30px; text-align: center;">
                <h1 style="color: white; margin: 0; font-size: 24px;">📅 Sei stato inserito in una formazione!</h1>
              </div>
              
              <!-- Content -->
              <div style="padding: 30px;">
                <p style="font-size: 16px; color: #333;">Ciao <strong>${participant.name}</strong>,</p>
                
                <p style="color: #555;">Sei stato inserito in una sessione di formazione. Ecco i dettagli:</p>
                
                <!-- Event Details Card -->
                <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 20px; margin: 20px 0;">
                  <div style="margin-bottom: 15px;">
                    <span style="display: inline-block; background: ${eventTypeColor}; color: white; padding: 4px 12px; border-radius: 20px; font-size: 12px; font-weight: bold;">
                      ${eventTypeLabel}
                    </span>
                  </div>
                  
                  <table style="width: 100%; border-collapse: collapse;">
                    <tr>
                      <td style="padding: 8px 0; color: #666; width: 100px;">📅 Data</td>
                      <td style="padding: 8px 0; color: #333; font-weight: bold;">${dateFormatted}</td>
                    </tr>
                    <tr>
                      <td style="padding: 8px 0; color: #666;">⏰ Orario</td>
                      <td style="padding: 8px 0; color: #333; font-weight: bold;">${training_data.start_time.slice(0, 5)} - ${training_data.end_time.slice(0, 5)}</td>
                    </tr>
                    <tr>
                      <td style="padding: 8px 0; color: #666;">📍 Luogo</td>
                      <td style="padding: 8px 0; color: #333; font-weight: bold;">${training_data.location}</td>
                    </tr>
                    <tr>
                      <td style="padding: 8px 0; color: #666;">👨‍🏫 Formatore</td>
                      <td style="padding: 8px 0; color: #333; font-weight: bold;">${training_data.trainer}</td>
                    </tr>
                    ${training_data.clinic_name ? `
                    <tr>
                      <td style="padding: 8px 0; color: #666;">🏥 Clinica</td>
                      <td style="padding: 8px 0; color: #333; font-weight: bold;">${training_data.clinic_name}</td>
                    </tr>
                    ` : ''}
                  </table>
                </div>

                ${registrationSection}
                
                <p style="color: #555; margin-top: 25px;">Ti aspettiamo!</p>
                
                <p style="margin-top: 30px; color: #333;">
                  A presto,<br>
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
          </html>
        `;
      }

      const emailResponse = await resend.emails.send({
        from: FROM_EMAIL,
        to: [participant.email],
        subject: subject,
        html: htmlContent,
      });

      console.log("Training invitation sent successfully:", emailResponse);

      return new Response(
        JSON.stringify({ success: true, data: emailResponse }),
        {
          status: 200,
          headers: { "Content-Type": "application/json", ...corsHeaders },
        }
      );
    }

    // Handle training cancellation notification
    if (action === "send-training-cancellation") {
      const { training_data, participants } = body;

      if (!training_data || !participants || participants.length === 0) {
        throw new Error("training_data and participants are required for training cancellation");
      }

      console.log(`Sending training cancellation to ${participants.length} participants`);

      const eventDate = new Date(training_data.event_date);
      const dateFormatted = eventDate.toLocaleDateString("it-IT", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
      });

      let sentCount = 0;
      let failedCount = 0;

      for (const participant of participants) {
        if (!participant.email) continue;

        try {
          const htmlContent = `
            <!DOCTYPE html>
            <html>
            <head>
              <meta charset="utf-8">
              <meta name="viewport" content="width=device-width, initial-scale=1.0">
            </head>
            <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; margin: 0; padding: 0; background: #f5f5f5;">
              <div style="max-width: 600px; margin: 0 auto; background: white;">
                <div style="background: linear-gradient(135deg, #dc2626, #b91c1c); padding: 30px; text-align: center;">
                  <h1 style="color: white; margin: 0; font-size: 24px;">❌ Formazione Annullata</h1>
                </div>
                
                <div style="padding: 30px;">
                  <p style="font-size: 16px; color: #333;">Ciao <strong>${participant.name}</strong>,</p>
                  
                  <p style="color: #555;">Ti informiamo che la seguente sessione di formazione è stata <strong style="color: #dc2626;">annullata</strong>:</p>
                  
                  <div style="background: #fef2f2; border: 1px solid #fecaca; border-radius: 12px; padding: 20px; margin: 20px 0;">
                    <table style="width: 100%; border-collapse: collapse;">
                      <tr>
                        <td style="padding: 8px 0; color: #666; width: 100px;">📅 Data</td>
                        <td style="padding: 8px 0; color: #333; font-weight: bold;">${dateFormatted}</td>
                      </tr>
                      <tr>
                        <td style="padding: 8px 0; color: #666;">⏰ Orario</td>
                        <td style="padding: 8px 0; color: #333; font-weight: bold;">${training_data.start_time.slice(0, 5)} - ${training_data.end_time.slice(0, 5)}</td>
                      </tr>
                      <tr>
                        <td style="padding: 8px 0; color: #666;">📍 Luogo</td>
                        <td style="padding: 8px 0; color: #333; font-weight: bold;">${training_data.location}</td>
                      </tr>
                      ${training_data.clinic_name ? `
                      <tr>
                        <td style="padding: 8px 0; color: #666;">🏥 Clinica</td>
                        <td style="padding: 8px 0; color: #333; font-weight: bold;">${training_data.clinic_name}</td>
                      </tr>
                      ` : ''}
                    </table>
                  </div>
                  
                  <p style="color: #555;">Ci scusiamo per l'inconveniente. Sarai ricontattato per la riprogrammazione.</p>
                  
                  <p style="margin-top: 30px; color: #333;">
                    A presto,<br>
                    <strong>Il Team Primo Up</strong>
                  </p>
                </div>
                
                <div style="background: #f8fafc; padding: 20px; text-align: center; border-top: 1px solid #e2e8f0;">
                  <p style="margin: 0; color: #999; font-size: 12px;">
                    Questa email è stata inviata automaticamente da Primo Up Academy.
                  </p>
                </div>
              </div>
            </body>
            </html>
          `;

          await resend.emails.send({
            from: FROM_EMAIL,
            to: [participant.email],
            subject: `❌ Formazione Annullata - ${dateFormatted}`,
            html: htmlContent,
          });

          sentCount++;
          console.log(`Cancellation email sent to ${participant.email}`);
        } catch (error: any) {
          failedCount++;
          console.error(`Failed to send cancellation to ${participant.email}:`, error);
        }
      }

      return new Response(
        JSON.stringify({ success: true, sent_count: sentCount, failed_count: failedCount }),
        { status: 200, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    // Handle training date change notification
    if (action === "send-training-date-changed") {
      const { training_data, participants, old_date, new_date } = body;

      if (!training_data || !participants || participants.length === 0 || !old_date || !new_date) {
        throw new Error("training_data, participants, old_date and new_date are required");
      }

      console.log(`Sending date change notification to ${participants.length} participants`);

      const oldDateFormatted = new Date(old_date).toLocaleDateString("it-IT", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
      });

      const newDateFormatted = new Date(new_date).toLocaleDateString("it-IT", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
      });

      let sentCount = 0;
      let failedCount = 0;

      for (const participant of participants) {
        if (!participant.email) continue;

        try {
          const htmlContent = `
            <!DOCTYPE html>
            <html>
            <head>
              <meta charset="utf-8">
              <meta name="viewport" content="width=device-width, initial-scale=1.0">
            </head>
            <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; margin: 0; padding: 0; background: #f5f5f5;">
              <div style="max-width: 600px; margin: 0 auto; background: white;">
                <div style="background: linear-gradient(135deg, #f59e0b, #d97706); padding: 30px; text-align: center;">
                  <h1 style="color: white; margin: 0; font-size: 24px;">📅 Cambio Data Formazione</h1>
                </div>
                
                <div style="padding: 30px;">
                  <p style="font-size: 16px; color: #333;">Ciao <strong>${participant.name}</strong>,</p>
                  
                  <p style="color: #555;">Ti informiamo che la data della tua formazione è stata modificata:</p>
                  
                  <div style="display: flex; gap: 20px; margin: 20px 0;">
                    <div style="flex: 1; background: #fef2f2; border: 1px solid #fecaca; border-radius: 12px; padding: 15px; text-align: center;">
                      <p style="margin: 0; color: #999; font-size: 12px; text-transform: uppercase;">Data Precedente</p>
                      <p style="margin: 5px 0 0; color: #dc2626; font-weight: bold; text-decoration: line-through;">${oldDateFormatted}</p>
                    </div>
                    <div style="flex: 1; background: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 12px; padding: 15px; text-align: center;">
                      <p style="margin: 0; color: #999; font-size: 12px; text-transform: uppercase;">Nuova Data</p>
                      <p style="margin: 5px 0 0; color: #16a34a; font-weight: bold;">${newDateFormatted}</p>
                    </div>
                  </div>
                  
                  <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 20px; margin: 20px 0;">
                    <p style="margin: 0 0 15px; font-weight: bold; color: #333;">Dettagli evento:</p>
                    <table style="width: 100%; border-collapse: collapse;">
                      <tr>
                        <td style="padding: 8px 0; color: #666;">⏰ Orario</td>
                        <td style="padding: 8px 0; color: #333; font-weight: bold;">${training_data.start_time.slice(0, 5)} - ${training_data.end_time.slice(0, 5)}</td>
                      </tr>
                      <tr>
                        <td style="padding: 8px 0; color: #666;">📍 Luogo</td>
                        <td style="padding: 8px 0; color: #333; font-weight: bold;">${training_data.location}</td>
                      </tr>
                      <tr>
                        <td style="padding: 8px 0; color: #666;">👨‍🏫 Formatore</td>
                        <td style="padding: 8px 0; color: #333; font-weight: bold;">${training_data.trainer}</td>
                      </tr>
                      ${training_data.clinic_name ? `
                      <tr>
                        <td style="padding: 8px 0; color: #666;">🏥 Clinica</td>
                        <td style="padding: 8px 0; color: #333; font-weight: bold;">${training_data.clinic_name}</td>
                      </tr>
                      ` : ''}
                    </table>
                  </div>
                  
                  <p style="color: #555;">Ti preghiamo di prendere nota della nuova data.</p>
                  
                  <p style="margin-top: 30px; color: #333;">
                    A presto,<br>
                    <strong>Il Team Primo Up</strong>
                  </p>
                </div>
                
                <div style="background: #f8fafc; padding: 20px; text-align: center; border-top: 1px solid #e2e8f0;">
                  <p style="margin: 0; color: #999; font-size: 12px;">
                    Questa email è stata inviata automaticamente da Primo Up Academy.
                  </p>
                </div>
              </div>
            </body>
            </html>
          `;

          await resend.emails.send({
            from: FROM_EMAIL,
            to: [participant.email],
            subject: `📅 Cambio Data Formazione - ${newDateFormatted}`,
            html: htmlContent,
          });

          sentCount++;
          console.log(`Date change email sent to ${participant.email}`);
        } catch (error: any) {
          failedCount++;
          console.error(`Failed to send date change to ${participant.email}:`, error);
        }
      }

      return new Response(
        JSON.stringify({ success: true, sent_count: sentCount, failed_count: failedCount }),
        { status: 200, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    // Handle participant removal notification
    if (action === "send-training-removal") {
      const { training_data, participant } = body;

      if (!training_data || !participant) {
        throw new Error("training_data and participant are required for removal notification");
      }

      if (!participant.email) {
        console.log("No email for participant, skipping removal notification");
        return new Response(
          JSON.stringify({ success: true, skipped: true, reason: "no_email" }),
          { status: 200, headers: { "Content-Type": "application/json", ...corsHeaders } }
        );
      }

      console.log(`Sending removal notification to ${participant.email}`);

      const eventDate = new Date(training_data.event_date);
      const dateFormatted = eventDate.toLocaleDateString("it-IT", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
      });

      const htmlContent = `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
        </head>
        <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; margin: 0; padding: 0; background: #f5f5f5;">
          <div style="max-width: 600px; margin: 0 auto; background: white;">
            <div style="background: linear-gradient(135deg, #6b7280, #4b5563); padding: 30px; text-align: center;">
              <h1 style="color: white; margin: 0; font-size: 24px;">ℹ️ Aggiornamento Formazione</h1>
            </div>
            
            <div style="padding: 30px;">
              <p style="font-size: 16px; color: #333;">Ciao <strong>${participant.name}</strong>,</p>
              
              <p style="color: #555;">Ti informiamo che sei stato rimosso dalla seguente sessione di formazione:</p>
              
              <div style="background: #f3f4f6; border: 1px solid #e5e7eb; border-radius: 12px; padding: 20px; margin: 20px 0;">
                <table style="width: 100%; border-collapse: collapse;">
                  <tr>
                    <td style="padding: 8px 0; color: #666; width: 100px;">📅 Data</td>
                    <td style="padding: 8px 0; color: #333; font-weight: bold;">${dateFormatted}</td>
                  </tr>
                  <tr>
                    <td style="padding: 8px 0; color: #666;">⏰ Orario</td>
                    <td style="padding: 8px 0; color: #333; font-weight: bold;">${training_data.start_time.slice(0, 5)} - ${training_data.end_time.slice(0, 5)}</td>
                  </tr>
                  <tr>
                    <td style="padding: 8px 0; color: #666;">📍 Luogo</td>
                    <td style="padding: 8px 0; color: #333; font-weight: bold;">${training_data.location}</td>
                  </tr>
                  ${training_data.clinic_name ? `
                  <tr>
                    <td style="padding: 8px 0; color: #666;">🏥 Clinica</td>
                    <td style="padding: 8px 0; color: #333; font-weight: bold;">${training_data.clinic_name}</td>
                  </tr>
                  ` : ''}
                </table>
              </div>
              
              <p style="color: #555;">Per qualsiasi informazione, contatta il tuo responsabile.</p>
              
              <p style="margin-top: 30px; color: #333;">
                A presto,<br>
                <strong>Il Team Primo Up</strong>
              </p>
            </div>
            
            <div style="background: #f8fafc; padding: 20px; text-align: center; border-top: 1px solid #e2e8f0;">
              <p style="margin: 0; color: #999; font-size: 12px;">
                Questa email è stata inviata automaticamente da Primo Up Academy.
              </p>
            </div>
          </div>
        </body>
        </html>
      `;

      const emailResponse = await resend.emails.send({
        from: FROM_EMAIL,
        to: [participant.email],
        subject: `ℹ️ Rimozione da Formazione - ${dateFormatted}`,
        html: htmlContent,
      });

      console.log("Removal notification sent successfully:", emailResponse);

      return new Response(
        JSON.stringify({ success: true, data: emailResponse }),
        { status: 200, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    // ============== KPI PERFORMANCE REPORT TO TUTOR ==============
    if (action === "send-kpi-report-to-tutor") {
      const { 
        tutor_email, tutor_name, cm_name, clinic_name, week_number,
        delta_ticket, delta_accept, cause, moment, objections,
        self_evaluation, support_needed, additional_notes,
        ai_summary, ai_suggestions 
      } = body as any;

      if (!tutor_email) {
        throw new Error("tutor_email is required");
      }

      const formatDelta = (value: number | null) => {
        if (value === null) return "N/A";
        return `${value > 0 ? "+" : ""}${value.toFixed(1)}%`;
      };

      const suggestionsHtml = ai_suggestions && ai_suggestions.length > 0
        ? ai_suggestions.map((s: string) => `<li style="margin-bottom: 8px;">${s}</li>`).join("")
        : "<li>Nessun suggerimento disponibile</li>";

      const htmlContent = `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
        </head>
        <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; margin: 0; padding: 0; background: #f5f5f5;">
          <div style="max-width: 600px; margin: 0 auto; background: white;">
            <div style="background: linear-gradient(135deg, #ef4444, #dc2626); padding: 30px; text-align: center;">
              <h1 style="color: white; margin: 0; font-size: 24px;">📊 Alert Performance</h1>
              <p style="color: rgba(255,255,255,0.9); margin: 10px 0 0;">Report compilato dal CM</p>
            </div>
            
            <div style="padding: 30px;">
              <p style="font-size: 16px; color: #333;">Ciao <strong>${tutor_name}</strong>,</p>
              
              <p style="color: #555;">
                <strong>${cm_name}</strong> della clinica <strong>${clinic_name}</strong> ha compilato il questionario 
                per il calo performance della settimana <strong>${week_number}</strong>.
              </p>
              
              <!-- Delta Summary -->
              <div style="background: #fef2f2; border: 1px solid #fecaca; border-radius: 12px; padding: 20px; margin: 20px 0;">
                <h3 style="margin: 0 0 15px; color: #dc2626;">📉 Scostamento Rilevato</h3>
                <table style="width: 100%; border-collapse: collapse;">
                  <tr>
                    <td style="padding: 8px 0; color: #666;">Ticket Medio</td>
                    <td style="padding: 8px 0; color: #dc2626; font-weight: bold;">${formatDelta(delta_ticket)}</td>
                  </tr>
                  <tr>
                    <td style="padding: 8px 0; color: #666;">Accept PV</td>
                    <td style="padding: 8px 0; color: #dc2626; font-weight: bold;">${formatDelta(delta_accept)}</td>
                  </tr>
                </table>
              </div>

              <!-- AI Analysis -->
              ${ai_summary ? `
              <div style="background: #f0fdf4; border: 1px solid #86efac; border-radius: 12px; padding: 20px; margin: 20px 0;">
                <h3 style="margin: 0 0 15px; color: #16a34a;">🤖 Analisi AI</h3>
                <p style="color: #333; margin: 0 0 15px;">${ai_summary}</p>
                <h4 style="margin: 15px 0 10px; color: #166534;">Suggerimenti:</h4>
                <ul style="margin: 0; padding-left: 20px; color: #333;">
                  ${suggestionsHtml}
                </ul>
              </div>
              ` : ''}
              
              <!-- CM Responses -->
              <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 20px; margin: 20px 0;">
                <h3 style="margin: 0 0 15px; color: #334155;">📝 Risposte del CM</h3>
                <table style="width: 100%; border-collapse: collapse;">
                  <tr>
                    <td style="padding: 10px 0; color: #666; vertical-align: top;">Causa principale:</td>
                    <td style="padding: 10px 0; color: #333;">${cause || "Non specificato"}</td>
                  </tr>
                  <tr>
                    <td style="padding: 10px 0; color: #666; vertical-align: top;">Momento critico:</td>
                    <td style="padding: 10px 0; color: #333;">${moment || "Non specificato"}</td>
                  </tr>
                  <tr>
                    <td style="padding: 10px 0; color: #666; vertical-align: top;">Obiezioni frequenti:</td>
                    <td style="padding: 10px 0; color: #333;">${objections || "Non specificato"}</td>
                  </tr>
                  <tr>
                    <td style="padding: 10px 0; color: #666; vertical-align: top;">Autovalutazione:</td>
                    <td style="padding: 10px 0; color: #333;">${self_evaluation || "N/A"} / 5</td>
                  </tr>
                  <tr>
                    <td style="padding: 10px 0; color: #666; vertical-align: top;">Supporto richiesto:</td>
                    <td style="padding: 10px 0; color: #333;">${support_needed || "Non specificato"}</td>
                  </tr>
                  ${additional_notes ? `
                  <tr>
                    <td style="padding: 10px 0; color: #666; vertical-align: top;">Note aggiuntive:</td>
                    <td style="padding: 10px 0; color: #333;">${additional_notes}</td>
                  </tr>
                  ` : ''}
                </table>
              </div>
              
              <!-- CTA -->
              <div style="text-align: center; margin: 30px 0;">
                <a href="https://egoless2026.lovable.app/tutor-admin?tab=alerts" 
                   style="display: inline-block; background: #8b5cf6; color: white; padding: 14px 28px; border-radius: 8px; text-decoration: none; font-weight: bold;">
                  📋 Vai alla Dashboard Alert
                </a>
              </div>
              
              <p style="margin-top: 30px; color: #333;">
                Buon lavoro,<br>
                <strong>Il Team Egoless 2026</strong>
              </p>
            </div>
            
            <div style="background: #f8fafc; padding: 20px; text-align: center; border-top: 1px solid #e2e8f0;">
              <p style="margin: 0; color: #999; font-size: 12px;">
                Questa email è stata inviata automaticamente da Primo Up Academy.
              </p>
            </div>
          </div>
        </body>
        </html>
      `;

      const emailResponse = await resend.emails.send({
        from: FROM_EMAIL,
        to: [tutor_email],
        subject: `📊 Alert Performance: ${clinic_name} - Settimana ${week_number}`,
        html: htmlContent,
      });

      console.log("KPI report email sent to tutor:", emailResponse);

      return new Response(
        JSON.stringify({ success: true, data: emailResponse }),
        { status: 200, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    throw new Error(`Unknown action: ${action}`);
  } catch (error: any) {
    console.error("Error in send-email function:", error);
    return new Response(
      JSON.stringify({ error: error.message }),
      {
        status: 500,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      }
    );
  }
});
