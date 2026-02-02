import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

export interface EgolessProgram {
  id: string;
  name: string;
  start_date: string;
  end_date: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface EgolessGroup {
  id: string;
  name: string;
  tutor_id: string | null;
  pinned_message_id: string | null;
  created_at: string;
  updated_at: string;
  tutor?: {
    id: string;
    first_name: string | null;
    last_name: string | null;
    email: string | null;
  };
  clinics_count?: number;
}

export interface EgolessGroupClinic {
  id: string;
  group_id: string;
  clinic_id: string;
  created_at: string;
  clinic?: {
    id: string;
    name: string;
    area: string | null;
  };
}

export interface EgolessMonthlyTheme {
  id: string;
  month_number: number;
  year: number;
  title: string;
  description: string | null;
  materials_url: string | null;
  pdf_path: string | null;
  course_id: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface EgolessClinicKpi {
  id: string;
  clinic_id: string;
  month_number: number;
  year: number;
  ticket_medio_accettato: number | null;
  accept_pv_percentage: number | null;
  is_baseline: boolean;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface EgolessGroupMessage {
  id: string;
  group_id: string;
  sender_id: string;
  content: string;
  is_pinned: boolean;
  created_at: string;
  sender?: {
    id: string;
    first_name: string | null;
    last_name: string | null;
    email: string | null;
  };
}

export interface EgolessRoleplaySession {
  id: string;
  group_id: string;
  tutor_id: string | null;
  month_number: number;
  year: number;
  scheduled_date: string | null;
  session_time: string | null;
  teams_link: string | null;
  location_type: 'physical' | 'teams' | null;
  physical_address: string | null;
  link_requested_at: string | null;
  link_request_sent: boolean | null;
  initial_notification_sent: boolean | null;
  reminder_7d_sent: boolean | null;
  reminder_1d_sent: boolean | null;
  status: 'scheduled' | 'completed' | 'cancelled';
  created_at: string;
  updated_at: string;
}

export interface EgolessTutorReport {
  id: string;
  session_id: string;
  tutor_id: string;
  attendance_notes: string | null;
  issues_found: string | null;
  common_errors: string | null;
  general_notes: string | null;
  submitted_at: string;
}

// Get active program
export const useEgolessProgram = () => {
  return useQuery({
    queryKey: ['egoless-program'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('egoless_program')
        .select('*')
        .eq('is_active', true)
        .single();

      if (error && error.code !== 'PGRST116') throw error;
      return data as EgolessProgram | null;
    }
  });
};

// Get user's group based on their clinic association
export const useUserEgolessGroup = () => {
  const { user } = useAuth();

  return useQuery({
    queryKey: ['user-egoless-group', user?.id],
    queryFn: async () => {
      if (!user?.id) return null;

      // Get user's clinic
      const { data: userClinic } = await supabase
        .from('user_clinic_associations')
        .select('clinic_id')
        .eq('user_id', user.id)
        .limit(1)
        .single();

      if (!userClinic) return null;

      // Get the group this clinic belongs to
      const { data: groupClinic, error } = await supabase
        .from('egoless_group_clinics')
        .select(`
          group_id,
          egoless_groups (
            id,
            name,
            tutor_id,
            pinned_message_id,
            created_at,
            updated_at
          )
        `)
        .eq('clinic_id', userClinic.clinic_id)
        .single();

      if (error && error.code !== 'PGRST116') throw error;
      
      if (groupClinic?.egoless_groups) {
        // Cast the result properly - it comes as an object not an array
        const group = groupClinic.egoless_groups as unknown as EgolessGroup;
        return group;
      }
      
      return null;
    },
    enabled: !!user?.id
  });
};

// Get all groups (admin)
export const useEgolessGroups = () => {
  return useQuery({
    queryKey: ['egoless-groups'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('egoless_groups')
        .select(`
          *,
          tutor:profiles!egoless_groups_tutor_id_fkey (
            id,
            first_name,
            last_name,
            email
          )
        `)
        .order('name');

      if (error) throw error;
      return data as EgolessGroup[];
    }
  });
};

// Get clinics for a specific group
export const useGroupClinics = (groupId: string | undefined) => {
  return useQuery({
    queryKey: ['egoless-group-clinics', groupId],
    queryFn: async () => {
      if (!groupId) return [];

      const { data, error } = await supabase
        .from('egoless_group_clinics')
        .select(`
          *,
          clinic:clinics (
            id,
            name,
            area
          )
        `)
        .eq('group_id', groupId);

      if (error) throw error;
      return data as EgolessGroupClinic[];
    },
    enabled: !!groupId
  });
};

// Get monthly themes
export const useMonthlyThemes = () => {
  return useQuery({
    queryKey: ['egoless-monthly-themes'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('egoless_monthly_themes')
        .select('*')
        .order('year', { ascending: true })
        .order('month_number', { ascending: true });

      if (error) throw error;
      return data as EgolessMonthlyTheme[];
    }
  });
};

// Get current active theme
export const useCurrentTheme = () => {
  return useQuery({
    queryKey: ['egoless-current-theme'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('egoless_monthly_themes')
        .select('*')
        .eq('is_active', true)
        .single();

      if (error && error.code !== 'PGRST116') throw error;
      return data as EgolessMonthlyTheme | null;
    }
  });
};

// Get clinic KPIs
export const useClinicKpis = (clinicId?: string) => {
  return useQuery({
    queryKey: ['egoless-clinic-kpis', clinicId],
    queryFn: async () => {
      let query = supabase
        .from('egoless_clinic_kpi')
        .select('*')
        .order('year', { ascending: true })
        .order('month_number', { ascending: true });

      if (clinicId) {
        query = query.eq('clinic_id', clinicId);
      }

      const { data, error } = await query;

      if (error) throw error;
      return data as EgolessClinicKpi[];
    }
  });
};

// KPI with clinic join type
export interface KpiWithClinic extends EgolessClinicKpi {
  clinic: {
    id: string;
    name: string;
    area: string | null;
  } | null;
}

// Get all KPIs for leaderboard
export const useAllKpis = () => {
  return useQuery({
    queryKey: ['egoless-all-kpis'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('egoless_clinic_kpi')
        .select(`
          *,
          clinic:clinics (
            id,
            name,
            area
          )
        `)
        .order('year', { ascending: true })
        .order('month_number', { ascending: true });

      if (error) throw error;
      return data as KpiWithClinic[];
    }
  });
};

// Get roleplay sessions for a group
export const useRoleplaySessions = (groupId?: string) => {
  return useQuery({
    queryKey: ['egoless-roleplay-sessions', groupId],
    queryFn: async () => {
      let query = supabase
        .from('egoless_roleplay_sessions')
        .select('*')
        .order('scheduled_date', { ascending: true });

      if (groupId) {
        query = query.eq('group_id', groupId);
      }

      const { data, error } = await query;

      if (error) throw error;
      return data as EgolessRoleplaySession[];
    }
  });
};

// Mutations
export const useCreateProgram = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (program: { name?: string; start_date: string; end_date: string; is_active?: boolean }) => {
      const { data, error } = await supabase
        .from('egoless_program')
        .insert(program)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['egoless-program'] });
    }
  });
};

