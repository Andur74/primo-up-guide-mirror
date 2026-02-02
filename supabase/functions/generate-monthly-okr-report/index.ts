import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version',
};

interface GroupDetail {
  group_id: string;
  group_name: string;
  tutor_name: string | null;
  participation_rate: number;
  quality_rate: number;
  report_rate: number;
  ia_score: number;
  ticket_delta: number | null;
  kr3_status: 'strong' | 'partial' | 'weak';
  clinics_count: number;
}

const handler = async (req: Request): Promise<Response> => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Parse request body for manual triggers
    let requestBody: { year?: number; month?: number; force?: boolean } = {};
    try {
      requestBody = await req.json();
    } catch {
      // No body or invalid JSON - use defaults
    }

    // Determine target month/year (default: previous month)
    const now = new Date();
    let targetMonth = requestBody.month || (now.getMonth() === 0 ? 12 : now.getMonth());
    let targetYear = requestBody.year || (now.getMonth() === 0 ? now.getFullYear() - 1 : now.getFullYear());
    const force = requestBody.force || false;

    console.log(`Generating OKR report for ${targetMonth}/${targetYear}, force=${force}`);

    // Check if report already exists
    const { data: existingReport } = await supabase
      .from('egoless_okr_monthly_reports')
      .select('id, report_status')
      .eq('year', targetYear)
      .eq('month_number', targetMonth)
      .maybeSingle();

    if (existingReport && !force) {
      if (existingReport.report_status === 'sent' || existingReport.report_status === 'generated') {
        console.log('Report already exists, skipping');
        return new Response(JSON.stringify({ 
          message: 'Report already exists', 
          report_id: existingReport.id 
        }), {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
    }

    // ========== KR1: KPI Guida (Ticket Fatturato) ==========
    console.log('Calculating KR1...');
    
    const { data: kpiData } = await supabase
      .from('egoless_clinic_kpi')
      .select('ticket_medio_accettato, accept_pv_percentage')
      .eq('year', targetYear)
      .eq('month_number', targetMonth)
      .eq('is_baseline', false);

    const validKpiData = kpiData?.filter(k => k.ticket_medio_accettato !== null) || [];
    const kr1_company_ticket_value = validKpiData.length > 0
      ? validKpiData.reduce((sum, k) => sum + (k.ticket_medio_accettato || 0), 0) / validKpiData.length
      : null;

    // Get previous month for delta calculation
    const prevMonth = targetMonth === 1 ? 12 : targetMonth - 1;
    const prevYear = targetMonth === 1 ? targetYear - 1 : targetYear;
    
    const { data: prevKpiData } = await supabase
      .from('egoless_clinic_kpi')
      .select('ticket_medio_accettato')
      .eq('year', prevYear)
      .eq('month_number', prevMonth)
      .eq('is_baseline', false);

    const validPrevKpiData = prevKpiData?.filter(k => k.ticket_medio_accettato !== null) || [];
    const kr1_previous_month_ticket = validPrevKpiData.length > 0
      ? validPrevKpiData.reduce((sum, k) => sum + (k.ticket_medio_accettato || 0), 0) / validPrevKpiData.length
      : null;

    const kr1_company_ticket_delta = (kr1_company_ticket_value && kr1_previous_month_ticket)
      ? ((kr1_company_ticket_value - kr1_previous_month_ticket) / kr1_previous_month_ticket) * 100
      : null;

    // ========== KR2: Allenamento Reale ==========
    console.log('Calculating KR2...');

    // Get all sessions for the month
    const { data: sessions } = await supabase
      .from('egoless_roleplay_sessions')
      .select(`
        id,
        group_id,
        status,
        group:egoless_groups(id, name, tutor_id)
      `)
      .eq('year', targetYear)
      .eq('month_number', targetMonth);

    const kr2_sessions_total = sessions?.length || 0;
    const completedSessions = sessions?.filter(s => s.status === 'completed') || [];
    const kr2_sessions_completed = completedSessions.length;

    // Get tutor reports for these sessions
    const sessionIds = sessions?.map(s => s.id) || [];
    let reportsData: any[] = [];
    let attendanceData: any[] = [];
    
    if (sessionIds.length > 0) {
      const { data: reports } = await supabase
        .from('egoless_tutor_reports')
        .select('session_id, quality')
        .in('session_id', sessionIds);
      reportsData = reports || [];

      const { data: attendance } = await supabase
        .from('egoless_roleplay_attendance')
        .select('session_id, status')
        .in('session_id', sessionIds);
      attendanceData = attendance || [];
    }

    // Calculate company-wide KR2 metrics
    const totalAttendance = attendanceData.length;
    const presentCount = attendanceData.filter(a => a.status === 'present' || a.status === 'late').length;
    const kr2_participation_rate_company = totalAttendance > 0 ? (presentCount / totalAttendance) * 100 : 0;

    const reportsWithQuality = reportsData.filter(r => r.quality !== null);
    const effectiveReports = reportsWithQuality.filter(r => r.quality === 'effective').length;
    const kr2_quality_rate_company = reportsWithQuality.length > 0 
      ? (effectiveReports / reportsWithQuality.length) * 100 
      : 0;

    const kr2_report_rate_company = kr2_sessions_completed > 0 
      ? (reportsData.length / kr2_sessions_completed) * 100 
      : 0;

    // ========== Calculate per-group details ==========
    console.log('Calculating group details...');

    // Get all groups
    const { data: groups } = await supabase
      .from('egoless_groups')
      .select(`
        id,
        name,
        tutor_id,
        tutor:profiles!egoless_groups_tutor_id_fkey(first_name, last_name)
      `);

    // Get group clinics count
    const { data: groupClinics } = await supabase
      .from('egoless_group_clinics')
      .select('group_id, clinic_id');

    const clinicsPerGroup: Record<string, string[]> = {};
    groupClinics?.forEach(gc => {
      if (!clinicsPerGroup[gc.group_id]) clinicsPerGroup[gc.group_id] = [];
      clinicsPerGroup[gc.group_id].push(gc.clinic_id);
    });

    const groupDetails: GroupDetail[] = [];
    let strongCount = 0, partialCount = 0, weakCount = 0;

    for (const group of (groups || [])) {
      const groupSessions = sessions?.filter(s => s.group_id === group.id) || [];
      const groupSessionIds = groupSessions.map(s => s.id);
      
      // Group participation
      const groupAttendance = attendanceData.filter(a => groupSessionIds.includes(a.session_id));
      const groupPresent = groupAttendance.filter(a => a.status === 'present' || a.status === 'late').length;
      const participation_rate = groupAttendance.length > 0 ? groupPresent / groupAttendance.length : 0;

      // Group quality
      const groupReports = reportsData.filter(r => groupSessionIds.includes(r.session_id));
      const groupReportsWithQuality = groupReports.filter(r => r.quality !== null);
      const groupEffective = groupReportsWithQuality.filter(r => r.quality === 'effective').length;
      const quality_rate = groupReportsWithQuality.length > 0 ? groupEffective / groupReportsWithQuality.length : 0;

      // Group report rate
      const groupCompletedSessions = groupSessions.filter(s => s.status === 'completed').length;
      const report_rate = groupCompletedSessions > 0 ? groupReports.length / groupCompletedSessions : 0;

      // IA Score (Indice Allenamento)
      const ia_score = (participation_rate + quality_rate + report_rate) / 3;

      // Get group ticket delta
      const groupClinicIds = clinicsPerGroup[group.id] || [];
      let ticket_delta: number | null = null;
      
      if (groupClinicIds.length > 0) {
        const { data: groupKpi } = await supabase
          .from('egoless_clinic_kpi')
          .select('ticket_medio_accettato')
          .in('clinic_id', groupClinicIds)
          .eq('year', targetYear)
          .eq('month_number', targetMonth)
          .eq('is_baseline', false);

        const { data: groupPrevKpi } = await supabase
          .from('egoless_clinic_kpi')
          .select('ticket_medio_accettato')
          .in('clinic_id', groupClinicIds)
          .eq('year', prevYear)
          .eq('month_number', prevMonth)
          .eq('is_baseline', false);

        const validGroupKpi = groupKpi?.filter(k => k.ticket_medio_accettato !== null) || [];
        const validGroupPrevKpi = groupPrevKpi?.filter(k => k.ticket_medio_accettato !== null) || [];

        if (validGroupKpi.length > 0 && validGroupPrevKpi.length > 0) {
          const currentAvg = validGroupKpi.reduce((s, k) => s + (k.ticket_medio_accettato || 0), 0) / validGroupKpi.length;
          const prevAvg = validGroupPrevKpi.reduce((s, k) => s + (k.ticket_medio_accettato || 0), 0) / validGroupPrevKpi.length;
          ticket_delta = prevAvg > 0 ? ((currentAvg - prevAvg) / prevAvg) * 100 : null;
        }
      }

      // KR3 classification
      let kr3_status: 'strong' | 'partial' | 'weak';
      if (ia_score >= 0.7 && ticket_delta !== null && ticket_delta > 0) {
        kr3_status = 'strong';
        strongCount++;
      } else if (ia_score >= 0.7 && (ticket_delta === null || ticket_delta <= 0)) {
        kr3_status = 'partial';
        partialCount++;
      } else {
        kr3_status = 'weak';
        weakCount++;
      }

      const tutor = group.tutor as any;
      groupDetails.push({
        group_id: group.id,
        group_name: group.name,
        tutor_name: tutor ? `${tutor.first_name || ''} ${tutor.last_name || ''}`.trim() : null,
        participation_rate,
        quality_rate,
        report_rate,
        ia_score,
        ticket_delta,
        kr3_status,
        clinics_count: groupClinicIds.length,
      });
    }

    // KR3 distribution
    const totalGroups = groupDetails.length || 1;
    const kr3_company_distribution = {
      strong: (strongCount / totalGroups) * 100,
      partial: (partialCount / totalGroups) * 100,
      weak: (weakCount / totalGroups) * 100,
    };

    // KR4: Average group score (based on ticket delta where available)
    const groupsWithTicketDelta = groupDetails.filter(g => g.ticket_delta !== null);
    const kr4_avg_group_score = groupsWithTicketDelta.length > 0
      ? groupsWithTicketDelta.reduce((sum, g) => sum + (g.ticket_delta || 0), 0) / groupsWithTicketDelta.length
      : null;

    // ========== Save or update report ==========
    console.log('Saving report...');

    const reportData = {
      year: targetYear,
      month_number: targetMonth,
      kr1_company_ticket_value,
      kr1_company_ticket_delta,
      kr1_previous_month_ticket,
      kr2_participation_rate_company,
      kr2_quality_rate_company,
      kr2_report_rate_company,
      kr2_sessions_total,
      kr2_sessions_completed,
      kr3_company_distribution,
      kr4_avg_group_score,
      group_details: groupDetails,
      generated_at: new Date().toISOString(),
      report_status: 'generated',
    };

    let savedReport;
    if (existingReport) {
      const { data, error } = await supabase
        .from('egoless_okr_monthly_reports')
        .update(reportData)
        .eq('id', existingReport.id)
        .select()
        .single();
      if (error) throw error;
      savedReport = data;
    } else {
      const { data, error } = await supabase
        .from('egoless_okr_monthly_reports')
        .insert(reportData)
        .select()
        .single();
      if (error) throw error;
      savedReport = data;
    }

    // ========== Send email to admins ==========
    console.log('Sending email to admins...');

    const { data: adminUsers } = await supabase
      .from('user_roles')
      .select('user_id')
      .eq('role', 'admin');

    if (adminUsers && adminUsers.length > 0) {
      const adminIds = adminUsers.map(u => u.user_id);
      const { data: adminProfiles } = await supabase
        .from('profiles')
        .select('email, first_name')
        .in('id', adminIds);

      const MONTHS_IT = ['Gennaio', 'Febbraio', 'Marzo', 'Aprile', 'Maggio', 'Giugno',
        'Luglio', 'Agosto', 'Settembre', 'Ottobre', 'Novembre', 'Dicembre'];
      const monthName = MONTHS_IT[targetMonth - 1];

      for (const admin of (adminProfiles || [])) {
        if (!admin.email) continue;
        
        try {
          await supabase.functions.invoke('send-email', {
            body: {
              to: admin.email,
              subject: `Egoless 2026 – Report OKR – ${monthName} ${targetYear}`,
              html: `
                <h1>Report OKR Mensile - ${monthName} ${targetYear}</h1>
                <p>Ciao ${admin.first_name || 'Admin'},</p>
                <p>Il report OKR per ${monthName} ${targetYear} è stato generato automaticamente.</p>
                
                <h2>Riepilogo</h2>
                <ul>
                  <li><strong>KR1 - Ticket Medio:</strong> €${kr1_company_ticket_value?.toFixed(0) || 'N/A'} 
                    ${kr1_company_ticket_delta !== null ? `(${kr1_company_ticket_delta > 0 ? '+' : ''}${kr1_company_ticket_delta.toFixed(1)}%)` : ''}</li>
                  <li><strong>KR2 - Partecipazione:</strong> ${kr2_participation_rate_company.toFixed(1)}%</li>
                  <li><strong>KR2 - Qualità:</strong> ${kr2_quality_rate_company.toFixed(1)}%</li>
                  <li><strong>KR2 - Report:</strong> ${kr2_report_rate_company.toFixed(1)}%</li>
                  <li><strong>KR3 - Coerenza:</strong> Strong ${kr3_company_distribution.strong.toFixed(0)}% | Partial ${kr3_company_distribution.partial.toFixed(0)}% | Weak ${kr3_company_distribution.weak.toFixed(0)}%</li>
                  <li><strong>Sessioni:</strong> ${kr2_sessions_completed}/${kr2_sessions_total} completate</li>
                </ul>
                
                <p><a href="https://egoless2026.lovable.app/admin" style="display:inline-block;padding:12px 24px;background:#6366f1;color:white;text-decoration:none;border-radius:6px;">Visualizza Report Completo</a></p>
                
                <p>A presto,<br>Egoless 2026</p>
              `,
            },
          });
        } catch (emailError) {
          console.error('Error sending email to', admin.email, emailError);
        }
      }

      // Update report status to sent
      await supabase
        .from('egoless_okr_monthly_reports')
        .update({ 
          report_status: 'sent', 
          email_sent_at: new Date().toISOString() 
        })
        .eq('id', savedReport.id);
    }

    console.log('OKR report generation complete');

    return new Response(JSON.stringify({ 
      success: true, 
      report_id: savedReport.id,
      month: targetMonth,
      year: targetYear,
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (error: unknown) {
    console.error('Error generating OKR report:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return new Response(JSON.stringify({ error: errorMessage }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
};

serve(handler);
