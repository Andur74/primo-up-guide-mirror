import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export interface CompanyKpiData {
  // Baseline averages across all clinics
  baseline_ticket: number | null;
  baseline_accept: number | null;
  // Cumulative average across all clinics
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
  total_months: number;
}

const MONTH_NAMES = [
  "Gen", "Feb", "Mar", "Apr", "Mag", "Giu",
  "Lug", "Ago", "Set", "Ott", "Nov", "Dic"
];

export const useCompanyKpi = () => {
  return useQuery({
    queryKey: ['company-kpi-aggregate'],
    queryFn: async (): Promise<CompanyKpiData> => {
      // Fetch all KPIs
      const { data: kpis, error } = await supabase
        .from('egoless_clinic_kpi')
        .select('*')
        .order('year', { ascending: true })
        .order('month_number', { ascending: true });

      if (error) throw error;

      // Group by clinic
      const kpisByClinic = new Map<string, typeof kpis>();
      (kpis || []).forEach(kpi => {
        const existing = kpisByClinic.get(kpi.clinic_id) || [];
        existing.push(kpi);
        kpisByClinic.set(kpi.clinic_id, existing);
      });

      // Calculate company-wide metrics
      let totalBaselineTicket = 0;
      let totalBaselineAccept = 0;
      let clinicsWithBaseline = 0;

      let totalCumulativeTicket = 0;
      let totalCumulativeAccept = 0;
      let clinicsWithData = 0;

      let allMonthsCount = 0;

      kpisByClinic.forEach((clinicKpis, clinicId) => {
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
            allMonthsCount = Math.max(allMonthsCount, validTickets.length);
          }
        }
      });

      // Calculate company averages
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
        baseline_ticket: baselineTicket,
        baseline_accept: baselineAccept,
        current_ticket: currentTicket,
        current_accept: currentAccept,
        delta_ticket: deltaTicket,
        delta_accept: deltaAccept,
        score,
        clinics_with_baseline: clinicsWithBaseline,
        clinics_with_data: clinicsWithData,
        total_months: allMonthsCount,
      };
    }
  });
};