export const useUpdateProgram = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, ...updates }: Partial<EgolessProgram> & { id: string }) => {
      const { data, error } = await supabase
        .from('egoless_program')
        .update(updates)
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['egoless-program'] });
    }
  });
};

export const useCreateGroup = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (group: { name: string; tutor_id?: string }) => {
      const { data, error } = await supabase
        .from('egoless_groups')
        .insert(group)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['egoless-groups'] });
    }
  });
};

export const useAssignClinicToGroup = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ groupId, clinicId }: { groupId: string; clinicId: string }) => {
      const { data, error } = await supabase
        .from('egoless_group_clinics')
        .insert({ group_id: groupId, clinic_id: clinicId })
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['egoless-group-clinics'] });
    }
  });
};

export const useAssignTutor = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ groupId, tutorId }: { groupId: string; tutorId: string }) => {
      // Update group with tutor
      const { data, error } = await supabase
        .from('egoless_groups')
        .update({ tutor_id: tutorId })
        .eq('id', groupId)
        .select()
        .single();

      if (error) throw error;

      // Add tutor role if not already present
      const { error: roleError } = await supabase
        .from('user_roles')
        .upsert(
          { user_id: tutorId, role: 'tutor' },
          { onConflict: 'user_id,role', ignoreDuplicates: true }
        );

      if (roleError) {
        console.error('Error adding tutor role:', roleError);
        // Don't throw - the group assignment succeeded
      }

      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['egoless-groups'] });
      queryClient.invalidateQueries({ queryKey: ['user-roles'] });
    }
  });
};

export const useCreateKpi = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (kpi: { 
      clinic_id: string; 
      month_number: number; 
      year?: number; 
      ticket_medio_accettato?: number | null; 
      accept_pv_percentage?: number | null; 
      is_baseline?: boolean;
      created_by?: string;
    }) => {
      const { data, error } = await supabase
        .from('egoless_clinic_kpi')
        .insert(kpi)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['egoless-clinic-kpis'] });
      queryClient.invalidateQueries({ queryKey: ['egoless-all-kpis'] });
    }
  });
};

export const useUpdateKpi = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, ...updates }: Partial<EgolessClinicKpi> & { id: string }) => {
      const { data, error } = await supabase
        .from('egoless_clinic_kpi')
        .update(updates)
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['egoless-clinic-kpis'] });
      queryClient.invalidateQueries({ queryKey: ['egoless-all-kpis'] });
    }
  });
};

export const useCreateTheme = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (theme: { 
      month_number: number; 
      title: string; 
      year?: number;
      description?: string | null;
      materials_url?: string | null;
      course_id?: string | null;
      is_active?: boolean;
    }) => {
      const { data, error } = await supabase
        .from('egoless_monthly_themes')
        .insert(theme)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['egoless-monthly-themes'] });
      queryClient.invalidateQueries({ queryKey: ['egoless-current-theme'] });
    }
  });
};

export const useUpdateTheme = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, ...updates }: Partial<EgolessMonthlyTheme> & { id: string }) => {
      const { data, error } = await supabase
        .from('egoless_monthly_themes')
        .update(updates)
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['egoless-monthly-themes'] });
      queryClient.invalidateQueries({ queryKey: ['egoless-current-theme'] });
    }
  });
};
