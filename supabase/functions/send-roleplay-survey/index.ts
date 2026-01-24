import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const RESEND_API_KEY = Deno.env.get("RESEND_API_KEY");
const FROM_EMAIL = "Egoless 2026 <noreply@egoless2026.lovable.app>";

interface SendSurveyRequest {
  session_id: string;
}

serve(async (req: Request): Promise<Response> => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const { session_id }: SendSurveyRequest = await req.json();

    if (!session_id) {
      return new Response(
        JSON.stringify({ error: "session_id is required" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Get session details with group info
    const { data: session, error: sessionError } = await supabase
      .from("egoless_roleplay_sessions")
      .select(`
        id,
        scheduled_date,
        month_number,
        year,
        group_id,
        egoless_groups (
          id,
          name,
          tutor_id
        )
      `)
      .eq("id", session_id)
      .single();

    if (sessionError || !session) {
      console.error("Session not found:", sessionError);
      return new Response(
        JSON.stringify({ error: "Session not found" }),
        { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Get current theme
    const { data: theme } = await supabase
      .from("egoless_monthly_themes")
      .select("title")
      .eq("month_number", session.month_number)
      .eq("year", session.year)
      .single();

    // Get group users using the function
    const { data: users, error: usersError } = await supabase
      .rpc("get_group_user_emails", { p_group_id: session.group_id });

    if (usersError) {
      console.error("Error getting users:", usersError);
      return new Response(
        JSON.stringify({ error: "Failed to get group users" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Filter out users who already submitted
    const { data: existingResponses } = await supabase
      .from("roleplay_pre_surveys")
      .select("user_id")
      .eq("session_id", session_id);

    const submittedUserIds = new Set(existingResponses?.map(r => r.user_id) || []);
    const pendingUsers = users?.filter((u: any) => !submittedUserIds.has(u.user_id)) || [];

    if (pendingUsers.length === 0) {
      return new Response(
        JSON.stringify({ message: "All users have already submitted", sent: 0 }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Calculate deadline (24h before session)
    const sessionDate = new Date(session.scheduled_date);
    const deadline = new Date(sessionDate.getTime() - 24 * 60 * 60 * 1000);

    const MONTHS = ["", "Gennaio", "Febbraio", "Marzo", "Aprile", "Maggio", "Giugno", 
                    "Luglio", "Agosto", "Settembre", "Ottobre", "Novembre", "Dicembre"];
    const monthName = MONTHS[session.month_number] || "";
    const groupName = (session as any).egoless_groups?.name || "il tuo gruppo";
    const themeTitle = theme?.title || `Tema di ${monthName}`;

    // Send emails
    let emailsSent = 0;
    let emailsFailed = 0;

    for (const user of pendingUsers) {
      const surveyUrl = `${supabaseUrl.replace('.supabase.co', '.lovable.app')}/roleplay-survey/${session_id}`;
      
      const emailHtml = `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { background: linear-gradient(135deg, #1a365d 0%, #2d3748 100%); color: white; padding: 30px; text-align: center; border-radius: 8px 8px 0 0; }
            .content { background: #f7fafc; padding: 30px; border-radius: 0 0 8px 8px; }
            .btn { display: inline-block; background: #3182ce; color: white; padding: 14px 28px; text-decoration: none; border-radius: 6px; font-weight: bold; margin: 20px 0; }
            .info-box { background: white; padding: 15px; border-left: 4px solid #3182ce; margin: 15px 0; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>📋 Pre-Survey Role Play</h1>
              <p>Prepara il tuo prossimo incontro</p>
            </div>
            <div class="content">
              <p>Ciao ${user.first_name || ""},</p>
              
              <p>Il prossimo <strong>Role Play di ${groupName}</strong> si avvicina! Per rendere l'incontro più efficace, ti chiediamo di compilare una breve survey (2-3 minuti).</p>
              
              <div class="info-box">
                <strong>📚 Tema del mese:</strong> ${themeTitle}<br>
                <strong>📅 Data incontro:</strong> ${sessionDate.toLocaleDateString('it-IT', { weekday: 'long', day: 'numeric', month: 'long' })}<br>
                <strong>⏰ Deadline survey:</strong> ${deadline.toLocaleDateString('it-IT', { day: 'numeric', month: 'long' })}
              </div>
              
              <p>La tua risposta aiuterà il tutor a preparare un incontro personalizzato sulle esigenze del gruppo.</p>
              
              <center>
                <a href="${surveyUrl}" class="btn">Compila la Survey →</a>
              </center>
              
              <p style="color: #666; font-size: 14px; margin-top: 30px;">
                Grazie per la collaborazione!<br>
                Team Egoless 2026
              </p>
            </div>
          </div>
        </body>
        </html>
      `;

      try {
        const emailResponse = await fetch("https://api.resend.com/emails", {
          method: "POST",
          headers: {
            "Authorization": `Bearer ${RESEND_API_KEY}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            from: FROM_EMAIL,
            to: [user.email],
            subject: `📋 Pre-Survey Role Play ${monthName} - Compila entro ${deadline.toLocaleDateString('it-IT')}`,
            html: emailHtml,
          }),
        });

        if (emailResponse.ok) {
          emailsSent++;
        } else {
          console.error("Email send failed:", await emailResponse.text());
          emailsFailed++;
        }
      } catch (e) {
        console.error("Email error:", e);
        emailsFailed++;
      }
    }

    // Send push notifications
    try {
      const userIds = pendingUsers.map((u: any) => u.user_id);
      await supabase.functions.invoke("send-push-notification", {
        body: {
          event_type: "roleplay_survey",
          title: "📋 Pre-Survey Role Play",
          body: `Compila la survey per preparare il Role Play di ${monthName}`,
          url: `/roleplay-survey/${session_id}`,
          user_ids: userIds,
        },
      });
    } catch (e) {
      console.error("Push notification error:", e);
    }

    // Update session with survey_sent_at and deadline
    await supabase
      .from("egoless_roleplay_sessions")
      .update({
        survey_sent_at: new Date().toISOString(),
        survey_deadline: deadline.toISOString(),
      })
      .eq("id", session_id);

    // Log to notification_logs
    await supabase.from("notification_logs").insert({
      event_type: "roleplay_survey",
      title: "Pre-Survey Role Play",
      body: `Survey inviata per sessione ${session_id}`,
      recipients_count: pendingUsers.length,
      success_count: emailsSent,
      failure_count: emailsFailed,
    });

    return new Response(
      JSON.stringify({
        success: true,
        sent: emailsSent,
        failed: emailsFailed,
        total: pendingUsers.length,
      }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );

  } catch (error) {
    console.error("Error:", error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
