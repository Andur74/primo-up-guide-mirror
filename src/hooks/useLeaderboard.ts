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
  monthly_scores: {
    month: number;
    year: number;
    ticket_medio: number | null;
    accept_pv: number | null;
    score: number;
  }[];
  cumulative_score: number;
  rank?: number;
}

export interface GroupScore {
  group_id: string;
  group_name: string;
  tutor_name: string | null;
  clinics_count: number;
  monthly_scores: {
    month: number;
    year: number;
    average_score: number;
  }[];
  cumulative_score: number;
  rank?: number;
}

// Calculate score based on formula
const calculateScore = (
  baselineTicket: number | null,
  currentTicket: number | null,
  baselineAccept: number | null,
  currentAccept: number | null
): number => {
  if (!baselineTicket || !baselineAccept || baselineTicket === 0 || baselineAccept === 0) {
    return 0;
  }

  const ticketDelta = currentTicket 
    ? ((currentTicket - baselineTicket) / baselineTicket) * 100 
    : 0;
  
  const acceptDelta = currentAccept 
    ? ((currentAccept - baselineAccept) / baselineAccept) * 100 
    : 0;

  return (ticketDelta * 0.70) + (acceptDelta * 0.30);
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

      // Process clinics with scores
      const clinicScores: ClinicScore[] = (clinicsWithGroups || []).map(clinic => {
        const clinicKpis = kpis?.filter(k => k.clinic_id === clinic.id) || [];
        const baseline = clinicKpis.find(k => k.is_baseline);
        const monthlyKpis = clinicKpis.filter(k => !k.is_baseline);

        const groupInfo = (clinic.egoless_group_clinics as any)?.[0];
        const group = groupInfo?.egoless_groups as { id: string; name: string } | undefined;

        const monthlyScores = monthlyKpis.map(kpi => ({
          month: kpi.month_number,
          year: kpi.year,
          ticket_medio: kpi.ticket_medio_accettato,
          accept_pv: kpi.accept_pv_percentage,
          score: calculateScore(
            baseline?.ticket_medio_accettato ?? null,
            kpi.ticket_medio_accettato,
            baseline?.accept_pv_percentage ?? null,
            kpi.accept_pv_percentage
          )
        }));

        const cumulativeScore = monthlyScores.reduce((sum, m) => sum + m.score, 0);

        return {
          clinic_id: clinic.id,
          clinic_name: clinic.name,
          area: clinic.area,
          group_id: group?.id ?? null,
          group_name: group?.name ?? null,
          baseline_ticket: baseline?.ticket_medio_accettato ?? null,
          baseline_accept: baseline?.accept_pv_percentage ?? null,
          monthly_scores: monthlyScores,
          cumulative_score: cumulativeScore
        };
      });

      // Sort by cumulative score and add ranks
      clinicScores.sort((a, b) => b.cumulative_score - a.cumulative_score);
      clinicScores.forEach((clinic, index) => {
        clinic.rank = index + 1;
      });

      return clinicScores;
    }
  });
};

// Get group leaderboard
export const useGroupLeaderboard = () => {
  return useQuery({
    queryKey: ['group-leaderboard'],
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

      // Get all KPIs
      const { data: kpis, error: kpisError } = await supabase
        .from('egoless_clinic_kpi')
        .select('*')
        .order('year')
        .order('month_number');

      if (kpisError) throw kpisError;

      // Process groups with scores
      const groupScores: GroupScore[] = (groups || []).map(group => {
        const clinicIds = ((group.egoless_group_clinics as any[]) || []).map((gc: any) => gc.clinic_id);
        
        // Get all KPIs for clinics in this group
        const groupKpis = kpis?.filter(k => clinicIds.includes(k.clinic_id)) || [];
        
        // Calculate monthly averages
        const monthlyData: Record<string, { scores: number[]; month: number; year: number }> = {};
        
        clinicIds.forEach(clinicId => {
          const clinicKpis = groupKpis.filter(k => k.clinic_id === clinicId);
          const baseline = clinicKpis.find(k => k.is_baseline);
          const monthlyKpis = clinicKpis.filter(k => !k.is_baseline);

          monthlyKpis.forEach(kpi => {
            const key = `${kpi.year}-${kpi.month_number}`;
            if (!monthlyData[key]) {
              monthlyData[key] = { scores: [], month: kpi.month_number, year: kpi.year };
            }
            
            const score = calculateScore(
              baseline?.ticket_medio_accettato ?? null,
              kpi.ticket_medio_accettato,
              baseline?.accept_pv_percentage ?? null,
              kpi.accept_pv_percentage
            );
            
            monthlyData[key].scores.push(score);
          });
        });

        const monthlyScores = Object.values(monthlyData).map(data => ({
          month: data.month,
          year: data.year,
          average_score: data.scores.length > 0 
            ? data.scores.reduce((a, b) => a + b, 0) / data.scores.length 
            : 0
        }));

        const cumulativeScore = monthlyScores.reduce((sum, m) => sum + m.average_score, 0);

        const tutor = group.tutor as { first_name: string | null; last_name: string | null } | null;
        const tutorName = tutor 
          ? `${tutor.first_name || ''} ${tutor.last_name || ''}`.trim() 
          : null;

        return {
          group_id: group.id,
          group_name: group.name,
          tutor_name: tutorName || null,
          clinics_count: clinicIds.length,
          monthly_scores: monthlyScores,
          cumulative_score: cumulativeScore
        };
      });

      // Sort by cumulative score and add ranks
      groupScores.sort((a, b) => b.cumulative_score - a.cumulative_score);
      groupScores.forEach((group, index) => {
        group.rank = index + 1;
      });

      return groupScores;
    }
  });
};
