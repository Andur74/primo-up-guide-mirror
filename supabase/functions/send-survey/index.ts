import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { Resend } from "https://esm.sh/resend@2.0.0";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const resend = new Resend(Deno.env.get("RESEND_API_KEY"));

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const FROM_EMAIL = "Primo Up <no-reply@primogroup.it>";

interface SendSurveyRequest {
  survey_id: string;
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

    // Get the authorization header to identify the admin
    const authHeader = req.headers.get("authorization");
    let sentBy: string | null = null;

    if (authHeader) {
      const token = authHeader.replace("Bearer ", "");
      const { data: { user } } = await supabase.auth.getUser(token);
      sentBy = user?.id || null;
    }

    const body: SendSurveyRequest = await req.json();
    const { survey_id } = body;

    console.log("Sending survey:", survey_id);

    // Get survey details
    const { data: survey, error: surveyError } = await supabase
      .from("surveys")
      .select("*")
      .eq("id", survey_id)
      .single();

    if (surveyError || !survey) {
      console.error("Survey not found:", surveyError);
      throw new Error("Sondaggio non trovato");
    }

    if (!survey.is_active) {
      throw new Error("Il sondaggio non è attivo");
    }

    // Get all users with email
    const { data: profiles, error: profilesError } = await supabase
      .from("profiles")
      .select("id, email, first_name, last_name")
      .not("email", "is", null);

    if (profilesError) {
      console.error("Error fetching profiles:", profilesError);
      throw new Error("Errore nel recupero degli utenti");
    }

    if (!profiles || profiles.length === 0) {
      throw new Error("Nessun utente trovato");
    }

    console.log(`Found ${profiles.length} users to notify`);

    // Get users who have already responded
    const { data: existingResponses } = await supabase
      .from("survey_responses")
      .select("user_id")
      .eq("survey_id", survey_id);

    const respondedUserIds = new Set(existingResponses?.map(r => r.user_id) || []);

    // Filter out users who have already responded
    const usersToNotify = profiles.filter(p => !respondedUserIds.has(p.id));
    console.log(`${usersToNotify.length} users haven't responded yet`);

    // Get email template
    const { data: template } = await supabase
      .from("email_templates")
      .select("*")
      .eq("template_type", "survey")
      .eq("is_active", true)
      .single();

    // Build survey link
    const appUrl = Deno.env.get("SUPABASE_URL")?.replace(".supabase.co", "").replace("https://", "https://primoup-des.lovable.app") || "https://primoup-des.lovable.app";
    const surveyLink = `https://primoup-des.lovable.app/survey/${survey_id}`;

    let emailSentCount = 0;
    let pushSentCount = 0;
    const errors: string[] = [];

    // Send emails
    for (const user of usersToNotify) {
      if (!user.email) continue;

      try {
        const userName = user.first_name ? `${user.first_name} ${user.last_name || ""}`.trim() : "Utente";

        let htmlContent = template?.html_content || getDefaultEmailTemplate();
        let subject = template?.subject || "📝 La tua opinione conta! Partecipa al sondaggio Primo Up";

        // Replace variables
        htmlContent = htmlContent
          .replace(/\{\{user_name\}\}/g, userName)
          .replace(/\{\{survey_link\}\}/g, surveyLink);

        subject = subject.replace(/\{\{user_name\}\}/g, userName);

        await resend.emails.send({
          from: FROM_EMAIL,
          to: [user.email],
          subject: subject,
          html: htmlContent,
        });

        emailSentCount++;
        console.log(`Email sent to ${user.email}`);
      } catch (error: any) {
        console.error(`Failed to send email to ${user.email}:`, error);
        errors.push(`${user.email}: ${error.message}`);
      }
    }

    // Send push notifications
    const { data: pushSubscriptions } = await supabase
      .from("push_subscriptions")
      .select("user_id, endpoint, p256dh, auth")
      .not("user_id", "is", null);

