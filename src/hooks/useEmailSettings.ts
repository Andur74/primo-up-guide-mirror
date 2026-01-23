import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';

export interface EmailSetting {
  id: string;
  event_type: string;
  is_enabled: boolean;
  subject_template: string;
  body_template: string;
  created_at: string | null;
  updated_at: string | null;
  updated_by: string | null;
}

export function useEmailSettings() {
  const queryClient = useQueryClient();

  const { data: settings, isLoading } = useQuery({
    queryKey: ['email-settings'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('email_settings')
        .select('*')
        .order('event_type');
      
      if (error) throw error;
      return data as EmailSetting[];
    },
  });

  const updateSetting = useMutation({
    mutationFn: async (setting: Partial<EmailSetting> & { id: string }) => {
      const { data: { user } } = await supabase.auth.getUser();
      
      const { error } = await supabase
        .from('email_settings')
        .update({
          ...setting,
          updated_at: new Date().toISOString(),
          updated_by: user?.id,
        })
        .eq('id', setting.id);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['email-settings'] });
      toast({
        title: 'Impostazione salvata',
        description: 'La configurazione email è stata aggiornata.',
      });
    },
    onError: (error) => {
      console.error('Error updating email setting:', error);
      toast({
        title: 'Errore',
        description: 'Impossibile salvare l\'impostazione.',
        variant: 'destructive',
      });
    },
  });

  return {
    settings,
    isLoading,
    updateSetting: updateSetting.mutate,
    isUpdating: updateSetting.isPending,
  };
}
