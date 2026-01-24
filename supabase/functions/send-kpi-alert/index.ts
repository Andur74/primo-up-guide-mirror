import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { Resend } from "https://esm.sh/resend@2.0.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface KpiAlertRequest {
  clinic_ids?: string[];
  month: number;
  year: number;
}

interface ClinicKpiData {
  clinic_id: string;
  clinic_name: string;
  baseline_ticket: number | null;
  baseline_accept: number | null;
  current_ticket: number | null;
  current_accept: number | null;
  delta_ticket: number | null;
  delta_accept: number | null;
  score: number;
}

interface AMData {
  id: string;
  email: string;
  name: string;
  clinics: ClinicKpiData[];
}

const resend = new Resend(Deno.env.get("RESEND_API_KEY"));

// Calculate delta percentage
function calculateDelta(baseline: number | null, current: number | null): number | null {
  if (baseline === null || baseline === 0 || current === null) return null;
  return ((current - baseline) / baseline) * 100;
}

// Calculate weighted score (70% ticket, 30% accept)
function calculateScore(deltaTicket: number | null, deltaAccept: number | null): number {
  const ticketContrib = (deltaTicket ?? 0) * 0.70;
  const acceptContrib = (deltaAccept ?? 0) * 0.30;
  return ticketContrib + acceptContrib;
}

// Format number with sign and percentage
function formatDelta(value: number | null): string {
  if (value === null) return "N/D";
  const sign = value >= 0 ? "+" : "";
  return `${sign}${value.toFixed(1)}%`;
}

// Format score with color coding
function getScoreColor(score: number): string {
  if (score >= 0) return "#22c55e"; // green
  if (score >= -5) return "#f59e0b"; // amber
  return "#ef4444"; // red
}