    if (pushSubscriptions && pushSubscriptions.length > 0) {
      // Filter subscriptions for users who haven't responded
      const subscriptionsToNotify = pushSubscriptions.filter(
        sub => sub.user_id && !respondedUserIds.has(sub.user_id)
      );

      console.log(`Sending push to ${subscriptionsToNotify.length} subscriptions`);

      // Call the send-push-notification function
      try {
        const { data: pushResult, error: pushError } = await supabase.functions.invoke("send-push-notification", {
          body: {
            event_type: "survey",
            title: "📝 Nuovo sondaggio disponibile",
            body: survey.title,
            url: `/survey/${survey_id}`,
            user_ids: subscriptionsToNotify.map(s => s.user_id).filter(Boolean),
            log_notification: false,
          },
        });

        if (!pushError && pushResult) {
          pushSentCount = pushResult.success_count || subscriptionsToNotify.length;
        }
      } catch (pushErr) {
        console.error("Error sending push notifications:", pushErr);
      }
    }

    // Log the send
    await supabase.from("survey_sends").insert({
      survey_id: survey_id,
      sent_by: sentBy,
      email_sent_count: emailSentCount,
      push_sent_count: pushSentCount,
      total_recipients: usersToNotify.length,
    });

    // Also log to user_notifications for in-app tracking
    const notifications = usersToNotify.map(user => ({
      user_id: user.id,
      title: "📝 Nuovo sondaggio disponibile",
      body: survey.title,
      event_type: "survey",
      url: `/survey/${survey_id}`,
    }));

    if (notifications.length > 0) {
      await supabase.from("user_notifications").insert(notifications);
    }

    console.log(`Survey sent: ${emailSentCount} emails, ${pushSentCount} push notifications`);

    return new Response(
      JSON.stringify({
        success: true,
        email_sent: emailSentCount,
        push_sent: pushSentCount,
        total_recipients: usersToNotify.length,
        errors: errors.length > 0 ? errors : undefined,
      }),
      {
        status: 200,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      }
    );
  } catch (error: any) {
    console.error("Error in send-survey function:", error);
    return new Response(
      JSON.stringify({ error: error.message }),
      {
        status: 500,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      }
    );
  }
});

function getDefaultEmailTemplate(): string {
  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
</head>
<body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px; background-color: #f5f5f5;">
  <div style="background-color: #ffffff; padding: 30px; border-radius: 10px;">
    <div style="text-align: center; margin-bottom: 30px;">
      <h1 style="color: #0ea5e9; margin: 0;">📝 La tua opinione conta!</h1>
    </div>
    
    <p>Ciao <strong>{{user_name}}</strong>,</p>
    
    <p>Vogliamo rendere l'app Primo Up sempre migliore e la tua opinione è fondamentale!</p>
    
    <p>Ti chiediamo solo <strong>2 minuti</strong> per compilare un breve sondaggio di gradimento. Le tue risposte ci aiuteranno a capire cosa funziona bene e cosa possiamo migliorare.</p>
    
    <div style="text-align: center; margin: 30px 0;">
      <a href="{{survey_link}}" style="background-color: #0ea5e9; color: #ffffff; padding: 15px 30px; text-decoration: none; border-radius: 8px; font-weight: bold; display: inline-block; font-size: 16px;">Compila il Sondaggio</a>
    </div>
    
    <p style="text-align: center; color: #666; font-size: 13px;">
      Se il pulsante non funziona, copia e incolla questo link nel browser:<br>
      <a href="{{survey_link}}" style="color: #0ea5e9; word-break: break-all;">{{survey_link}}</a>
    </p>
    
    <p style="color: #666; font-size: 14px;">Il sondaggio è anonimo e le risposte verranno utilizzate solo per migliorare l'app.</p>
    
    <p>Grazie per il tuo contributo! 🙏</p>
    
    <p>Il Team Primo Up</p>
    
    <hr style="border: none; border-top: 1px solid #eee; margin: 30px 0;">
    
    <p style="color: #999; font-size: 12px; text-align: center;">
      Questa email è stata inviata automaticamente da Primo Up.
    </p>
  </div>
</body>
</html>`;
}
