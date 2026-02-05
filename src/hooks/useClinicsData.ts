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

export interface AMProfile {
  id: string;
  first_name: string | null;
  last_name: string | null;
  email: string | null;
  initials: string;
}

// Helper function to generate initials from first and last name
const generateInitials = (firstName: string | null, lastName: string | null): string => {
  const first = firstName?.trim().charAt(0).toUpperCase() || '';
  const last = lastName?.trim().charAt(0).toUpperCase() || '';
  return `${first}${last}`;
};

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

      // Step 1: Get all users with CM role
      const { data: cmRoles, error: rolesError } = await supabase
        .from('user_roles')
        .select('user_id')
        .eq('role', 'cm');

      if (rolesError) {
        console.error('Error fetching CM roles:', rolesError);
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

      const cmUserIds = (cmRoles || []).map(r => r.user_id);

      if (cmUserIds.length === 0) {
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

      // Step 2: Get clinic associations for these CM users
      const { data: associations, error: assocError } = await supabase
        .from('user_clinic_associations')
        .select('clinic_id, user_id')
        .in('user_id', cmUserIds);

      if (assocError) {
        console.error('Error fetching associations:', assocError);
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

      // Step 3: Get profiles for CM users
      const { data: profiles, error: profilesError } = await supabase
        .from('profiles')
        .select('id, first_name, last_name, email')
        .in('id', cmUserIds);

      if (profilesError) {
        console.error('Error fetching profiles:', profilesError);
      }

      // Create profile map
      const profileMap = new Map<string, { first_name: string | null; last_name: string | null; email: string | null }>();
      (profiles || []).forEach(p => {
        profileMap.set(p.id, { first_name: p.first_name, last_name: p.last_name, email: p.email });
      });

      // Create clinic -> CM map
      const cmByClinic = new Map<string, { id: string; name: string; email: string | null }>();
      (associations || []).forEach((assoc) => {
        const profile = profileMap.get(assoc.user_id);
        if (profile) {
          const name = `${profile.first_name || ''} ${profile.last_name || ''}`.trim() || profile.email || 'N/A';
          cmByClinic.set(assoc.clinic_id, {
            id: assoc.user_id,
            name,
            email: profile.email,
          });
        }
      });

      // Map clinics with CM data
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
      // Step 1: Get user IDs with CM role
      const { data: cmRoles, error: rolesError } = await supabase
        .from('user_roles')
        .select('user_id')
        .eq('role', 'cm');

      if (rolesError) throw rolesError;
      
      const userIds = (cmRoles || []).map(r => r.user_id);
      if (userIds.length === 0) return [];

      // Step 2: Get profiles for these users
      const { data: profiles, error: profilesError } = await supabase
        .from('profiles')
        .select('id, first_name, last_name, email')
        .in('id', userIds);

      if (profilesError) throw profilesError;
      
      return (profiles || []).map(p => ({
        id: p.id,
        first_name: p.first_name,
        last_name: p.last_name,
        email: p.email,
      })).sort((a, b) => {
        const nameA = `${a.last_name || ''} ${a.first_name || ''}`.toLowerCase();
        const nameB = `${b.last_name || ''} ${b.first_name || ''}`.toLowerCase();
        return nameA.localeCompare(nameB, 'it');
      });
    },
  });

  // Query per ottenere gli utenti con ruolo AM
  const { data: availableAMs = [] } = useQuery({
    queryKey: ['available-ams'],
    queryFn: async (): Promise<AMProfile[]> => {
      // Step 1: Get user IDs with AM role
      const { data: amRoles, error: rolesError } = await supabase
        .from('user_roles')
        .select('user_id')
        .eq('role', 'am');

      if (rolesError) throw rolesError;
      
      const userIds = (amRoles || []).map(r => r.user_id);
      if (userIds.length === 0) return [];

      // Step 2: Get profiles for these users
      const { data: profiles, error: profilesError } = await supabase
        .from('profiles')
        .select('id, first_name, last_name, email')
        .in('id', userIds);

      if (profilesError) throw profilesError;
      
      return (profiles || []).map(p => ({
        id: p.id,
        first_name: p.first_name,
        last_name: p.last_name,
        email: p.email,
        initials: generateInitials(p.first_name, p.last_name),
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
    availableAMs,
    getSortedClinics, 
    addClinic,
    updateClinicCM,
    updateClinicArea,
    deleteClinic,
    isLoading,
    isAdding: addClinicMutation.isPending,
    isUpdatingCM: updateClinicCMMutation.isPending,
    isUpdatingArea: updateClinicAreaMutation.isPending,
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
