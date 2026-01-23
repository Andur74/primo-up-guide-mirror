import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

// Check if current user is a tutor
export const useIsTutor = () => {
  const { role } = useAuth();
  return role === 'tutor';
};

// Get the group assigned to the current tutor
export const useTutorGroup = () => {
  const { user } = useAuth();
  
  return useQuery({
    queryKey: ['tutor-group', user?.id],
    queryFn: async () => {
      if (!user?.id) return null;
      
      const { data, error } = await supabase
        .from('egoless_groups')
        .select(`
          id,
          name,
          tutor_id,
          pinned_message_id,
          created_at,
          updated_at
        `)
        .eq('tutor_id', user.id)
        .single();
      
      if (error && error.code !== 'PGRST116') throw error;
      return data;
    },
    enabled: !!user?.id,
  });
};

// Get clinics belonging to the tutor's group
export const useTutorGroupClinics = (groupId: string | undefined) => {
  return useQuery({
    queryKey: ['tutor-group-clinics', groupId],
    queryFn: async () => {
      if (!groupId) return [];
      
      const { data, error } = await supabase
        .from('egoless_group_clinics')
        .select(`
          id,
          clinic_id,
          clinics (
            id,
            name,
            area,
            migration_date
          )
        `)
        .eq('group_id', groupId);
      
      if (error) throw error;
      return data || [];
    },
    enabled: !!groupId,
  });
};

// Get users belonging to the tutor's group clinics
export const useTutorGroupUsers = (groupId: string | undefined) => {
  return useQuery({
    queryKey: ['tutor-group-users', groupId],
    queryFn: async () => {
      if (!groupId) return [];
      
      // First get clinic IDs for this group
      const { data: groupClinics, error: clinicsError } = await supabase
        .from('egoless_group_clinics')
        .select('clinic_id')
        .eq('group_id', groupId);
      
      if (clinicsError) throw clinicsError;
      if (!groupClinics?.length) return [];
      
      const clinicIds = groupClinics.map(gc => gc.clinic_id);
      
      // Get all users associated with these clinics
      const { data: associations, error: assocError } = await supabase
        .from('user_clinic_associations')
        .select(`
          user_id,
          clinic_id,
          is_primary
        `)
        .in('clinic_id', clinicIds);
      
      if (assocError) throw assocError;
      if (!associations?.length) return [];
      
      const userIds = [...new Set(associations.map(a => a.user_id))];
      
      // Get profile info for these users
      const { data: profiles, error: profilesError } = await supabase
        .from('profiles')
        .select('id, first_name, last_name, email')
        .in('id', userIds);
      
      if (profilesError) throw profilesError;
      
      return profiles || [];
    },
    enabled: !!groupId,
  });
};

// Get roleplay sessions for the tutor's group
export const useTutorRoleplaySessions = (groupId: string | undefined) => {
  return useQuery({
    queryKey: ['tutor-roleplay-sessions', groupId],
    queryFn: async () => {
      if (!groupId) return [];
      
      const { data, error } = await supabase
        .from('egoless_roleplay_sessions')
        .select('*')
        .eq('group_id', groupId)
        .order('scheduled_date', { ascending: true });
      
      if (error) throw error;
      return data || [];
    },
    enabled: !!groupId,
  });
};

// Get tutor reports for the tutor's sessions
export const useTutorReports = (tutorId: string | undefined) => {
  return useQuery({
    queryKey: ['tutor-reports', tutorId],
    queryFn: async () => {
      if (!tutorId) return [];
      
      const { data, error } = await supabase
        .from('egoless_tutor_reports')
        .select(`
          *,
          session:egoless_roleplay_sessions (
            id,
            scheduled_date,
            month_number,
            year,
            status
          )
        `)
        .eq('tutor_id', tutorId)
        .order('submitted_at', { ascending: false });
      
      if (error) throw error;
      return data || [];
    },
    enabled: !!tutorId,
  });
};
