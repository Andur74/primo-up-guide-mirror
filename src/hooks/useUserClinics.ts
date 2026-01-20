import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';

export function useUserClinics() {
  const { user, refreshUserData } = useAuth();
  const queryClient = useQueryClient();

  // Fetch all clinics
  const { data: allClinics = [], isLoading: isLoadingClinics } = useQuery({
    queryKey: ['all-clinics'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('clinics')
        .select('*')
        .order('name');
      
      if (error) throw error;
      return data;
    },
  });

  // Fetch user's clinic associations
  const { data: userClinicAssociations = [], isLoading: isLoadingAssociations } = useQuery({
    queryKey: ['user-clinic-associations', user?.id],
    queryFn: async () => {
      if (!user?.id) return [];
      
      const { data, error } = await supabase
        .from('user_clinic_associations')
        .select('*, clinic:clinics(*)')
        .eq('user_id', user.id);
      
      if (error) throw error;
      return data;
    },
    enabled: !!user?.id,
  });

  // Add clinic association
  const addClinic = useMutation({
    mutationFn: async (clinicId: string) => {
      if (!user?.id) throw new Error('User not authenticated');
      
      const { error } = await supabase
        .from('user_clinic_associations')
        .insert({
          user_id: user.id,
          clinic_id: clinicId,
          is_primary: userClinicAssociations.length === 0,
        });
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['user-clinic-associations', user?.id] });
      refreshUserData();
      toast.success('Clinica aggiunta con successo');
    },
    onError: (error) => {
      console.error('Error adding clinic:', error);
      toast.error('Errore nell\'aggiunta della clinica');
    },
  });

  // Remove clinic association
  const removeClinic = useMutation({
    mutationFn: async (associationId: string) => {
      const { error } = await supabase
        .from('user_clinic_associations')
        .delete()
        .eq('id', associationId);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['user-clinic-associations', user?.id] });
      refreshUserData();
      toast.success('Clinica rimossa con successo');
    },
    onError: (error) => {
      console.error('Error removing clinic:', error);
      toast.error('Errore nella rimozione della clinica');
    },
  });

  // Get clinics that user is not associated with
  const availableClinics = allClinics.filter(
    clinic => !userClinicAssociations.some(assoc => assoc.clinic_id === clinic.id)
  );

  return {
    allClinics,
    userClinicAssociations,
    availableClinics,
    isLoading: isLoadingClinics || isLoadingAssociations,
    addClinic: addClinic.mutateAsync,
    removeClinic: removeClinic.mutateAsync,
    isAdding: addClinic.isPending,
    isRemoving: removeClinic.isPending,
  };
}
