import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useEffect } from 'react';

export interface InternalMessage {
  id: string;
  sender_id: string;
  recipient_id: string;
  subject: string | null;
  content: string;
  message_type: string;
  is_read: boolean;
  read_at: string | null;
  related_data: Record<string, unknown> | null;
  created_at: string;
  sender_profile?: {
    first_name: string | null;
    last_name: string | null;
    email: string | null;
  };
  recipient_profile?: {
    first_name: string | null;
    last_name: string | null;
    email: string | null;
  };
}

// Cache for profiles
let profilesCache: Map<string, { first_name: string | null; last_name: string | null; email: string | null }> = new Map();

export function useMessages() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  // Fetch all profiles for name resolution
  const { data: allProfiles = [] } = useQuery({
    queryKey: ['profiles-for-messages'],
    queryFn: async () => {
      const { data, error } = await supabase.rpc('get_profiles_for_messaging');
      if (error) throw error;
      // Update cache
      (data || []).forEach((p: { id: string; first_name: string | null; last_name: string | null; email: string | null }) => {
        profilesCache.set(p.id, { first_name: p.first_name, last_name: p.last_name, email: p.email });
      });
      return data || [];
    },
    staleTime: 5 * 60 * 1000, // Cache for 5 minutes
  });

  // Helper to get profile from cache
  const getProfile = (id: string) => profilesCache.get(id) || null;

  // Fetch received messages
  const { data: receivedMessages = [], isLoading: isLoadingReceived } = useQuery({
    queryKey: ['messages', 'received', user?.id],
    queryFn: async () => {
      if (!user?.id) return [];
      
      const { data, error } = await supabase
        .from('internal_messages')
        .select('*')
        .eq('recipient_id', user.id)
        .order('created_at', { ascending: false });
      
      if (error) throw error;
      
      // Enrich with profile data
      return (data || []).map(msg => ({
        ...msg,
        sender_profile: getProfile(msg.sender_id),
        recipient_profile: getProfile(msg.recipient_id),
      })) as InternalMessage[];
    },
    enabled: !!user?.id && allProfiles.length > 0,
  });

  // Fetch sent messages
  const { data: sentMessages = [], isLoading: isLoadingSent } = useQuery({
    queryKey: ['messages', 'sent', user?.id],
    queryFn: async () => {
      if (!user?.id) return [];
      
      const { data, error } = await supabase
        .from('internal_messages')
        .select('*')
        .eq('sender_id', user.id)
        .order('created_at', { ascending: false });
      
      if (error) throw error;
      
      // Enrich with profile data
      return (data || []).map(msg => ({
        ...msg,
        sender_profile: getProfile(msg.sender_id),
        recipient_profile: getProfile(msg.recipient_id),
      })) as InternalMessage[];
    },
    enabled: !!user?.id && allProfiles.length > 0,
  });

  // Subscribe to realtime updates
  useEffect(() => {
    if (!user?.id) return;

    const channel = supabase
      .channel('messages-changes')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'internal_messages',
          filter: `recipient_id=eq.${user.id}`,
        },
        () => {
          queryClient.invalidateQueries({ queryKey: ['messages', 'received', user.id] });
          queryClient.invalidateQueries({ queryKey: ['unread-messages', user.id] });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user?.id, queryClient]);

  const unreadCount = receivedMessages.filter((m) => !m.is_read).length;

  // Send message mutation
  const sendMessage = useMutation({
    mutationFn: async (data: {
      recipient_id: string;
      subject?: string;
      content: string;
      message_type?: string;
      related_data?: Record<string, unknown>;
    }) => {
      if (!user?.id) throw new Error('User not authenticated');
      
      const { error } = await supabase
        .from('internal_messages')
        .insert([{
          sender_id: user.id,
          recipient_id: data.recipient_id,
          subject: data.subject || null,
          content: data.content,
          message_type: data.message_type || 'general',
          related_data: (data.related_data || {}) as unknown as Record<string, never>,
        }]);
      
      if (error) throw error;

      // Send push notification to recipient
      try {
        await supabase.functions.invoke('send-push-notification', {
          body: {
            event_type: 'new_message',
            title: '📬 Nuovo messaggio',
            body: data.subject ? `${data.subject}` : 'Hai ricevuto un nuovo messaggio',
            url: '/messages',
            user_ids: [data.recipient_id],
          },
        });
      } catch (pushError) {
        console.error('Error sending push notification:', pushError);
        // Don't fail the message send if push fails
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['messages', 'sent', user?.id] });
    },
  });

  // Mark as read mutation
  const markAsRead = useMutation({
    mutationFn: async (messageId: string) => {
      const { error } = await supabase
        .from('internal_messages')
        .update({ is_read: true, read_at: new Date().toISOString() })
        .eq('id', messageId);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['messages', 'received', user?.id] });
      queryClient.invalidateQueries({ queryKey: ['unread-messages', user?.id] });
    },
  });

  // Delete message mutation
  const deleteMessage = useMutation({
    mutationFn: async (messageId: string) => {
      const { error } = await supabase
        .from('internal_messages')
        .delete()
        .eq('id', messageId);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['messages', 'received', user?.id] });
      queryClient.invalidateQueries({ queryKey: ['messages', 'sent', user?.id] });
      queryClient.invalidateQueries({ queryKey: ['unread-messages', user?.id] });
    },
  });

  return {
    receivedMessages,
    sentMessages,
    isLoading: isLoadingReceived || isLoadingSent,
    unreadCount,
    sendMessage: sendMessage.mutateAsync,
    markAsRead: markAsRead.mutate,
    deleteMessage: deleteMessage.mutateAsync,
    isSending: sendMessage.isPending,
    isDeleting: deleteMessage.isPending,
  };
}

export function useUnreadMessagesCount() {
  const { user } = useAuth();

  const { data: unreadCount = 0 } = useQuery({
    queryKey: ['unread-messages', user?.id],
    queryFn: async () => {
      if (!user?.id) return 0;
      
      const { count, error } = await supabase
        .from('internal_messages')
        .select('*', { count: 'exact', head: true })
        .eq('recipient_id', user.id)
        .eq('is_read', false);
      
      if (error) throw error;
      return count || 0;
    },
    enabled: !!user?.id,
    refetchInterval: 30000, // Refresh every 30 seconds
  });

  return unreadCount;
}

export function useAllUsers() {
  const { user } = useAuth();

  return useQuery({
    queryKey: ['all-users-for-messages'],
    queryFn: async () => {
      // Use RPC function to bypass RLS
      const { data, error } = await supabase.rpc('get_profiles_for_messaging');
      
      if (error) throw error;
      return (data || []).filter((u: { id: string }) => u.id !== user?.id);
    },
    enabled: !!user?.id,
  });
}
