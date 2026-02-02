import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

interface WeeklyKpiData {
  clinic_id: string;
  clinic_name: string;
  week_number: number;
  year: number;
  month_number?: number;
  week_in_month?: number;
  is_month_end?: boolean;
  ticket_medio: number;
  accept_pv: number;
}

interface AlertResult {
  clinic_id: string;
  clinic_name: string;
  cm_id: string | null;
  cm_email: string | null;
  cm_name: string | null;
  tutor_id: string | null;
  tutor_email: string | null;
  delta_ticket_pct: number;
  delta_accept_pct: number;
  alert_severity: 'warning' | 'critical';
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const { weeklyData, sendNotifications = true } = await req.json() as {
      weeklyData: WeeklyKpiData[];
      sendNotifications?: boolean;
    };

    if (!weeklyData || weeklyData.length === 0) {
      return new Response(
        JSON.stringify({ error: "No weekly data provided" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    console.log(`Processing ${weeklyData.length} clinic KPI records...`);

    // Get alert thresholds
    const { data: thresholds } = await supabase
      .from("kpi_alert_thresholds")
      .select("*")
      .eq("is_active", true);

    const ticketThreshold = thresholds?.find(t => t.metric_name === "ticket_medio");
    const acceptThreshold = thresholds?.find(t => t.metric_name === "accept_pv");

    const ticketWarning = ticketThreshold?.warning_threshold ?? -5;
    const ticketCritical = ticketThreshold?.critical_threshold ?? -10;
    const acceptWarning = acceptThreshold?.warning_threshold ?? -3;
    const acceptCritical = acceptThreshold?.critical_threshold ?? -7;

    const alerts: AlertResult[] = [];
    const processedRecords: any[] = [];

    for (const data of weeklyData) {
      // Get previous week data for comparison
      const prevWeek = data.week_number === 1 ? 52 : data.week_number - 1;
      const prevYear = data.week_number === 1 ? data.year - 1 : data.year;

      const { data: prevData } = await supabase
        .from("kpi_weekly_data")
        .select("ticket_medio, accept_pv")
        .eq("clinic_id", data.clinic_id)
        .eq("week_number", prevWeek)
        .eq("year", prevYear)
        .single();

      // Calculate deltas
      let deltaTicket: number | null = null;
      let deltaAccept: number | null = null;
      let alertTriggered = false;
      let alertSeverity: 'warning' | 'critical' | null = null;

      if (prevData && prevData.ticket_medio && prevData.ticket_medio > 0) {
        deltaTicket = ((data.ticket_medio - prevData.ticket_medio) / prevData.ticket_medio) * 100;
      }
      if (prevData && prevData.accept_pv && prevData.accept_pv > 0) {
        deltaAccept = ((data.accept_pv - prevData.accept_pv) / prevData.accept_pv) * 100;
      }

      // Determine if alert should be triggered
      if (deltaTicket !== null || deltaAccept !== null) {
        const ticketAlert = deltaTicket !== null && deltaTicket <= ticketWarning;
        const acceptAlert = deltaAccept !== null && deltaAccept <= acceptWarning;

        if (ticketAlert || acceptAlert) {
          alertTriggered = true;
          
          // Determine severity
          const isCritical = 
            (deltaTicket !== null && deltaTicket <= ticketCritical) ||
            (deltaAccept !== null && deltaAccept <= acceptCritical);
          
          alertSeverity = isCritical ? 'critical' : 'warning';
        }
      }

      // Insert or update weekly data
      const { data: insertedData, error: insertError } = await supabase
        .from("kpi_weekly_data")
        .upsert({
          clinic_id: data.clinic_id,
          week_number: data.week_number,
          year: data.year,
          month_number: data.month_number || null,
          week_in_month: data.week_in_month || null,
          is_month_end: data.is_month_end || false,
          ticket_medio: data.ticket_medio,
          accept_pv: data.accept_pv,
          delta_ticket_pct: deltaTicket,
          delta_accept_pct: deltaAccept,
          alert_triggered: alertTriggered,
          alert_severity: alertSeverity,
        }, {
          onConflict: 'clinic_id,week_number,year'
        })
        .select()
        .single();

      if (insertError) {
        console.error(`Error inserting data for clinic ${data.clinic_id}:`, insertError);
        continue;
      }

      processedRecords.push(insertedData);

      // If month_end flag is set, copy data to egoless_clinic_kpi for official ranking
      if (data.is_month_end && data.month_number) {
        console.log(`Month-end data for clinic ${data.clinic_id}, copying to monthly KPI...`);
        
        const { error: monthlyError } = await supabase
          .from("egoless_clinic_kpi")
          .upsert({
            clinic_id: data.clinic_id,
            month_number: data.month_number,
            year: data.year,
            ticket_medio_accettato: data.ticket_medio,
            accept_pv_percentage: data.accept_pv,
            is_baseline: false,
          }, {
            onConflict: 'clinic_id,month_number,year,is_baseline'
          });

        if (monthlyError) {
          console.error(`Error copying to monthly KPI for clinic ${data.clinic_id}:`, monthlyError);
        } else {
          console.log(`Successfully copied month-end data to egoless_clinic_kpi for ${data.clinic_id}`);
        }
      }

      if (insertError) {
        console.error(`Error inserting data for clinic ${data.clinic_id}:`, insertError);
        continue;
      }

      processedRecords.push(insertedData);

      // If alert triggered, gather info for notifications
      if (alertTriggered) {
        // Get clinic info and CM
        const { data: clinic } = await supabase
          .from("clinics")
          .select("name, cm_id")
          .eq("id", data.clinic_id)
          .single();

        // Get CM info
        let cmInfo = null;
        if (clinic?.cm_id) {
          const { data: cm } = await supabase
            .from("profiles")
            .select("id, email, first_name, last_name")
            .eq("id", clinic.cm_id)
            .single();
          cmInfo = cm;
        }

        // Get tutor for this clinic's group
        const { data: groupInfo } = await supabase
          .from("egoless_group_clinics")
          .select(`
            group_id,
            egoless_groups!inner(tutor_id)
          `)
          .eq("clinic_id", data.clinic_id)
          .single();

        let tutorInfo = null;
        const groups = groupInfo?.egoless_groups as unknown as { tutor_id: string } | null;
        if (groups?.tutor_id) {
          const { data: tutor } = await supabase
            .from("profiles")
            .select("id, email, first_name, last_name")
            .eq("id", groups.tutor_id)
            .single();
          tutorInfo = tutor;
        }

        alerts.push({
          clinic_id: data.clinic_id,
          clinic_name: clinic?.name || data.clinic_name,
          cm_id: cmInfo?.id || null,
          cm_email: cmInfo?.email || null,
          cm_name: cmInfo ? `${cmInfo.first_name} ${cmInfo.last_name}` : null,
          tutor_id: tutorInfo?.id || null,
          tutor_email: tutorInfo?.email || null,
          delta_ticket_pct: deltaTicket ?? 0,
          delta_accept_pct: deltaAccept ?? 0,
          alert_severity: alertSeverity!,
        });

        // Create pending performance report for CM to fill
        if (cmInfo?.id) {
          await supabase
            .from("kpi_performance_reports")
            .upsert({
              clinic_id: data.clinic_id,
              weekly_data_id: insertedData.id,
              cm_id: cmInfo.id,
              week_number: data.week_number,
              year: data.year,
              delta_ticket_pct: deltaTicket,
              delta_accept_pct: deltaAccept,
              status: 'pending',
            }, {
              onConflict: 'clinic_id,week_number,year'
            });
        }
      }
    }

    // Send notifications if enabled
    if (sendNotifications && alerts.length > 0) {
      console.log(`Sending alerts for ${alerts.length} clinics...`);

      for (const alert of alerts) {
        // Create in-app notification for CM
        if (alert.cm_id) {
          await supabase.from("user_notifications").insert({
            user_id: alert.cm_id,
            title: alert.alert_severity === 'critical' 
              ? "⚠️ Calo performance critico" 
              : "📉 Calo performance rilevato",
            body: `I KPI della settimana mostrano un calo. Compila il questionario per ricevere supporto.`,
            event_type: "kpi_alert",
            url: "/my-clinic?tab=performance",
          });
        }

        // Create in-app notification for Tutor
        if (alert.tutor_id) {
          await supabase.from("user_notifications").insert({
            user_id: alert.tutor_id,
            title: "🔔 Alert KPI clinica",
            body: `${alert.clinic_name}: calo ticket ${alert.delta_ticket_pct.toFixed(1)}%, accept ${alert.delta_accept_pct.toFixed(1)}%`,
            event_type: "kpi_alert",
            url: "/tutor?tab=alerts",
          });
        }

        // Send email to CM
        if (alert.cm_email) {
          try {
            await supabase.functions.invoke("send-email", {
              body: {
                to: alert.cm_email,
                subject: alert.alert_severity === 'critical'
                  ? `⚠️ [Urgente] Calo performance - ${alert.clinic_name}`
                  : `📉 Report settimanale - ${alert.clinic_name}`,
                html: generateCMEmailHtml(alert),
              },
            });
          } catch (emailError) {
            console.error(`Failed to send email to CM ${alert.cm_email}:`, emailError);
          }
        }

        // Send email to Tutor
        if (alert.tutor_email) {
          try {
            await supabase.functions.invoke("send-email", {
              body: {
                to: alert.tutor_email,
                subject: `🔔 Alert KPI: ${alert.clinic_name}`,
                html: generateTutorEmailHtml(alert),
              },
            });
          } catch (emailError) {
            console.error(`Failed to send email to tutor ${alert.tutor_email}:`, emailError);
          }
        }
      }
    }

    console.log(`Processed ${processedRecords.length} records, ${alerts.length} alerts triggered`);

    return new Response(
      JSON.stringify({
        success: true,
        processed: processedRecords.length,
        alerts: alerts.length,
        alertDetails: alerts,
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );

  } catch (error) {
    console.error("Error processing weekly KPI:", error);
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});

function generateCMEmailHtml(alert: AlertResult): string {
  const severityColor = alert.alert_severity === 'critical' ? '#DC2626' : '#F59E0B';
  const severityText = alert.alert_severity === 'critical' ? 'CRITICO' : 'ATTENZIONE';
  
  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
</head>
<body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; margin: 0; padding: 20px; background-color: #f5f5f5;">
  <div style="max-width: 600px; margin: 0 auto; background: white; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 6px rgba(0,0,0,0.1);">
    <div style="background: ${severityColor}; color: white; padding: 20px; text-align: center;">
      <h1 style="margin: 0; font-size: 24px;">${severityText}: Calo Performance</h1>
      <p style="margin: 10px 0 0; opacity: 0.9;">${alert.clinic_name}</p>
    </div>
    
    <div style="padding: 24px;">
      <p style="color: #333; font-size: 16px; line-height: 1.6;">
        Ciao${alert.cm_name ? ` ${alert.cm_name.split(' ')[0]}` : ''},
      </p>
      
      <p style="color: #333; font-size: 16px; line-height: 1.6;">
        Abbiamo rilevato un <strong>calo significativo</strong> nei KPI della tua clinica rispetto alla settimana precedente:
      </p>
      
      <div style="background: #f8f9fa; border-radius: 8px; padding: 16px; margin: 20px 0;">
        <div style="display: flex; justify-content: space-between; margin-bottom: 12px;">
          <span style="color: #666;">Ticket Medio:</span>
          <span style="color: ${alert.delta_ticket_pct < -5 ? '#DC2626' : '#333'}; font-weight: bold;">
            ${alert.delta_ticket_pct >= 0 ? '+' : ''}${alert.delta_ticket_pct.toFixed(1)}%
          </span>
        </div>
        <div style="display: flex; justify-content: space-between;">
          <span style="color: #666;">Accept PV:</span>
          <span style="color: ${alert.delta_accept_pct < -3 ? '#DC2626' : '#333'}; font-weight: bold;">
            ${alert.delta_accept_pct >= 0 ? '+' : ''}${alert.delta_accept_pct.toFixed(1)}%
          </span>
        </div>
      </div>
      
      <p style="color: #333; font-size: 16px; line-height: 1.6;">
        📝 <strong>Ti chiediamo di compilare un breve questionario</strong> per aiutarci a capire cosa è successo e come possiamo supportarti al meglio.
      </p>
      
      <div style="text-align: center; margin: 30px 0;">
        <a href="https://egoless2026.lovable.app/my-clinic?tab=performance" 
           style="display: inline-block; background: #7C3AED; color: white; text-decoration: none; padding: 14px 32px; border-radius: 8px; font-weight: bold; font-size: 16px;">
          Compila il Questionario
        </a>
      </div>
      
      <p style="color: #666; font-size: 14px; line-height: 1.6;">
        💡 Ricorda: questo processo serve per aiutarti, non per giudicarti. Il tutor utilizzerà le tue risposte per fornirti supporto mirato.
      </p>
    </div>
    
    <div style="background: #f8f9fa; padding: 16px; text-align: center;">
      <p style="color: #999; font-size: 12px; margin: 0;">
        Primo Caredent Academy - Sistema di Supporto Performance
      </p>
    </div>
  </div>
</body>
</html>`;
}

function generateTutorEmailHtml(alert: AlertResult): string {
  const severityColor = alert.alert_severity === 'critical' ? '#DC2626' : '#F59E0B';
  
  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
</head>
<body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; margin: 0; padding: 20px; background-color: #f5f5f5;">
  <div style="max-width: 600px; margin: 0 auto; background: white; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 6px rgba(0,0,0,0.1);">
    <div style="background: #7C3AED; color: white; padding: 20px; text-align: center;">
      <h1 style="margin: 0; font-size: 24px;">🔔 Alert KPI Clinica</h1>
    </div>
    
    <div style="padding: 24px;">
      <div style="background: ${severityColor}15; border-left: 4px solid ${severityColor}; padding: 12px 16px; margin-bottom: 20px; border-radius: 0 8px 8px 0;">
        <strong style="color: ${severityColor};">${alert.clinic_name}</strong>
        <span style="color: #666; font-size: 14px;"> - ${alert.alert_severity === 'critical' ? 'Calo Critico' : 'Calo Significativo'}</span>
      </div>
      
      <div style="background: #f8f9fa; border-radius: 8px; padding: 16px; margin: 20px 0;">
        <h3 style="margin: 0 0 12px; color: #333; font-size: 16px;">Variazioni settimanali:</h3>
        <div style="display: flex; justify-content: space-between; margin-bottom: 8px;">
          <span style="color: #666;">Ticket Medio:</span>
          <span style="color: ${alert.delta_ticket_pct < -5 ? '#DC2626' : '#333'}; font-weight: bold;">
            ${alert.delta_ticket_pct >= 0 ? '+' : ''}${alert.delta_ticket_pct.toFixed(1)}%
          </span>
        </div>
        <div style="display: flex; justify-content: space-between;">
          <span style="color: #666;">Accept PV:</span>
          <span style="color: ${alert.delta_accept_pct < -3 ? '#DC2626' : '#333'}; font-weight: bold;">
            ${alert.delta_accept_pct >= 0 ? '+' : ''}${alert.delta_accept_pct.toFixed(1)}%
          </span>
        </div>
      </div>
      
      ${alert.cm_name ? `
      <p style="color: #333; font-size: 16px; line-height: 1.6;">
        <strong>CM:</strong> ${alert.cm_name}
      </p>
      ` : ''}
      
      <p style="color: #333; font-size: 16px; line-height: 1.6;">
        È stato inviato un questionario al CM per raccogliere informazioni sulle cause del calo. 
        Riceverai una notifica quando il questionario sarà compilato.
      </p>
      
      <div style="text-align: center; margin: 30px 0;">
        <a href="https://egoless2026.lovable.app/tutor?tab=alerts" 
           style="display: inline-block; background: #7C3AED; color: white; text-decoration: none; padding: 14px 32px; border-radius: 8px; font-weight: bold; font-size: 16px;">
          Vai alla Dashboard
        </a>
      </div>
    </div>
    
    <div style="background: #f8f9fa; padding: 16px; text-align: center;">
      <p style="color: #999; font-size: 12px; margin: 0;">
        Primo Caredent Academy - Sistema di Monitoraggio KPI
      </p>
    </div>
  </div>
</body>
</html>`;
}
