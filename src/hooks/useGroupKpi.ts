import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export interface GroupKpiData {
  group_id: string;
  group_name: string;
  // Baseline averages across group clinics
  baseline_ticket: number | null;
  baseline_accept: number | null;
  // Cumulative average across group clinics
  current_ticket: number | null;
  current_accept: number | null;
  // Deltas
  delta_ticket: number | null;
  delta_accept: number | null;
  // Score
  score: number | null;
  // Stats
  clinics_with_baseline: number;
  clinics_with_data: number;
  total_clinics: number;
}

export const useGroupKpi = (groupId: string | null | undefined) => {
  return useQuery({
    queryKey: ['group-kpi-aggregate', groupId],
    queryFn: async (): Promise<GroupKpiData | null> => {
      if (!groupId) return null;

      // Fetch group info
      const { data: group, error: groupError } = await supabase
        .from('egoless_groups')
        .select('id, name')
        .eq('id', groupId)
        .single();

      if (groupError) throw groupError;

      // Fetch group clinics
      const { data: groupClinics, error: clinicsError } = await supabase
        .from('egoless_group_clinics')
        .select('clinic_id')
        .eq('group_id', groupId);

      if (clinicsError) throw clinicsError;

      const clinicIds = (groupClinics || []).map(gc => gc.clinic_id);
      
      if (clinicIds.length === 0) {
        return {
          group_id: groupId,
          group_name: group.name,
          baseline_ticket: null,
          baseline_accept: null,
          current_ticket: null,
          current_accept: null,
          delta_ticket: null,
          delta_accept: null,
          score: null,
          clinics_with_baseline: 0,
          clinics_with_data: 0,
          total_clinics: 0,
        };
      }

      // Fetch KPIs for group clinics
      const { data: kpis, error: kpisError } = await supabase
        .from('egoless_clinic_kpi')
        .select('*')
        .in('clinic_id', clinicIds)
        .order('year', { ascending: true })
        .order('month_number', { ascending: true });

      if (kpisError) throw kpisError;

      // Group by clinic
      const kpisByClinic = new Map<string, typeof kpis>();
      (kpis || []).forEach(kpi => {
        const existing = kpisByClinic.get(kpi.clinic_id) || [];
        existing.push(kpi);
        kpisByClinic.set(kpi.clinic_id, existing);
      });

      // Calculate group-wide metrics
      let totalBaselineTicket = 0;
      let totalBaselineAccept = 0;
      let clinicsWithBaseline = 0;

      let totalCumulativeTicket = 0;
      let totalCumulativeAccept = 0;
      let clinicsWithData = 0;

      kpisByClinic.forEach((clinicKpis) => {
        const baseline = clinicKpis.find(k => k.is_baseline);
        const nonBaseline = clinicKpis.filter(k => !k.is_baseline);

        // Count baseline
        if (baseline && baseline.ticket_medio_accettato !== null && baseline.accept_pv_percentage !== null) {
          totalBaselineTicket += Number(baseline.ticket_medio_accettato);
          totalBaselineAccept += Number(baseline.accept_pv_percentage);
          clinicsWithBaseline++;
        }

        // Calculate cumulative average for this clinic
        if (nonBaseline.length > 0) {
          const validTickets = nonBaseline.filter(k => k.ticket_medio_accettato !== null);
          const validAccepts = nonBaseline.filter(k => k.accept_pv_percentage !== null);

          if (validTickets.length > 0 && validAccepts.length > 0) {
            const clinicAvgTicket = validTickets.reduce((sum, k) => sum + Number(k.ticket_medio_accettato || 0), 0) / validTickets.length;
            const clinicAvgAccept = validAccepts.reduce((sum, k) => sum + Number(k.accept_pv_percentage || 0), 0) / validAccepts.length;

            totalCumulativeTicket += clinicAvgTicket;
            totalCumulativeAccept += clinicAvgAccept;
            clinicsWithData++;
          }
        }
      });

      // Calculate group averages
      const baselineTicket = clinicsWithBaseline > 0 ? totalBaselineTicket / clinicsWithBaseline : null;
      const baselineAccept = clinicsWithBaseline > 0 ? totalBaselineAccept / clinicsWithBaseline : null;
      const currentTicket = clinicsWithData > 0 ? totalCumulativeTicket / clinicsWithData : null;
      const currentAccept = clinicsWithData > 0 ? totalCumulativeAccept / clinicsWithData : null;

      // Calculate deltas
      let deltaTicket: number | null = null;
      let deltaAccept: number | null = null;
      let score: number | null = null;

      if (baselineTicket && baselineTicket > 0 && currentTicket !== null) {
        deltaTicket = ((currentTicket - baselineTicket) / baselineTicket) * 100;
      }
      if (baselineAccept && baselineAccept > 0 && currentAccept !== null) {
        deltaAccept = ((currentAccept - baselineAccept) / baselineAccept) * 100;
      }

      if (deltaTicket !== null && deltaAccept !== null) {
        score = (deltaTicket * 0.70) + (deltaAccept * 0.30);
      }

      return {
        group_id: groupId,
        group_name: group.name,
        baseline_ticket: baselineTicket,
        baseline_accept: baselineAccept,
        current_ticket: currentTicket,
        current_accept: currentAccept,
        delta_ticket: deltaTicket,
        delta_accept: deltaAccept,
        score,
        clinics_with_baseline: clinicsWithBaseline,
        clinics_with_data: clinicsWithData,
        total_clinics: clinicIds.length,
      };
    },
    enabled: !!groupId,
  });
};
