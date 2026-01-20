import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface PushResult {
  success: boolean;
  error?: string;
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    console.log("Starting training feedback request job...");

    // Get yesterday's date
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayStr = yesterday.toISOString().split("T")[0];

    console.log(`Looking for training events from: ${yesterdayStr}`);

    // Find training events that happened yesterday
    const { data: trainingEvents, error: eventsError } = await supabase
      .from("training_events")
      .select("*")
      .eq("event_date", yesterdayStr);

    if (eventsError) {
      console.error("Error fetching training events:", eventsError);
      throw eventsError;
    }

    if (!trainingEvents || trainingEvents.length === 0) {
      console.log("No training events found for yesterday");
      return new Response(
        JSON.stringify({ message: "No training events found for yesterday" }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    console.log(`Found ${trainingEvents.length} training events from yesterday`);

    let feedbackCreated = 0;
    let notificationsSent = 0;
    const errors: string[] = [];

    // Process each training event
    for (const event of trainingEvents) {
      const participants = event.participants || [];
      
      console.log(`Processing event ${event.id} with ${participants.length} participants`);

      // Find matching registered users for each participant
      for (const participantName of participants) {
        // Try to find user by name
        const nameParts = participantName.trim().split(/\s+/);
        if (nameParts.length < 2) continue;

        const firstName = nameParts[0].toLowerCase();
        const lastName = nameParts.slice(1).join(" ").toLowerCase();

        // Search for matching profile
        const { data: profiles } = await supabase
          .from("profiles")
          .select("id, first_name, last_name, email")
          .or(`first_name.ilike.${firstName},last_name.ilike.${lastName}`);

        if (!profiles || profiles.length === 0) {
          console.log(`No matching profile found for: ${participantName}`);
          continue;
        }

        // Find best match
        const matchedProfile = profiles.find((p) => {
          const pFirst = (p.first_name || "").toLowerCase();
          const pLast = (p.last_name || "").toLowerCase();
          return (
            (pFirst.includes(firstName) || firstName.includes(pFirst)) &&
            (pLast.includes(lastName) || lastName.includes(pLast))
          );
        });

        if (!matchedProfile) {
          console.log(`No exact match found for: ${participantName}`);
          continue;
        }

        console.log(`Matched ${participantName} to user ${matchedProfile.id}`);

        // Check if feedback already exists
        const { data: existingFeedback } = await supabase
          .from("training_feedback")
          .select("id")
          .eq("user_id", matchedProfile.id)
          .eq("training_event_id", event.id)
          .single();

        if (existingFeedback) {
          console.log(`Feedback already exists for user ${matchedProfile.id} and event ${event.id}`);
          continue;
        }

        // Create feedback record
        const { data: newFeedback, error: insertError } = await supabase
          .from("training_feedback")
          .insert({
            user_id: matchedProfile.id,
            training_event_id: event.id,
            notification_sent_at: new Date().toISOString(),
          })
          .select()
          .single();

        if (insertError) {
          console.error(`Error creating feedback for ${matchedProfile.id}:`, insertError);
          errors.push(`Failed to create feedback for ${matchedProfile.id}: ${insertError.message}`);
          continue;
        }

        feedbackCreated++;
        console.log(`Created feedback record: ${newFeedback.id}`);

        // Send push notification
        try {
          const { data: pushResult } = await supabase.functions.invoke("send-push-notification", {
            body: {
              event_type: "training_feedback_request",
              title: "📝 La tua formazione è terminata?",
              body: "Conferma la partecipazione e lascia il tuo feedback",
              url: `/my-clinic?confirm-training=${event.id}`,
              user_ids: [matchedProfile.id],
              log_notification: false,
            },
          });

          if (pushResult?.success) {
            notificationsSent++;
            console.log(`Push notification sent to ${matchedProfile.id}`);
          }
        } catch (pushError) {
          console.error(`Error sending push to ${matchedProfile.id}:`, pushError);
        }

        // ALSO send email (regardless of push notification status)
        // This ensures users without push notifications enabled still receive the request
        if (matchedProfile.email) {
          try {
            const eventDate = new Date(event.event_date).toLocaleDateString("it-IT", {
              weekday: "long",
              day: "numeric",
              month: "long",
              year: "numeric",
            });

            const confirmUrl = `https://primoup-des.lovable.app/my-clinic?confirm-training=${event.id}`;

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
                    <h1 style="color: white; margin: 0; font-size: 24px;">📝 La tua formazione è terminata?</h1>
                  </div>
                  <div style="padding: 30px;">
                    <p style="font-size: 16px; color: #333; margin-bottom: 20px;">
                      Ciao <strong>${matchedProfile.first_name || ""}${matchedProfile.last_name ? " " + matchedProfile.last_name : ""}</strong>,
                    </p>
                    <p style="font-size: 16px; color: #333; margin-bottom: 20px;">
                      Hai partecipato alla sessione di formazione del <strong>${eventDate}</strong> presso <strong>${event.location}</strong>?
                    </p>
                    <p style="font-size: 16px; color: #333; margin-bottom: 25px;">
                      Ti chiediamo di confermare la tua partecipazione e compilare un breve questionario di valutazione per aiutarci a migliorare.
                    </p>
                    <div style="text-align: center; margin: 30px 0;">
                      <a href="${confirmUrl}" style="display: inline-block; background: linear-gradient(135deg, #0077b6 0%, #00a8e8 100%); color: white; text-decoration: none; padding: 15px 40px; border-radius: 8px; font-weight: bold; font-size: 16px;">
                        Conferma e lascia il feedback
                      </a>
                    </div>
                    <p style="font-size: 14px; color: #666; margin-top: 30px;">
                      Cliccando sul pulsante sarai indirizzato alla conferma della formazione e successivamente potrai compilare il questionario di valutazione.
                    </p>
                  </div>
                  <div style="background: #f8f9fa; padding: 20px; text-align: center; border-top: 1px solid #eee;">
                    <p style="margin: 0; color: #888; font-size: 12px;">Primo Up Academy - Formazione</p>
                  </div>
                </div>
              </body>
              </html>
            `;

            const { error: emailError } = await supabase.functions.invoke("send-email", {
              body: {
                action: "send-single",
                to: matchedProfile.email,
                subject: "📝 Conferma la tua partecipazione alla formazione",
                html_content: emailHtml,
              },
            });

            if (emailError) {
              console.error(`Error sending email to ${matchedProfile.email}:`, emailError);
            } else {
              console.log(`Confirmation request email sent to ${matchedProfile.email}`);
            }
          } catch (emailError) {
            console.error(`Error sending email to ${matchedProfile.email}:`, emailError);
          }
        }
      }
    }

    const result = {
      message: "Training feedback request job completed",
      eventsProcessed: trainingEvents.length,
      feedbackCreated,
      notificationsSent,
      errors: errors.length > 0 ? errors : undefined,
    };

    console.log("Job completed:", result);

    return new Response(
      JSON.stringify(result),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error: any) {
    console.error("Error in training feedback request job:", error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
