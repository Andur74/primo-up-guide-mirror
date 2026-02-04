import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { format } from "date-fns";

export interface AMCalendarBlock {
  id: string;
  am_user_id: string;
  blocked_date: string;
  start_time: string | null;
  end_time: string | null;
  reason: string | null;
  created_at: string;
}

export interface AMRoleplaySession {
  id: string;
  group_id: string;
  group_name: string;
  tutor_id: string | null;
  tutor_name: string | null;
  month_number: number;
  year: number;
  scheduled_date: string | null;
  session_time: string | null;
  location_type: string | null;
  physical_address: string | null;
  teams_link: string | null;
  status: string;
}

// Fetch role play sessions for groups containing AM's clinics
export const useAMRoleplaySessions = (clinicIds?: string[]) => {
  return useQuery({
    queryKey: ['am-roleplay-sessions', clinicIds],
    queryFn: async () => {
      if (!clinicIds?.length) return [];

      // Get group_ids for these clinics
      const { data: groupClinics, error: gcError } = await supabase
        .from('egoless_group_clinics')
        .select('group_id')
        .in('clinic_id', clinicIds);

      if (gcError) throw gcError;
      if (!groupClinics?.length) return [];

      const groupIds = [...new Set(groupClinics.map(gc => gc.group_id))];

      // Get sessions for those groups
      const { data: sessions, error: sError } = await supabase
        .from('egoless_roleplay_sessions')
        .select(`
          id,
          group_id,
          tutor_id,
          month_number,
          year,
          scheduled_date,
          session_time,
          location_type,
          physical_address,
          teams_link,
          status
        `)
        .in('group_id', groupIds)
        .order('scheduled_date', { ascending: true });

      if (sError) throw sError;

      // Get group names
      const { data: groups } = await supabase
        .from('egoless_groups')
        .select('id, name')
        .in('id', groupIds);

      // Get tutor names
      const tutorIds = [...new Set(sessions?.filter(s => s.tutor_id).map(s => s.tutor_id) || [])];
      const { data: tutors } = tutorIds.length > 0 
        ? await supabase.from('profiles').select('id, first_name, last_name').in('id', tutorIds)
        : { data: [] };

      return sessions?.map(s => ({
        ...s,
        group_name: groups?.find(g => g.id === s.group_id)?.name || 'Gruppo',
        tutor_name: tutors?.find(t => t.id === s.tutor_id) 
          ? `${tutors.find(t => t.id === s.tutor_id)?.first_name} ${tutors.find(t => t.id === s.tutor_id)?.last_name}`
          : null
      })) as AMRoleplaySession[];
    },
    enabled: !!clinicIds?.length,
  });
};

// Fetch AM's own calendar blocks
export const useAMCalendarBlocks = () => {
  const { profile } = useAuth();

  return useQuery({
    queryKey: ['am-calendar-blocks', profile?.id],
    queryFn: async () => {
      if (!profile?.id) return [];

      const { data, error } = await supabase
        .from('am_calendar_blocks')
        .select('*')
        .eq('am_user_id', profile.id)
        .order('blocked_date', { ascending: true });

      if (error) throw error;
      return data as AMCalendarBlock[];
    },
    enabled: !!profile?.id,
  });
};

// Mutation to add a block
export const useAddAMBlock = () => {
  const { profile } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (block: {
      blocked_date: Date;
      start_time?: string | null;
      end_time?: string | null;
      reason?: string | null;
    }) => {
      if (!profile?.id) throw new Error('User not authenticated');

      const { data, error } = await supabase
        .from('am_calendar_blocks')
        .insert({
          am_user_id: profile.id,
          blocked_date: format(block.blocked_date, 'yyyy-MM-dd'),
          start_time: block.start_time || null,
          end_time: block.end_time || null,
          reason: block.reason || null,
        })
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['am-calendar-blocks'] });
    },
  });
};

// Mutation to remove a block
export const useRemoveAMBlock = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (blockId: string) => {
      const { error } = await supabase
        .from('am_calendar_blocks')
        .delete()
        .eq('id', blockId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['am-calendar-blocks'] });
    },
  });
};

// Hook to check if a date is blocked for a specific group
// Used by Tutor/Admin when creating sessions
export const useCheckDateBlocked = () => {
  return useMutation({
    mutationFn: async ({ date, groupId }: { date: Date; groupId: string }) => {
      // 1. Get clinic_ids for the group
      const { data: groupClinics, error: gcError } = await supabase
        .from('egoless_group_clinics')
        .select('clinic_id')
        .eq('group_id', groupId);

      if (gcError) throw gcError;
      if (!groupClinics?.length) return { blocked: false, blocks: [] };

      const clinicIds = groupClinics.map(gc => gc.clinic_id);

      // 2. Get AM user_ids associated with those clinics
      const { data: amAssociations, error: amError } = await supabase
        .from('user_clinic_associations')
        .select('user_id')
        .in('clinic_id', clinicIds);

      if (amError) throw amError;
      if (!amAssociations?.length) return { blocked: false, blocks: [] };

      const potentialAmIds = [...new Set(amAssociations.map(a => a.user_id))];

      // 3. Filter to only AM roles
      const { data: amRoles, error: roleError } = await supabase
        .from('user_roles')
        .select('user_id')
        .eq('role', 'am')
        .in('user_id', potentialAmIds);

      if (roleError) throw roleError;
      if (!amRoles?.length) return { blocked: false, blocks: [] };

      const amUserIds = amRoles.map(r => r.user_id);

      // 4. Check for blocks on this date from those AMs
      const { data: blocks, error: blockError } = await supabase
        .from('am_calendar_blocks')
        .select('*')
        .in('am_user_id', amUserIds)
        .eq('blocked_date', format(date, 'yyyy-MM-dd'));

      if (blockError) throw blockError;

      // Get AM names for display
      if (blocks && blocks.length > 0) {
        const { data: profiles } = await supabase
          .from('profiles')
          .select('id, first_name, last_name')
          .in('id', amUserIds);

        const blocksWithNames = blocks.map(b => ({
          ...b,
          am_name: profiles?.find(p => p.id === b.am_user_id)
            ? `${profiles.find(p => p.id === b.am_user_id)?.first_name} ${profiles.find(p => p.id === b.am_user_id)?.last_name}`
            : 'Area Manager'
        }));

        return { blocked: true, blocks: blocksWithNames };
      }

      return { blocked: false, blocks: [] };
    },
  });
};

// Fetch all AM blocks for Admin view (visible on calendar)
export const useAllAMBlocks = () => {
  return useQuery({
    queryKey: ['all-am-blocks'],
    queryFn: async () => {
      const { data: blocks, error } = await supabase
        .from('am_calendar_blocks')
        .select('*')
        .order('blocked_date', { ascending: true });

      if (error) throw error;

      // Get AM profiles
      const amIds = [...new Set(blocks?.map(b => b.am_user_id) || [])];
      const { data: profiles } = amIds.length > 0
        ? await supabase.from('profiles').select('id, first_name, last_name').in('id', amIds)
        : { data: [] };

      return blocks?.map(b => ({
        ...b,
        am_name: profiles?.find(p => p.id === b.am_user_id)
          ? `${profiles.find(p => p.id === b.am_user_id)?.first_name} ${profiles.find(p => p.id === b.am_user_id)?.last_name}`
          : 'Area Manager'
      })) || [];
    },
  });
};
