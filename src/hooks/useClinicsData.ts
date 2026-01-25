import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

export interface ClinicData {
  id: string;
  clinic: string;
  name: string;
  area: string | null;
  cm_id: string | null;
  cm_name: string | null;
  cm_email: string | null;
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
    queryKey: ['clinics-with-cm'],
    queryFn: async (): Promise<ClinicData[]> => {
      // Fetch clinics
      const { data: clinicsData, error: clinicsError } = await supabase
        .from('clinics')
        .select('*')
        .order('name');

      if (clinicsError) throw clinicsError;

      // Fetch CM associations - users with role 'cm' and their clinic associations
      const { data: cmAssociations, error: assocError } = await supabase
        .from('user_clinic_associations')
        .select(`
          clinic_id,
          user_id,
          profiles!inner(id, first_name, last_name, email),
          user_roles!inner(role)
        `)
        .eq('user_roles.role', 'cm');

      if (assocError) {
        console.error('Error fetching CM associations:', assocError);
        // Return clinics without CM data if association query fails
        return clinicsData.map((clinic) => ({
          id: clinic.id,
          clinic: clinic.name,
          name: clinic.name,
          area: clinic.area,
          cm_id: null,
          cm_name: null,
          cm_email: null,
        }));
      }

      // Create a map of clinic_id -> CM info
      const cmByClinic = new Map<string, { id: string; name: string; email: string | null }>();
      (cmAssociations || []).forEach((assoc: any) => {
        const profile = assoc.profiles;
        if (profile) {
          const name = `${profile.first_name || ''} ${profile.last_name || ''}`.trim() || profile.email || 'N/A';
          cmByClinic.set(assoc.clinic_id, {
            id: profile.id,
            name,
            email: profile.email,
          });
        }
      });

      // Map database format to component format with CM data
      return clinicsData.map((clinic) => {
        const cmInfo = cmByClinic.get(clinic.id);
        return {
          id: clinic.id,
          clinic: clinic.name,
          name: clinic.name,
          area: clinic.area,
          cm_id: cmInfo?.id || null,
          cm_name: cmInfo?.name || null,
          cm_email: cmInfo?.email || null,
        };
      });
    },
  });

  // Query per ottenere solo gli utenti con ruolo CM
  const { data: availableCMs = [] } = useQuery({
    queryKey: ['available-cms'],
    queryFn: async (): Promise<CMProfile[]> => {
      // Get users with CM role
      const { data: cmUsers, error } = await supabase
        .from('user_roles')
        .select(`
          user_id,
          profiles!inner(id, first_name, last_name, email)
        `)
        .eq('role', 'cm');

      if (error) throw error;
      
      return (cmUsers || []).map((item: any) => ({
        id: item.profiles.id,
        first_name: item.profiles.first_name,
        last_name: item.profiles.last_name,
        email: item.profiles.email,
      })).sort((a, b) => {
        const nameA = `${a.last_name || ''} ${a.first_name || ''}`.toLowerCase();
        const nameB = `${b.last_name || ''} ${b.first_name || ''}`.toLowerCase();
        return nameA.localeCompare(nameB, 'it');
      });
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
      queryClient.invalidateQueries({ queryKey: ['clinics-with-cm'] });
      queryClient.invalidateQueries({ queryKey: ['clinics'] });
      queryClient.invalidateQueries({ queryKey: ['all-clinics'] });
    },
  });

  const updateClinicCMMutation = useMutation({
    mutationFn: async ({ clinicId, cmId, previousCmId }: { clinicId: string; cmId: string | null; previousCmId: string | null }) => {
      // Remove previous CM association if exists
      if (previousCmId) {
        await supabase
          .from('user_clinic_associations')
          .delete()
          .eq('clinic_id', clinicId)
          .eq('user_id', previousCmId);
      }

      // Add new CM association if provided
      if (cmId) {
        // First check if this user already has an association with this clinic
        const { data: existing } = await supabase
          .from('user_clinic_associations')
          .select('id')
          .eq('clinic_id', clinicId)
          .eq('user_id', cmId)
          .maybeSingle();

        if (!existing) {
          const { error: insertError } = await supabase
            .from('user_clinic_associations')
            .insert({ clinic_id: clinicId, user_id: cmId });

          if (insertError) throw insertError;
        }
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['clinics-with-cm'] });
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

  const updateClinicCM = async (clinicId: string, cmId: string | null, previousCmId: string | null = null) => {
    return updateClinicCMMutation.mutateAsync({ clinicId, cmId, previousCmId });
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
    queryKey: ['clinics-simple'],
    queryFn: async (): Promise<Omit<ClinicData, 'cm_name' | 'cm_email'>[]> => {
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

// REMOVED: deprecated getSortedClinicsFromStorage and getClinicsFromStorage functions
