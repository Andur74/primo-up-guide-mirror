import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useClinicLeaderboard } from "@/hooks/useLeaderboard";

export interface AMClinicData {
  clinic_id: string;
  clinic_name: string;
  cm_name: string | null;
  group_name: string | null;
  group_id: string | null;
  rank: number | null;
  score: number | null;
  deltaTicket: number | null;
  deltaAccept: number | null;
  monthsCount: number;
  periodRange: string | null;
}

// Hook that accepts optional clinic IDs for admin view mode
export const useAMClinics = (overrideClinicIds?: string[]) => {
  const { user, clinics: userClinics, isLoading: authLoading } = useAuth();
  const { data: leaderboard, isLoading: leaderboardLoading } = useClinicLeaderboard();

  const authClinicIds = (userClinics || []).map(c => c.id).filter(Boolean);
  const clinicIdsKey = (overrideClinicIds || authClinicIds).join(",");

  return useQuery({
    queryKey: ['am-clinics', overrideClinicIds ? 'admin-view' : user?.id, clinicIdsKey],
    queryFn: async () => {
      // Determine clinic IDs
      let clinicIds: string[] = [];
      if (overrideClinicIds) {
        clinicIds = overrideClinicIds;
      } else if (authClinicIds.length > 0) {
        clinicIds = authClinicIds;
      } else if (user?.id) {
        // Fallback: fetch directly from associations (more reliable if AuthContext hasn't loaded clinics yet)
        const { data: assocIds, error: assocError } = await supabase
          .from('user_clinic_associations')
          .select('clinic_id')
          .eq('user_id', user.id);

        if (assocError) {
          console.error('[useAMClinics] RLS blocked user_clinic_associations:', assocError, { userId: user.id });
          throw assocError;
        }
        clinicIds = (assocIds || []).map(r => r.clinic_id).filter(Boolean);
      }

      if (!clinicIds.length) return [];

      // Get clinic details (do NOT join profiles via FK hint: the relationship may not exist in schema cache)
      const { data: clinicsData, error: clinicsError } = await supabase
        .from('clinics')
        .select('id, name, cm_id')
        .in('id', clinicIds);

      if (clinicsError) throw clinicsError;

      // Fetch CM profiles in a separate query (avoids relying on FK relationships)
      const cmIds = Array.from(
        new Set((clinicsData || []).map(c => c.cm_id).filter((id): id is string => !!id))
      );

      const { data: cmProfiles, error: cmError } = cmIds.length
        ? await supabase
            .from('profiles')
            .select('id, first_name, last_name')
            .in('id', cmIds)
        : { data: [], error: null };

      if (cmError) throw cmError;

      const cmById = new Map(
        (cmProfiles || []).map(p => [p.id, { first_name: p.first_name, last_name: p.last_name }])
      );

      // Get group assignments
      const { data: groupAssignments, error: groupError } = await supabase
        .from('egoless_group_clinics')
        .select(`
          clinic_id,
          group:egoless_groups (
            id,
            name
          )
        `)
        .in('clinic_id', clinicIds);

      if (groupError) throw groupError;

      // Build clinic data with leaderboard info
      const clinicData: AMClinicData[] = clinicsData?.map(clinic => {
        const groupAssignment = groupAssignments?.find(g => g.clinic_id === clinic.id);
        const leaderboardEntry = leaderboard?.find(l => l.clinic_id === clinic.id);

        const cmProfile = clinic.cm_id ? cmById.get(clinic.cm_id) : null;
        const cmName = cmProfile
          ? `${cmProfile.first_name || ''} ${cmProfile.last_name || ''}`.trim() || null
          : null;

        const group = groupAssignment?.group as { id: string; name: string } | null;

        return {
          clinic_id: clinic.id,
          clinic_name: clinic.name,
          cm_name: cmName,
          group_name: group?.name || null,
          group_id: group?.id || null,
          rank: leaderboardEntry?.rank ?? null,
          score: leaderboardEntry?.score ?? null,
          deltaTicket: leaderboardEntry?.delta_ticket ?? null,
          deltaAccept: leaderboardEntry?.delta_accept ?? null,
          monthsCount: leaderboardEntry?.months_count ?? 0,
          periodRange: leaderboardEntry?.period_range ?? null,
        };
      }) || [];

      // Sort by rank (nulls last)
      return clinicData.sort((a, b) => {
        if (a.rank === null && b.rank === null) return 0;
        if (a.rank === null) return 1;
        if (b.rank === null) return -1;
        return a.rank - b.rank;
      });
    },
    // If overrideClinicIds is provided, we can run immediately.
    // Otherwise we run as soon as we have a user; clinic IDs can be fetched via fallback.
    enabled: (overrideClinicIds ? overrideClinicIds.length > 0 : !!user?.id) && !leaderboardLoading && (!authLoading || !!overrideClinicIds)
  });
};

// Summary stats for AM dashboard - accepts optional clinic IDs for admin view
export const useAMStats = (overrideClinicIds?: string[]) => {
  const { data: clinics, isLoading } = useAMClinics(overrideClinicIds);

  const stats = {
    totalClinics: clinics?.length || 0,
    averageScore: 0,
    bestPerformer: null as AMClinicData | null,
    worstPerformer: null as AMClinicData | null,
    clinicsWithData: 0,
  };

  if (clinics?.length) {
    const clinicsWithScore = clinics.filter(c => c.score !== null);
    stats.clinicsWithData = clinicsWithScore.length;

    if (clinicsWithScore.length > 0) {
      const totalScore = clinicsWithScore.reduce((sum, c) => sum + (c.score || 0), 0);
      stats.averageScore = totalScore / clinicsWithScore.length;

      // Best and worst by score
      const sortedByScore = [...clinicsWithScore].sort((a, b) => (b.score || 0) - (a.score || 0));
      stats.bestPerformer = sortedByScore[0];
      stats.worstPerformer = sortedByScore[sortedByScore.length - 1];
    }
  }

  return { stats, isLoading };
};
