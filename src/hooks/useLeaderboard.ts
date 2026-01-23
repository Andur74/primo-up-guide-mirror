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
  // Current KPI (latest period - media mobile 5 mesi)
  current_ticket: number | null;
  current_accept: number | null;
  // Delta percentages from baseline
  delta_ticket: number | null;
  delta_accept: number | null;
  // Latest period label (e.g., "Nov 2025")
  latest_period: string | null;
  // Score based on latest vs baseline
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

// Calculate score based on formula: latest period vs baseline (media mobile a 5 mesi)
const calculateScoreFromLatest = (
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

// Get clinic leaderboard - uses LATEST period vs baseline (media mobile a 5 mesi)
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
        .order('year', { ascending: false })
        .order('month_number', { ascending: false });

      if (kpisError) throw kpisError;

      // Process clinics with scores based on LATEST period vs baseline
      const clinicScores: ClinicScore[] = (clinicsWithGroups || []).map(clinic => {
        const clinicKpis = kpis?.filter(k => k.clinic_id === clinic.id) || [];
        const baseline = clinicKpis.find(k => k.is_baseline);
        const nonBaseline = clinicKpis.filter(k => !k.is_baseline);

        const groupInfo = (clinic.egoless_group_clinics as any)?.[0];
        const group = groupInfo?.egoless_groups as { id: string; name: string } | undefined;

        // Get the LATEST period (most recent month/year) - already sorted desc
        const latestKpi = nonBaseline[0] || null;

        // Get current values from latest period
        const currentTicket = latestKpi?.ticket_medio_accettato ?? null;
        const currentAccept = latestKpi?.accept_pv_percentage ?? null;

        // Calculate score based on latest vs baseline
        const { score, deltaTicket, deltaAccept } = calculateScoreFromLatest(
          baseline?.ticket_medio_accettato ?? null,
          baseline?.accept_pv_percentage ?? null,
          currentTicket,
          currentAccept
        );

        // Format latest period for display
        let latestPeriod: string | null = null;
        if (latestKpi) {
          latestPeriod = `${MONTH_NAMES[latestKpi.month_number - 1]} ${latestKpi.year}`;
        }

        return {
          clinic_id: clinic.id,
          clinic_name: clinic.name,
          area: clinic.area,
          group_id: group?.id ?? null,
          group_name: group?.name ?? null,
          baseline_ticket: baseline?.ticket_medio_accettato ?? null,
          baseline_accept: baseline?.accept_pv_percentage ?? null,
          current_ticket: currentTicket,
          current_accept: currentAccept,
          delta_ticket: deltaTicket,
          delta_accept: deltaAccept,
          latest_period: latestPeriod,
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
