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
  isRegistered: boolean;
}

interface SendEmailRequest {
  action: "send-single" | "send-newsletter" | "send-test" | "send-training-invitation" | "send-training-cancellation" | "send-training-date-changed" | "send-training-removal";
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
