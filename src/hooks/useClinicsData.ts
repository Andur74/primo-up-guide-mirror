import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

export interface ClinicData {
  id: string;
  clinic: string;
  name: string;
  area: string | null;
  cm_id: string | null;
}

export interface CMProfile {
  id: string;
  first_name: string | null;
  last_name: string | null;
  email: string | null;
}

export const useClinicsData = () => {
  const queryClient = useQueryClient();

  const { data: clinics = [], isLoading } = useQuery({
    queryKey: ['clinics'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('clinics')
        .select('*')
        .order('name');

      if (error) throw error;

      // Map database format to component format
      return data.map((clinic) => ({
        id: clinic.id,
        clinic: clinic.name,
        name: clinic.name,
        area: clinic.area,
        cm_id: clinic.cm_id,
      }));
    },
  });

  // Query per ottenere i CM disponibili
  const { data: availableCMs = [] } = useQuery({
    queryKey: ['available-cms'],
    queryFn: async (): Promise<CMProfile[]> => {
      // Prima ottieni gli user_id con ruolo 'cm'
      const { data: roleData, error: roleError } = await supabase
        .from('user_roles')
        .select('user_id')
        .eq('role', 'cm');

      if (roleError) throw roleError;
      if (!roleData || roleData.length === 0) return [];

      const userIds = roleData.map(r => r.user_id);

      // Poi ottieni i profili
      const { data: profiles, error: profileError } = await supabase
        .from('profiles')
        .select('id, first_name, last_name, email')
        .in('id', userIds)
        .order('last_name');

      if (profileError) throw profileError;
      return profiles || [];
    },
  });

  const addClinicMutation = useMutation({
    mutationFn: async ({ name, area }: { name: string; area?: string }) => {
      const { data, error } = await supabase
        .from('clinics')
        .insert({
          name,
          area: area || null,
          migration_date: null, // Non più usato
        })
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['clinics'] });
      queryClient.invalidateQueries({ queryKey: ['all-clinics'] });
    },
  });

  const updateClinicCMMutation = useMutation({
    mutationFn: async ({ clinicId, cmId }: { clinicId: string; cmId: string | null }) => {
      const { error } = await supabase
        .from('clinics')
        .update({ cm_id: cmId })
        .eq('id', clinicId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['clinics'] });
    },
  });

  const updateClinicAreaMutation = useMutation({
    mutationFn: async ({ clinicId, area }: { clinicId: string; area: string | null }) => {
      const { error } = await supabase
        .from('clinics')
        .update({ area })
        .eq('id', clinicId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['clinics'] });
    },
  });

  const deleteClinicMutation = useMutation({
    mutationFn: async (clinicId: string) => {
      const { error } = await supabase
        .from('clinics')
        .delete()
        .eq('id', clinicId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['clinics'] });
      queryClient.invalidateQueries({ queryKey: ['all-clinics'] });
    },
  });

  const addClinic = async (name: string, area?: string) => {
    return addClinicMutation.mutateAsync({ name, area });
  };

  const updateClinicCM = async (clinicId: string, cmId: string | null) => {
    return updateClinicCMMutation.mutateAsync({ clinicId, cmId });
  };

  const updateClinicArea = async (clinicId: string, area: string | null) => {
    return updateClinicAreaMutation.mutateAsync({ clinicId, area });
  };

  const deleteClinic = async (clinicId: string) => {
    return deleteClinicMutation.mutateAsync(clinicId);
  };

  const getSortedClinics = () => {
    return [...clinics].sort((a, b) => a.clinic.localeCompare(b.clinic, 'it'));
  };

  return { 
    clinics, 
    availableCMs,
    getSortedClinics, 
    addClinic,
    updateClinicCM,
    updateClinicArea,
    deleteClinic,
    isLoading,
    isAdding: addClinicMutation.isPending,
    isUpdatingCM: updateClinicCMMutation.isPending,
    isDeleting: deleteClinicMutation.isPending,
  };
};

// Hook per leggere le cliniche con react-query (per componenti che non modificano)
export const useClinicsQuery = () => {
  return useQuery({
    queryKey: ['clinics'],
    queryFn: async (): Promise<ClinicData[]> => {
      const { data, error } = await supabase
        .from('clinics')
        .select('*')
        .order('name');

      if (error) throw error;

      return data.map((clinic) => ({
        id: clinic.id,
        clinic: clinic.name,
        name: clinic.name,
        area: clinic.area,
        cm_id: clinic.cm_id,
      }));
    },
  });
};

// Funzione standalone DEPRECATA - usa useClinicsQuery invece
export const getSortedClinicsFromStorage = (): ClinicData[] => {
  console.warn('getSortedClinicsFromStorage is deprecated, use useClinicsQuery hook instead');
  return [];
};

// Alias per retrocompatibilità
export const getClinicsFromStorage = getSortedClinicsFromStorage;
