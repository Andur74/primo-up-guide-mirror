import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export interface ClinicScore {
  clinic_id: string;
  clinic_name: string;
  area: string | null;
  group_id: string | null;
  group_name: string | null;
  baseline_ticket: number | null;
  baseline_accept: number | null;
  // Current KPI (cumulative average of all months)
  current_ticket: number | null;
  current_accept: number | null;
  // Delta percentages from baseline
  delta_ticket: number | null;
  delta_accept: number | null;
  // Number of months in cumulative average
  months_count: number;
  // Period range (e.g., "Nov 2025 - Gen 2026")
  period_range: string | null;
  // Score based on cumulative average vs baseline
  score: number;
  rank?: number;
}

export interface GroupScore {
  group_id: string;
  group_name: string;
  tutor_name: string | null;
  clinics_count: number;
  // Average score across all clinics in the group
  score: number;
  rank?: number;
}

// Month names for display
const MONTH_NAMES = [
  "Gen", "Feb", "Mar", "Apr", "Mag", "Giu",
  "Lug", "Ago", "Set", "Ott", "Nov", "Dic"
];

interface KpiRecord {
  id: string;
  clinic_id: string;
  month_number: number;
  year: number;
  ticket_medio_accettato: number | null;
  accept_pv_percentage: number | null;
  is_baseline: boolean;
}

// Calculate cumulative average of all non-baseline months
const calculateCumulativeAverage = (
  kpis: KpiRecord[],
  field: 'ticket_medio_accettato' | 'accept_pv_percentage'
): { average: number | null; count: number } => {
  // Filter non-baseline with valid values and sort by date ascending
  const sorted = kpis
    .filter(k => !k.is_baseline && k[field] !== null)
    .sort((a, b) => (a.year * 100 + a.month_number) - (b.year * 100 + b.month_number));
  
  if (sorted.length === 0) return { average: null, count: 0 };
  
  // Sum all values and divide by the number of months
  const sum = sorted.reduce((acc, kpi) => acc + (kpi[field] || 0), 0);
  return { average: sum / sorted.length, count: sorted.length };
};

// Get period range string (e.g., "Nov 2025 - Gen 2026")
const getPeriodRange = (kpis: KpiRecord[]): string | null => {
  const nonBaseline = kpis
    .filter(k => !k.is_baseline)
    .sort((a, b) => (a.year * 100 + a.month_number) - (b.year * 100 + b.month_number));
  
  if (nonBaseline.length === 0) return null;
  
  const first = nonBaseline[0];
  const last = nonBaseline[nonBaseline.length - 1];
  
  const firstPeriod = `${MONTH_NAMES[first.month_number - 1]} ${first.year}`;
  const lastPeriod = `${MONTH_NAMES[last.month_number - 1]} ${last.year}`;
  
  if (nonBaseline.length === 1) return firstPeriod;
  return `${firstPeriod} - ${lastPeriod}`;
};

// Calculate score based on cumulative average vs baseline
const calculateScoreFromCumulativeAverage = (
  baselineTicket: number | null,
  baselineAccept: number | null,
  currentTicket: number | null,
  currentAccept: number | null
): { score: number; deltaTicket: number | null; deltaAccept: number | null } => {
  if (!baselineTicket || !baselineAccept || baselineTicket === 0 || baselineAccept === 0) {
    return { score: 0, deltaTicket: null, deltaAccept: null };
  }

  const deltaTicket = currentTicket !== null
    ? ((currentTicket - baselineTicket) / baselineTicket) * 100 
    : null;
  
  const deltaAccept = currentAccept !== null
    ? ((currentAccept - baselineAccept) / baselineAccept) * 100 
    : null;

  const score = ((deltaTicket ?? 0) * 0.70) + ((deltaAccept ?? 0) * 0.30);

  return { score, deltaTicket, deltaAccept };
};

