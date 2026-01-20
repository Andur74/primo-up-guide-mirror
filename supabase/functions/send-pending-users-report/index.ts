import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { Resend } from "https://esm.sh/resend@2.0.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const ROLE_LABELS: Record<string, string> = {
  cm: "Clinic Manager",
  am: "Area Manager",
  aso: "ASO",
  rec: "Reception",
  hq: "HQ",
  admin: "Admin",
};

serve(async (req: Request): Promise<Response> => {
  // Handle CORS preflight
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    console.log("Starting send-pending-users-report function");

    const resend = new Resend(Deno.env.get("RESEND_API_KEY"));
    
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // 1. Query users who don't have Primo UP credentials (need activation)
    // Exclude users with credentials_status = 'not_needed' (they already have an account)
    // and 'activated' (already activated)
    const { data: profiles, error: profilesError } = await supabase
      .from("profiles")
      .select("id, first_name, last_name, email, fiscal_code, has_primoup_credentials, credentials_status, created_at, primoup_username, primoup_password")
      .eq("has_primoup_credentials", false)
      .not("credentials_status", "in", "(not_needed,activated)")
      .order("created_at", { ascending: false });

    if (profilesError) {
      console.error("Error fetching profiles:", profilesError);
      throw profilesError;
    }

    console.log(`Found ${profiles?.length || 0} users without Primo UP`);

    if (!profiles || profiles.length === 0) {
      console.log("No pending users found, skipping email");
      return new Response(
        JSON.stringify({ success: true, message: "No pending users to report", count: 0 }),
        { status: 200, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    // 2. Get roles for these users (excluding admin and hq)
    const userIds = profiles.map(p => p.id);
    const { data: userRoles, error: rolesError } = await supabase
      .from("user_roles")
      .select("user_id, role")
      .in("user_id", userIds);

    if (rolesError) {
      console.error("Error fetching roles:", rolesError);
    }

    // Create a map of user_id to role
    const roleMap = new Map(userRoles?.map(r => [r.user_id, r.role]) || []);

    // Filter out only admin users (keep hq users in the report)
    const filteredProfiles = profiles.filter(p => {
      const role = roleMap.get(p.id);
      return role !== "admin";
    });

    console.log(`After filtering admin/hq: ${filteredProfiles.length} users`);

    if (filteredProfiles.length === 0) {
      console.log("No pending users after filtering, skipping email");
      return new Response(
        JSON.stringify({ success: true, message: "No pending users to report (after filtering)", count: 0 }),
        { status: 200, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    // 3. Get clinic associations
    const { data: associations, error: assocError } = await supabase
      .from("user_clinic_associations")
      .select("user_id, clinic_id, clinics(name)")
      .in("user_id", filteredProfiles.map(p => p.id));

    if (assocError) {
      console.error("Error fetching clinic associations:", assocError);
    }

    // Create a map of user_id to clinic names
    const clinicMap = new Map<string, string[]>();
    associations?.forEach(a => {
      const existing = clinicMap.get(a.user_id) || [];
      const clinicName = (a.clinics as any)?.name;
      if (clinicName) {
        existing.push(clinicName);
        clinicMap.set(a.user_id, existing);
      }
    });

    // 4. Get all admin emails
    const { data: adminRoles, error: adminError } = await supabase
      .from("user_roles")
      .select("user_id")
      .eq("role", "admin");

    if (adminError) {
      console.error("Error fetching admin roles:", adminError);
      throw adminError;
    }

    const adminUserIds = adminRoles?.map(r => r.user_id) || [];
    
    if (adminUserIds.length === 0) {
      console.log("No admin users found, cannot send report");
      return new Response(
        JSON.stringify({ success: false, message: "No admin users found" }),
        { status: 400, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    const { data: adminProfiles, error: adminProfilesError } = await supabase
      .from("profiles")
      .select("email, first_name")
      .in("id", adminUserIds)
      .not("email", "is", null);

    if (adminProfilesError) {
      console.error("Error fetching admin profiles:", adminProfilesError);
      throw adminProfilesError;
    }

    const adminEmails = adminProfiles?.filter(p => p.email).map(p => p.email!) || [];
    console.log(`Sending report to ${adminEmails.length} admins:`, adminEmails);

    if (adminEmails.length === 0) {
      console.log("No admin emails found");
      return new Response(
        JSON.stringify({ success: false, message: "No admin emails found" }),
        { status: 400, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    // 5. Format date
    const formatDate = (dateStr: string) => {
      const date = new Date(dateStr);
      return date.toLocaleDateString("it-IT", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
    };

    const today = new Date().toLocaleDateString("it-IT", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });

    // 6. Build table rows
    const tableRows = filteredProfiles.map(user => {
      const role = roleMap.get(user.id) || "-";
      const roleLabel = ROLE_LABELS[role] || role;
      const clinics = clinicMap.get(user.id)?.join(", ") || "-";
      
      return `
        <tr>
          <td style="padding: 8px 6px; border: 1px solid #e5e7eb; white-space: nowrap;">${user.first_name || "-"}</td>
          <td style="padding: 8px 6px; border: 1px solid #e5e7eb; white-space: nowrap;">${user.last_name || "-"}</td>
          <td style="padding: 8px 6px; border: 1px solid #e5e7eb; font-size: 11px; word-break: break-all;">${user.email || "-"}</td>
          <td style="padding: 8px 6px; border: 1px solid #e5e7eb; white-space: nowrap;">${roleLabel}</td>
          <td style="padding: 8px 6px; border: 1px solid #e5e7eb; font-size: 11px;">${clinics}</td>
          <td style="padding: 8px 6px; border: 1px solid #e5e7eb; font-family: monospace; font-size: 11px; white-space: nowrap;">${user.fiscal_code || "-"}</td>
          <td style="padding: 8px 6px; border: 1px solid #e5e7eb; font-family: monospace; font-size: 11px; font-weight: bold; white-space: nowrap; background: #f0fdf4; color: #166534;">${user.primoup_username || "-"}</td>
          <td style="padding: 8px 6px; border: 1px solid #e5e7eb; font-family: monospace; font-size: 11px; font-weight: bold; white-space: nowrap; background: #fef3c7; color: #92400e;">${user.primoup_password || "-"}</td>
          <td style="padding: 8px 6px; border: 1px solid #e5e7eb; font-size: 11px; white-space: nowrap;">${user.created_at ? formatDate(user.created_at) : "-"}</td>
        </tr>
      `;
    }).join("");

    // 7. Build email HTML
    const emailHtml = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1">
        <style>
          @media only screen and (max-width: 600px) {
            .email-container { padding: 10px !important; }
            .content-padding { padding: 15px !important; }
            .table-container { margin: 0 -15px !important; }
          }
        </style>
      </head>
      <body style="font-family: Arial, sans-serif; margin: 0; padding: 10px; background-color: #f3f4f6;">
        <div class="email-container" style="max-width: 100%; margin: 0 auto; background: white; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 6px rgba(0,0,0,0.1);">
          <!-- Header -->
          <div style="background: linear-gradient(135deg, #1d4ed8, #3b82f6); padding: 20px; text-align: center;">
            <h1 style="color: white; margin: 0; font-size: 20px;">📋 Report Utenti Senza Primo UP</h1>
            <p style="color: rgba(255,255,255,0.9); margin: 8px 0 0 0; font-size: 14px;">${today}</p>
          </div>
          
          <!-- Content -->
          <div class="content-padding" style="padding: 20px;">
            <div style="background: #fef3c7; border-left: 4px solid #f59e0b; padding: 12px; margin-bottom: 20px; border-radius: 0 8px 8px 0;">
              <p style="margin: 0; color: #92400e; font-size: 14px;">
                <strong>⚠️ Attenzione:</strong> Ci sono <strong>${filteredProfiles.length}</strong> utenti in attesa di attivazione.
              </p>
            </div>
            
            <div class="table-container" style="overflow-x: auto; -webkit-overflow-scrolling: touch; margin: 0 -10px; padding: 0 10px;">
              <table style="border-collapse: collapse; min-width: 900px; font-size: 12px;">
                <thead>
                  <tr style="background: #1d4ed8; color: white;">
                    <th style="padding: 8px 6px; border: 1px solid #e5e7eb; text-align: left; white-space: nowrap;">Nome</th>
                    <th style="padding: 8px 6px; border: 1px solid #e5e7eb; text-align: left; white-space: nowrap;">Cognome</th>
                    <th style="padding: 8px 6px; border: 1px solid #e5e7eb; text-align: left; white-space: nowrap;">Email</th>
                    <th style="padding: 8px 6px; border: 1px solid #e5e7eb; text-align: left; white-space: nowrap;">Ruolo</th>
                    <th style="padding: 8px 6px; border: 1px solid #e5e7eb; text-align: left; white-space: nowrap;">Clinica</th>
                    <th style="padding: 8px 6px; border: 1px solid #e5e7eb; text-align: left; white-space: nowrap;">CF</th>
                    <th style="padding: 8px 6px; border: 1px solid #e5e7eb; text-align: left; white-space: nowrap; background: #166534;">Username</th>
                    <th style="padding: 8px 6px; border: 1px solid #e5e7eb; text-align: left; white-space: nowrap; background: #92400e;">Password</th>
                    <th style="padding: 8px 6px; border: 1px solid #e5e7eb; text-align: left; white-space: nowrap;">Data Reg.</th>
                  </tr>
                </thead>
                <tbody>
                  ${tableRows}
                </tbody>
              </table>
            </div>
            
            <p style="margin: 15px 0 0 0; color: #6b7280; font-size: 11px; text-align: center;">
              ← Scorri orizzontalmente per vedere tutte le colonne →
            </p>
            
            <div style="margin-top: 20px; padding: 15px; background: #f0fdf4; border-radius: 8px;">
              <p style="margin: 0; color: #166534; font-size: 13px;">
                💡 <strong>Prossimi passi:</strong> Accedi al pannello admin per gestire le attivazioni.
              </p>
            </div>
          </div>
          
          <!-- Footer -->
          <div style="background: #f3f4f6; padding: 15px; text-align: center; border-top: 1px solid #e5e7eb;">
            <p style="margin: 0; color: #6b7280; font-size: 11px;">
              Report generato automaticamente da Primo Up Academy.
            </p>
          </div>
        </div>
      </body>
      </html>
    `;

    // 8. Send email to all admins
    const emailResponse = await resend.emails.send({
      from: "Primo Up Academy <noreply@primogroup.it>",
      to: adminEmails,
      subject: `[Primo Up] ${filteredProfiles.length} utenti in attesa di attivazione - ${today}`,
      html: emailHtml,
    });

    console.log("Email sent successfully:", emailResponse);

    return new Response(
      JSON.stringify({ 
        success: true, 
        message: `Report sent to ${adminEmails.length} admins`,
        pendingUsersCount: filteredProfiles.length,
        recipients: adminEmails,
        emailId: emailResponse.data?.id
      }),
      { status: 200, headers: { "Content-Type": "application/json", ...corsHeaders } }
    );

  } catch (error: any) {
    console.error("Error in send-pending-users-report:", error);
    return new Response(
      JSON.stringify({ success: false, error: error.message }),
      { status: 500, headers: { "Content-Type": "application/json", ...corsHeaders } }
    );
  }
});
