import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';

export interface NotificationSetting {
  id: string;
  event_type: string;
  is_automatic: boolean;
  title_template: string;
  body_template: string;
  icon_url: string | null;
  created_at: string | null;
  updated_at: string | null;
  updated_by: string | null;
}

export interface NotificationLog {
  id: string;
  event_type: string;
  title: string;
  body: string;
  url: string | null;
  recipients_count: number;
  success_count: number;
  failure_count: number;
  sent_by: string | null;
  created_at: string;
}

export function useNotificationSettings() {
  const queryClient = useQueryClient();

  const { data: settings, isLoading } = useQuery({
    queryKey: ['notification-settings'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('notification_settings')
        .select('*')
        .order('event_type');
      
      if (error) throw error;
      return data as NotificationSetting[];
    },
  });

  const updateSetting = useMutation({
    mutationFn: async (setting: Partial<NotificationSetting> & { id: string }) => {
      const { data: { user } } = await supabase.auth.getUser();
      
      const { error } = await supabase
        .from('notification_settings')
        .update({
          ...setting,
          updated_at: new Date().toISOString(),
          updated_by: user?.id,
        })
        .eq('id', setting.id);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notification-settings'] });
      toast({
        title: 'Impostazione salvata',
        description: 'La configurazione della notifica è stata aggiornata.',
      });
    },
    onError: (error) => {
      console.error('Error updating notification setting:', error);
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

export function useNotificationLogs() {
  const { data: logs, isLoading } = useQuery({
    queryKey: ['notification-logs'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('notification_logs')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(50);
      
      if (error) throw error;
      return data as NotificationLog[];
    },
  });

  return { logs, isLoading };
}

export function useSendNotification() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: {
      event_type?: string;
      title?: string;
      body?: string;
      url?: string;
      user_ids?: string[];
    }) => {
      const { data, error } = await supabase.functions.invoke('send-push-notification', {
        body: payload,
      });
      
      if (error) throw error;
      return data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['notification-logs'] });
      toast({
        title: 'Notifica inviata',
        description: `Inviate ${data.sent} su ${data.total} notifiche.`,
      });
    },
    onError: (error) => {
      console.error('Error sending notification:', error);
      toast({
        title: 'Errore',
        description: 'Impossibile inviare la notifica.',
        variant: 'destructive',
      });
    },
  });
}

export function useSubscriptionStats() {
  const { data: stats, isLoading } = useQuery({
    queryKey: ['subscription-stats'],
    queryFn: async () => {
      const { count, error } = await supabase
        .from('push_subscriptions')
        .select('*', { count: 'exact', head: true });
      
      if (error) throw error;
      return { total: count || 0 };
    },
  });

  return { stats, isLoading };
}

// Hook to get push-enabled user count for specific user IDs
export function usePushEnabledUsers(userIds: string[]) {
  return useQuery({
    queryKey: ['push-enabled-users', userIds],
    queryFn: async () => {
      if (userIds.length === 0) return { count: 0, userIds: [] };
      
      const { data, error } = await supabase
        .from('push_subscriptions')
        .select('user_id')
        .in('user_id', userIds);
      
      if (error) throw error;
      
      // Get unique user IDs with push subscriptions
      const uniqueUserIds = [...new Set((data || []).map(d => d.user_id).filter(Boolean))];
      return { 
        count: uniqueUserIds.length,
        userIds: uniqueUserIds as string[]
      };
    },
    enabled: userIds.length > 0,
  });
}