// Get clinic leaderboard - uses CUMULATIVE AVERAGE of all months vs baseline
export const useClinicLeaderboard = () => {
  return useQuery({
    queryKey: ['clinic-leaderboard'],
    queryFn: async () => {
      // Get all clinics with their groups
      const { data: clinicsWithGroups, error: clinicsError } = await supabase
        .from('clinics')
        .select(`
          id,
          name,
          area,
          egoless_group_clinics (
            group_id,
            egoless_groups (
              id,
              name
            )
          )
        `);

      if (clinicsError) throw clinicsError;

      // Get all KPIs
      const { data: kpis, error: kpisError } = await supabase
        .from('egoless_clinic_kpi')
        .select('*')
        .order('year', { ascending: true })
        .order('month_number', { ascending: true });

      if (kpisError) throw kpisError;

      // Process clinics with scores based on CUMULATIVE AVERAGE vs baseline
      const clinicScores: ClinicScore[] = (clinicsWithGroups || []).map(clinic => {
        const clinicKpis = (kpis?.filter(k => k.clinic_id === clinic.id) || []) as KpiRecord[];
        const baseline = clinicKpis.find(k => k.is_baseline);

        const groupInfo = (clinic.egoless_group_clinics as any)?.[0];
        const group = groupInfo?.egoless_groups as { id: string; name: string } | undefined;

        // Calculate cumulative average for both metrics
        const ticketResult = calculateCumulativeAverage(clinicKpis, 'ticket_medio_accettato');
        const acceptResult = calculateCumulativeAverage(clinicKpis, 'accept_pv_percentage');

        // Calculate score based on cumulative average vs baseline
        const { score, deltaTicket, deltaAccept } = calculateScoreFromCumulativeAverage(
          baseline?.ticket_medio_accettato ?? null,
          baseline?.accept_pv_percentage ?? null,
          ticketResult.average,
          acceptResult.average
        );

        // Get period range for display
        const periodRange = getPeriodRange(clinicKpis);

        return {
          clinic_id: clinic.id,
          clinic_name: clinic.name,
          area: clinic.area,
          group_id: group?.id ?? null,
          group_name: group?.name ?? null,
          baseline_ticket: baseline?.ticket_medio_accettato ?? null,
          baseline_accept: baseline?.accept_pv_percentage ?? null,
          current_ticket: ticketResult.average,
          current_accept: acceptResult.average,
          delta_ticket: deltaTicket,
          delta_accept: deltaAccept,
          months_count: ticketResult.count,
          period_range: periodRange,
          score
        };
      });

      // Sort by score and add ranks
      clinicScores.sort((a, b) => b.score - a.score);
      clinicScores.forEach((clinic, index) => {
        clinic.rank = index + 1;
      });

      return clinicScores;
    }
  });
};

// Get group leaderboard - calculates average score across all clinics in group
export const useGroupLeaderboard = () => {
  // Reuse clinic leaderboard data for consistency
  const { data: clinicLeaderboard } = useClinicLeaderboard();
  
  return useQuery({
    queryKey: ['group-leaderboard', clinicLeaderboard],
    queryFn: async () => {
      // Get all groups with tutor info
      const { data: groups, error: groupsError } = await supabase
        .from('egoless_groups')
        .select(`
          id,
          name,
          tutor:profiles!egoless_groups_tutor_id_fkey (
            first_name,
            last_name
          ),
          egoless_group_clinics (
            clinic_id
          )
        `);

      if (groupsError) throw groupsError;

      // Process groups - average the clinic scores
      const groupScores: GroupScore[] = (groups || []).map(group => {
        const clinicIds = ((group.egoless_group_clinics as any[]) || []).map((gc: any) => gc.clinic_id);
        
        // Get scores for clinics in this group from clinic leaderboard
        const groupClinicScores = (clinicLeaderboard || [])
          .filter(c => clinicIds.includes(c.clinic_id))
          .map(c => c.score);

        // Average the clinic scores
        const groupScore = groupClinicScores.length > 0
          ? groupClinicScores.reduce((sum, s) => sum + s, 0) / groupClinicScores.length
          : 0;

        const tutor = group.tutor as { first_name: string | null; last_name: string | null } | null;
        const tutorName = tutor 
          ? `${tutor.first_name || ''} ${tutor.last_name || ''}`.trim() 
          : null;

        return {
          group_id: group.id,
          group_name: group.name,
          tutor_name: tutorName || null,
          clinics_count: clinicIds.length,
          score: groupScore
        };
      });

      // Sort by score and add ranks
      groupScores.sort((a, b) => b.score - a.score);
      groupScores.forEach((group, index) => {
        group.rank = index + 1;
      });

      return groupScores;
    },
    enabled: !!clinicLeaderboard
  });
};
