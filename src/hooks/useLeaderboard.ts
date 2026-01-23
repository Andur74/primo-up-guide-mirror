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
  // Average of all monthly KPIs
  avg_ticket: number | null;
  avg_accept: number | null;
  // Delta percentages from baseline
  delta_ticket: number | null;
  delta_accept: number | null;
  // Number of months used for calculation
  months_count: number;
  // Score based on average KPIs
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

// Calculate score based on formula using AVERAGE of all monthly KPIs
const calculateScoreFromAverage = (
  baselineTicket: number | null,
  baselineAccept: number | null,
  avgTicket: number | null,
  avgAccept: number | null
): { score: number; deltaTicket: number | null; deltaAccept: number | null } => {
  if (!baselineTicket || !baselineAccept || baselineTicket === 0 || baselineAccept === 0) {
    return { score: 0, deltaTicket: null, deltaAccept: null };
  }

  const deltaTicket = avgTicket !== null
    ? ((avgTicket - baselineTicket) / baselineTicket) * 100 
    : null;
  
  const deltaAccept = avgAccept !== null
    ? ((avgAccept - baselineAccept) / baselineAccept) * 100 
    : null;

  const score = ((deltaTicket ?? 0) * 0.70) + ((deltaAccept ?? 0) * 0.30);

  return { score, deltaTicket, deltaAccept };
};

// Helper to calculate average of an array of numbers (ignoring nulls)
const calculateAverage = (values: (number | null)[]): number | null => {
  const validValues = values.filter((v): v is number => v !== null);
  if (validValues.length === 0) return null;
  return validValues.reduce((sum, v) => sum + v, 0) / validValues.length;
};

// Get clinic leaderboard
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
        .order('year')
        .order('month_number');

      if (kpisError) throw kpisError;

      // Process clinics with scores based on AVERAGE of monthly KPIs
      const clinicScores: ClinicScore[] = (clinicsWithGroups || []).map(clinic => {
        const clinicKpis = kpis?.filter(k => k.clinic_id === clinic.id) || [];
        const baseline = clinicKpis.find(k => k.is_baseline);
        const monthlyKpis = clinicKpis.filter(k => !k.is_baseline);

        const groupInfo = (clinic.egoless_group_clinics as any)?.[0];
        const group = groupInfo?.egoless_groups as { id: string; name: string } | undefined;

        // Calculate average of all monthly KPIs
        const ticketValues = monthlyKpis.map(k => k.ticket_medio_accettato);
        const acceptValues = monthlyKpis.map(k => k.accept_pv_percentage);
        
        const avgTicket = calculateAverage(ticketValues);
        const avgAccept = calculateAverage(acceptValues);

        // Calculate score based on average values vs baseline
        const { score, deltaTicket, deltaAccept } = calculateScoreFromAverage(
          baseline?.ticket_medio_accettato ?? null,
          baseline?.accept_pv_percentage ?? null,
          avgTicket,
          avgAccept
        );

        return {
          clinic_id: clinic.id,
          clinic_name: clinic.name,
          area: clinic.area,
          group_id: group?.id ?? null,
          group_name: group?.name ?? null,
          baseline_ticket: baseline?.ticket_medio_accettato ?? null,
          baseline_accept: baseline?.accept_pv_percentage ?? null,
          avg_ticket: avgTicket,
          avg_accept: avgAccept,
          delta_ticket: deltaTicket,
          delta_accept: deltaAccept,
          months_count: monthlyKpis.length,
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