// Generate email HTML
function generateEmailHtml(am: AMData, month: number, year: number): string {
  const monthNames = [
    "Gennaio", "Febbraio", "Marzo", "Aprile", "Maggio", "Giugno",
    "Luglio", "Agosto", "Settembre", "Ottobre", "Novembre", "Dicembre"
  ];
  
  const monthName = monthNames[month - 1];
  
  const clinicRows = am.clinics
    .sort((a, b) => a.score - b.score) // worst first
    .map(c => `
      <tr>
        <td style="padding: 12px 16px; border-bottom: 1px solid #e5e7eb; font-weight: 500;">
          ${c.clinic_name}
        </td>
        <td style="padding: 12px 16px; border-bottom: 1px solid #e5e7eb; text-align: center; color: ${c.delta_ticket !== null && c.delta_ticket < 0 ? '#ef4444' : '#22c55e'};">
          ${formatDelta(c.delta_ticket)}
        </td>
        <td style="padding: 12px 16px; border-bottom: 1px solid #e5e7eb; text-align: center; color: ${c.delta_accept !== null && c.delta_accept < 0 ? '#ef4444' : '#22c55e'};">
          ${formatDelta(c.delta_accept)}
        </td>
        <td style="padding: 12px 16px; border-bottom: 1px solid #e5e7eb; text-align: center;">
          <span style="display: inline-block; padding: 4px 12px; border-radius: 9999px; font-weight: 600; color: white; background-color: ${getScoreColor(c.score)};">
            ${c.score.toFixed(1)}
          </span>
        </td>
      </tr>
    `)
    .join("");

  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
</head>
<body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; background-color: #f3f4f6;">
  <div style="max-width: 600px; margin: 0 auto; padding: 20px;">
    <div style="background: linear-gradient(135deg, #dc2626 0%, #991b1b 100%); border-radius: 12px 12px 0 0; padding: 24px; text-align: center;">
      <h1 style="margin: 0; color: white; font-size: 24px;">⚠️ Alert Performance KPI</h1>
      <p style="margin: 8px 0 0 0; color: rgba(255,255,255,0.9); font-size: 16px;">${monthName} ${year}</p>
    </div>
    
    <div style="background: white; padding: 24px; border-radius: 0 0 12px 12px; box-shadow: 0 4px 6px rgba(0,0,0,0.1);">
      <p style="margin: 0 0 20px 0; color: #374151; font-size: 15px;">
        Ciao <strong>${am.name}</strong>,
      </p>
      
      <p style="margin: 0 0 20px 0; color: #374151; font-size: 15px;">
        Dopo l'ultimo caricamento dei dati KPI, <strong style="color: #dc2626;">${am.clinics.length} clinic${am.clinics.length === 1 ? 'a' : 'he'}</strong> nella tua area 
        ${am.clinics.length === 1 ? 'mostra' : 'mostrano'} uno <strong>score negativo</strong> rispetto alla baseline.
      </p>
      
      <table style="width: 100%; border-collapse: collapse; margin: 20px 0; border-radius: 8px; overflow: hidden; border: 1px solid #e5e7eb;">
        <thead>
          <tr style="background-color: #f9fafb;">
            <th style="padding: 12px 16px; text-align: left; font-weight: 600; color: #374151; border-bottom: 2px solid #e5e7eb;">Clinica</th>
            <th style="padding: 12px 16px; text-align: center; font-weight: 600; color: #374151; border-bottom: 2px solid #e5e7eb;">Δ Ticket</th>
            <th style="padding: 12px 16px; text-align: center; font-weight: 600; color: #374151; border-bottom: 2px solid #e5e7eb;">Δ Accept</th>
            <th style="padding: 12px 16px; text-align: center; font-weight: 600; color: #374151; border-bottom: 2px solid #e5e7eb;">Score</th>
          </tr>
        </thead>
        <tbody>
          ${clinicRows}
        </tbody>
      </table>
      
      <p style="margin: 20px 0; color: #6b7280; font-size: 13px; line-height: 1.5;">
        <strong>Come viene calcolato lo score:</strong><br>
        Score = (Δ Ticket × 70%) + (Δ Accept × 30%)<br>
        I delta sono calcolati rispetto alla media baseline dei 5 mesi precedenti.
      </p>
      
      <div style="text-align: center; margin-top: 24px;">
        <a href="https://egoless2026.lovable.app/group" 
           style="display: inline-block; padding: 12px 32px; background: linear-gradient(135deg, #3b82f6 0%, #1d4ed8 100%); color: white; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 15px;">
          Vai alla Dashboard
        </a>
      </div>
    </div>
    
    <p style="text-align: center; margin-top: 20px; color: #9ca3af; font-size: 12px;">
      Egoless 2026 - Primo Group
    </p>
  </div>
</body>
</html>
  `;
}

serve(async (req: Request): Promise<Response> => {
  // Handle CORS
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const { clinic_ids, month, year }: KpiAlertRequest = await req.json();
    
    console.log(`Processing KPI alerts for month ${month}/${year}, clinics: ${clinic_ids?.length || 'all'}`);

    // 1. Get all KPI data (baseline and current)
    let kpiQuery = supabase
      .from("egoless_clinic_kpi")
      .select("clinic_id, month_number, year, ticket_medio_accettato, accept_pv_percentage, is_baseline");
    
    if (clinic_ids && clinic_ids.length > 0) {
      kpiQuery = kpiQuery.in("clinic_id", clinic_ids);
    }

    const { data: kpis, error: kpiError } = await kpiQuery;
    if (kpiError) throw kpiError;

    if (!kpis || kpis.length === 0) {
      console.log("No KPI data found");
      return new Response(JSON.stringify({ success: true, alerts_sent: 0, message: "No KPI data" }), {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // 2. Get clinic names
    const clinicIds = [...new Set(kpis.map(k => k.clinic_id))];
    const { data: clinics, error: clinicsError } = await supabase
      .from("clinics")
      .select("id, name")
      .in("id", clinicIds);
    if (clinicsError) throw clinicsError;

    const clinicNameMap = new Map(clinics?.map(c => [c.id, c.name]) || []);

    // 3. Calculate scores for each clinic
    const clinicScores: ClinicKpiData[] = [];

    for (const clinicId of clinicIds) {
      const clinicKpis = kpis.filter(k => k.clinic_id === clinicId);
      const baselineKpis = clinicKpis.filter(k => k.is_baseline);
      const monthKpis = clinicKpis.filter(k => !k.is_baseline);

      if (baselineKpis.length === 0 || monthKpis.length === 0) continue;

      // Calculate baseline averages
      const baselineTickets = baselineKpis.map(k => k.ticket_medio_accettato).filter((v): v is number => v !== null);
      const baselineAccepts = baselineKpis.map(k => k.accept_pv_percentage).filter((v): v is number => v !== null);
      
      const baselineTicket = baselineTickets.length > 0 
        ? baselineTickets.reduce((a, b) => a + b, 0) / baselineTickets.length 
        : null;
      const baselineAccept = baselineAccepts.length > 0 
        ? baselineAccepts.reduce((a, b) => a + b, 0) / baselineAccepts.length 
        : null;

      // Calculate cumulative average for current months
      const currentTickets = monthKpis.map(k => k.ticket_medio_accettato).filter((v): v is number => v !== null);
      const currentAccepts = monthKpis.map(k => k.accept_pv_percentage).filter((v): v is number => v !== null);
      
      const currentTicket = currentTickets.length > 0 
        ? currentTickets.reduce((a, b) => a + b, 0) / currentTickets.length 
        : null;
      const currentAccept = currentAccepts.length > 0 
        ? currentAccepts.reduce((a, b) => a + b, 0) / currentAccepts.length 
        : null;

      const deltaTicket = calculateDelta(baselineTicket, currentTicket);
      const deltaAccept = calculateDelta(baselineAccept, currentAccept);
      const score = calculateScore(deltaTicket, deltaAccept);

      // Only include clinics with negative score
      if (score < 0) {
        clinicScores.push({
          clinic_id: clinicId,
          clinic_name: clinicNameMap.get(clinicId) || "Clinica sconosciuta",
          baseline_ticket: baselineTicket,
          baseline_accept: baselineAccept,
          current_ticket: currentTicket,
          current_accept: currentAccept,
          delta_ticket: deltaTicket,
          delta_accept: deltaAccept,
          score,
        });
      }
    }

    console.log(`Found ${clinicScores.length} clinics with negative score`);

    if (clinicScores.length === 0) {
      return new Response(JSON.stringify({ 
        success: true, 
        alerts_sent: 0, 
        message: "No clinics with negative score" 
      }), {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // 4. Find Area Managers for these clinics
    const negativeClinicIds = clinicScores.map(c => c.clinic_id);
    
    // Get user-clinic associations for AM role users
    const { data: amAssociations, error: assocError } = await supabase
      .from("user_clinic_associations")
      .select(`
        user_id,
        clinic_id,
        profiles!inner(id, email, first_name, last_name),
        user_roles!inner(role)
      `)
      .in("clinic_id", negativeClinicIds)
      .eq("user_roles.role", "am");

    if (assocError) {
      console.error("Error fetching AM associations:", assocError);
      // Try alternative approach - get AMs directly
    }

    // Group clinics by AM
    const amMap = new Map<string, AMData>();

    if (amAssociations && amAssociations.length > 0) {
      for (const assoc of amAssociations) {
        const profile = assoc.profiles as any;
        if (!profile?.email) continue;

        const amId = profile.id;
        const clinicData = clinicScores.find(c => c.clinic_id === assoc.clinic_id);
        if (!clinicData) continue;

        if (!amMap.has(amId)) {
          amMap.set(amId, {
            id: amId,
            email: profile.email,
            name: [profile.first_name, profile.last_name].filter(Boolean).join(" ") || "Area Manager",
            clinics: [],
          });
        }

        amMap.get(amId)!.clinics.push(clinicData);
      }
    }

    // Alternative: Check if AMs are linked via clinic.am_id or similar field
    if (amMap.size === 0) {
      console.log("No AM associations found via user_clinic_associations, trying clinic.am field");
      
      // Get clinics with AM info
      const { data: clinicsWithAm } = await supabase
        .from("clinics")
        .select("id, am")
        .in("id", negativeClinicIds)
        .not("am", "is", null);

      if (clinicsWithAm && clinicsWithAm.length > 0) {
        // AM field might contain AM initials or reference - log for debugging
        console.log("Clinics with AM field:", clinicsWithAm.map(c => ({ id: c.id, am: c.am })));
      }
    }

    console.log(`Found ${amMap.size} Area Managers to notify`);

    // 5. Send emails to each AM
    let emailsSent = 0;
    const emailErrors: string[] = [];

    for (const am of amMap.values()) {
      try {
        const htmlContent = generateEmailHtml(am, month, year);
        
        const { error: emailError } = await resend.emails.send({
          from: "Egoless 2026 <no-reply@primogroup.it>",
          to: [am.email],
          subject: `⚠️ Alert KPI: ${am.clinics.length} clinic${am.clinics.length === 1 ? 'a' : 'he'} sotto performance`,
          html: htmlContent,
        });

        if (emailError) {
          console.error(`Error sending email to ${am.email}:`, emailError);
          emailErrors.push(`${am.email}: ${emailError.message}`);
        } else {
          console.log(`Email sent to ${am.email} for ${am.clinics.length} clinics`);
          emailsSent++;
        }
      } catch (err) {
        console.error(`Exception sending email to ${am.email}:`, err);
        emailErrors.push(`${am.email}: ${err}`);
      }
    }

    // 6. Log the alert in notification_logs
    if (emailsSent > 0) {
      await supabase.from("notification_logs").insert({
        event_type: "kpi_alert_am",
        success_count: emailsSent,
        failure_count: emailErrors.length,
        metadata: {
          month,
          year,
          clinics_with_negative_score: clinicScores.length,
          ams_notified: emailsSent,
        },
      });
    }

    return new Response(JSON.stringify({
      success: true,
      clinics_analyzed: clinicIds.length,
      clinics_with_negative_score: clinicScores.length,
      ams_found: amMap.size,
      alerts_sent: emailsSent,
      errors: emailErrors,
    }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });

  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    console.error("Error in send-kpi-alert:", error);
    return new Response(JSON.stringify({ error: errorMessage }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
