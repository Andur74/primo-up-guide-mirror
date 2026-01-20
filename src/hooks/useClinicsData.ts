import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { format, parse } from 'date-fns';
import { it } from 'date-fns/locale';

export interface ClinicData {
  id: string;
  clinic: string;
  date: string;
  migration_date: string;
  area: string | null;
}

export const useClinicsData = () => {
  const queryClient = useQueryClient();

  const { data: clinics = [], isLoading } = useQuery({
    queryKey: ['clinics-migration'],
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
        date: format(new Date(clinic.migration_date), 'dd-MMM', { locale: it }),
        migration_date: clinic.migration_date,
        area: clinic.area,
      }));
    },
  });

  const updateClinicMutation = useMutation({
    mutationFn: async ({ clinicName, newDate }: { clinicName: string; newDate: string }) => {
      // Find the clinic by name
      const clinic = clinics.find(c => c.clinic === clinicName);
      if (!clinic) throw new Error('Clinic not found');

      // Parse the date (format: dd-MMM) to a proper date
      const currentYear = new Date().getFullYear();
      let parsedDate: Date;
      
      try {
        // Try parsing with Italian locale
        parsedDate = parse(`${newDate}-${currentYear}`, 'dd-MMM-yyyy', new Date(), { locale: it });
        if (isNaN(parsedDate.getTime())) {
          throw new Error('Invalid date');
        }
      } catch {
        // If parsing fails, try to use the date directly
        parsedDate = new Date(newDate);
        if (isNaN(parsedDate.getTime())) {
          throw new Error('Invalid date format');
        }
      }

      const isoDate = format(parsedDate, 'yyyy-MM-dd');

      const { error } = await supabase
        .from('clinics')
        .update({ migration_date: isoDate })
        .eq('id', clinic.id);

      if (error) throw error;
      return { clinicName, isoDate };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['clinics-migration'] });
      queryClient.invalidateQueries({ queryKey: ['all-clinics'] });
    },
  });

  const addClinicMutation = useMutation({
    mutationFn: async ({ name, openingDate, area }: { name: string; openingDate: string; area?: string }) => {
      const { data, error } = await supabase
        .from('clinics')
        .insert({
          name,
          migration_date: openingDate,
          area: area || 'Nuova Apertura',
        })
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['clinics-migration'] });
      queryClient.invalidateQueries({ queryKey: ['all-clinics'] });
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
      queryClient.invalidateQueries({ queryKey: ['clinics-migration'] });
      queryClient.invalidateQueries({ queryKey: ['all-clinics'] });
    },
  });

  const updateClinic = (clinicName: string, newDate: string) => {
    updateClinicMutation.mutate({ clinicName, newDate });
  };

  const getSortedClinics = () => {
    return [...clinics].sort((a, b) => a.clinic.localeCompare(b.clinic, 'it'));
  };

  const resetToDefaults = () => {
    // No-op - we no longer reset to defaults as data is in DB
    console.log('Reset to defaults is not supported with database storage');
  };

  const addClinic = async (name: string, openingDate: string, area?: string) => {
    return addClinicMutation.mutateAsync({ name, openingDate, area });
  };

  const deleteClinic = async (clinicId: string) => {
    return deleteClinicMutation.mutateAsync(clinicId);
  };

  return { 
    clinics, 
    getSortedClinics, 
    updateClinic, 
    addClinic,
    deleteClinic,
    resetToDefaults,
    isLoading,
    isUpdating: updateClinicMutation.isPending,
    isAdding: addClinicMutation.isPending,
    isDeleting: deleteClinicMutation.isPending,
  };
};

// Hook per leggere le cliniche con react-query (per componenti che non modificano)
export const useClinicsQuery = () => {
  return useQuery({
    queryKey: ['clinics-migration'],
    queryFn: async (): Promise<ClinicData[]> => {
      const { data, error } = await supabase
        .from('clinics')
        .select('*')
        .order('name');

      if (error) throw error;

      return data.map((clinic) => ({
        id: clinic.id,
        clinic: clinic.name,
        date: format(new Date(clinic.migration_date), 'dd-MMM', { locale: it }),
        migration_date: clinic.migration_date,
        area: clinic.area,
      }));
    },
  });
};

// Funzione standalone DEPRECATA - usa useClinicsQuery invece
// Manteniamo per retrocompatibilità ma restituisce array vuoto
export const getSortedClinicsFromStorage = (): ClinicData[] => {
  console.warn('getSortedClinicsFromStorage is deprecated, use useClinicsQuery hook instead');
  return [];
};

// Alias per retrocompatibilità
export const getClinicsFromStorage = getSortedClinicsFromStorage;
