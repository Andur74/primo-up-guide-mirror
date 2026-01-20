import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { Resend } from "https://esm.sh/resend@2.0.0";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const resend = new Resend(Deno.env.get("RESEND_API_KEY"));

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const FROM_EMAIL = "Primo Up <no-reply@primogroup.it>";

interface Clinic {
  id: string;
  name: string;
  migration_date: string;
  area: string | null;
}

interface UserWithClinic {
  user_id: string;
  clinic_id: string;
  clinic: Clinic;
  profile?: {
    email: string;
    first_name: string;
    last_name: string;
  };
}

// Calculate the stop date based on migration date
function getStopDate(migrationDate: Date): Date {
  const dayOfWeek = migrationDate.getDay(); // 0=Sun, 1=Mon, 2=Tue, ...
  
  if (dayOfWeek === 1) { // Monday migration -> stop on Friday (3 days before)
    const stopDate = new Date(migrationDate);
    stopDate.setDate(stopDate.getDate() - 3);
    return stopDate;
  } else {
    // Any other day -> stop on previous day
    const stopDate = new Date(migrationDate);
    stopDate.setDate(stopDate.getDate() - 1);
    return stopDate;
  }
}

// Format date in Italian
function formatDateItalian(date: Date): string {
  return date.toLocaleDateString("it-IT", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

// Check if two dates are the same day
function isSameDay(date1: Date, date2: Date): boolean {
  return (
    date1.getFullYear() === date2.getFullYear() &&
    date1.getMonth() === date2.getMonth() &&
    date1.getDate() === date2.getDate()
  );
}

// Generate email HTML
function generateEmailHtml(recipientName: string, clinicName: string, migrationDate: string): string {
  const migrationDateFormatted = formatDateItalian(new Date(migrationDate));
  
  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
    </head>
    <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; margin: 0; padding: 0; background: #f5f5f5;">
      <div style="max-width: 600px; margin: 0 auto; background: white;">
        <!-- Header -->
        <div style="background: linear-gradient(135deg, #f59e0b, #d97706); padding: 30px; text-align: center;">
          <h1 style="color: white; margin: 0; font-size: 24px;">⚠️ Promemoria: Stop Inserimento Dati</h1>
        </div>
        
        <!-- Content -->
        <div style="padding: 30px;">
          <p style="font-size: 16px; color: #333;">Ciao <strong>${recipientName}</strong>,</p>
          
          <p style="color: #555;">
            Ti ricordiamo che la clinica <strong>${clinicName}</strong> migrerà a PrimoUP il <strong>${migrationDateFormatted}</strong>.
          </p>
          
          <!-- Alert Box -->
          <div style="background: #fef2f2; border: 2px solid #dc2626; border-radius: 12px; padding: 20px; margin: 25px 0;">
            <h2 style="color: #dc2626; margin: 0 0 15px 0; font-size: 18px;">
              🔴 IMPORTANTE
            </h2>
            <p style="color: #991b1b; margin: 0; font-size: 16px; font-weight: bold;">
              Oggi, entro le ore 17:00, devi terminare l'inserimento dati su Dentalware.
            </p>
          </div>
          
          <!-- Warning Box -->
          <div style="background: #fffbeb; border: 1px solid #f59e0b; border-radius: 12px; padding: 20px; margin: 25px 0;">
            <p style="color: #92400e; margin: 0;">
              ⚠️ <strong>I dati inseriti dopo le 17:00 NON verranno importati automaticamente su PrimoUP.</strong>
            </p>
          </div>
          
          <!-- Info Box -->
          <div style="background: #eff6ff; border: 1px solid #3b82f6; border-radius: 12px; padding: 20px; margin: 25px 0;">
            <h3 style="color: #1d4ed8; margin: 0 0 10px 0; font-size: 16px;">
              📝 In caso di urgenze
            </h3>
            <p style="color: #1e40af; margin: 0;">
              Se hai necessità di inserire dati dopo le 17:00, dovrai ricaricarli manualmente su PrimoUP <strong>il giorno della migrazione</strong>.
            </p>
          </div>
          
          <p style="margin-top: 30px; color: #333;">
            Grazie per la collaborazione!<br><br>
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

serve(async (req: Request): Promise<Response> => {
  // Handle CORS preflight requests
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const body = await req.json().catch(() => ({}));
    const { action, test_date } = body;

    const today = test_date ? new Date(test_date) : new Date();
    today.setHours(0, 0, 0, 0);

    console.log(`Processing migration reminders for date: ${today.toISOString()}`);

    // If action is "preview", just return clinics that would receive reminders
    if (action === "preview") {
      const { data: clinics, error: clinicsError } = await supabase
        .from("clinics")
        .select("*")
        .gte("migration_date", today.toISOString().split("T")[0]);

      if (clinicsError) {
        console.error("Error fetching clinics:", clinicsError);
        throw new Error("Failed to fetch clinics");
      }

      const clinicsToNotify = clinics.filter((clinic: Clinic) => {
        // Exclude new openings from migration reminders
        if (clinic.area === 'Nuova Apertura') {
          return false;
        }
        const migrationDate = new Date(clinic.migration_date);
        const stopDate = getStopDate(migrationDate);
        return isSameDay(stopDate, today);
      });

      // Get users for each clinic
      const clinicsWithUsers = await Promise.all(
        clinicsToNotify.map(async (clinic: Clinic) => {
          const { data: associations } = await supabase
            .from("user_clinic_associations")
            .select(`
              user_id,
              clinic_id,
              profile:profiles!user_clinic_associations_user_id_fkey(
                email,
                first_name,
                last_name
              )
            `)
            .eq("clinic_id", clinic.id);

          return {
            ...clinic,
            stopDate: getStopDate(new Date(clinic.migration_date)).toISOString().split("T")[0],
            users: associations?.map((a: any) => ({
              name: `${a.profile?.first_name || ""} ${a.profile?.last_name || ""}`.trim() || "Utente",
              email: a.profile?.email,
            })).filter((u: any) => u.email) || [],
          };
        })
      );

      return new Response(
        JSON.stringify({
          success: true,
          date: today.toISOString().split("T")[0],
          clinics: clinicsWithUsers,
        }),
        {
          status: 200,
          headers: { "Content-Type": "application/json", ...corsHeaders },
        }
      );
    }

    // Action: send reminders
    const { data: clinics, error: clinicsError } = await supabase
      .from("clinics")
      .select("*")
      .gte("migration_date", today.toISOString().split("T")[0]);

    if (clinicsError) {
      console.error("Error fetching clinics:", clinicsError);
      throw new Error("Failed to fetch clinics");
    }

    console.log(`Found ${clinics.length} clinics with future migrations`);

    // Find clinics where stop date is today (excluding new openings)
    const clinicsToNotify = clinics.filter((clinic: Clinic) => {
      // Exclude new openings from migration reminders
      if (clinic.area === 'Nuova Apertura') {
        console.log(`Clinic ${clinic.name}: SKIPPED (Nuova Apertura)`);
        return false;
      }
      
      const migrationDate = new Date(clinic.migration_date);
      const stopDate = getStopDate(migrationDate);
      const shouldNotify = isSameDay(stopDate, today);
      
      if (shouldNotify) {
        console.log(`Clinic ${clinic.name}: migration=${clinic.migration_date}, stopDate=${stopDate.toISOString().split("T")[0]}, today=${today.toISOString().split("T")[0]} -> NOTIFY`);
      }
      
      return shouldNotify;
    });

    console.log(`${clinicsToNotify.length} clinics need reminders today`);

    if (clinicsToNotify.length === 0) {
      return new Response(
        JSON.stringify({
          success: true,
          message: "No clinics need reminders today",
          clinics_checked: clinics.length,
          reminders_sent: 0,
        }),
        {
          status: 200,
          headers: { "Content-Type": "application/json", ...corsHeaders },
        }
      );
    }

    let totalSent = 0;
    let totalFailed = 0;
    const results: any[] = [];

    for (const clinic of clinicsToNotify) {
      console.log(`Processing clinic: ${clinic.name}`);

      // Get all users associated with this clinic
      const { data: associations, error: assocError } = await supabase
        .from("user_clinic_associations")
        .select(`
          user_id,
          clinic_id
        `)
        .eq("clinic_id", clinic.id);

      if (assocError) {
        console.error(`Error fetching associations for clinic ${clinic.name}:`, assocError);
        continue;
      }

      if (!associations || associations.length === 0) {
        console.log(`No users associated with clinic ${clinic.name}`);
        continue;
      }

      // Get profiles for these users
      const userIds = associations.map((a: any) => a.user_id);
      const { data: profiles, error: profilesError } = await supabase
        .from("profiles")
        .select("id, email, first_name, last_name")
        .in("id", userIds);

      if (profilesError) {
        console.error(`Error fetching profiles for clinic ${clinic.name}:`, profilesError);
        continue;
      }

      const clinicResult = {
        clinic: clinic.name,
        migration_date: clinic.migration_date,
        users_found: profiles?.length || 0,
        sent: 0,
        failed: 0,
        emails: [] as string[],
      };

      for (const profile of profiles || []) {
        if (!profile.email) {
          console.log(`User ${profile.id} has no email, skipping`);
          continue;
        }

        const recipientName = `${profile.first_name || ""} ${profile.last_name || ""}`.trim() || "Utente";

        try {
          const htmlContent = generateEmailHtml(recipientName, clinic.name, clinic.migration_date);

          await resend.emails.send({
            from: FROM_EMAIL,
            to: [profile.email],
            subject: `⚠️ Promemoria: Stop Dentalware oggi alle 17:00 - ${clinic.name}`,
            html: htmlContent,
          });

          console.log(`Email sent to ${profile.email}`);
          totalSent++;
          clinicResult.sent++;
          clinicResult.emails.push(profile.email);
        } catch (error: any) {
          console.error(`Failed to send to ${profile.email}:`, error);
          totalFailed++;
          clinicResult.failed++;
        }
      }

      results.push(clinicResult);
    }

    return new Response(
      JSON.stringify({
        success: true,
        date: today.toISOString().split("T")[0],
        clinics_checked: clinics.length,
        clinics_notified: clinicsToNotify.length,
        total_sent: totalSent,
        total_failed: totalFailed,
        results,
      }),
      {
        status: 200,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      }
    );
  } catch (error: any) {
    console.error("Error in send-migration-reminder:", error);
    return new Response(
      JSON.stringify({ success: false, error: error.message }),
      {
        status: 500,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      }
    );
  }
});
