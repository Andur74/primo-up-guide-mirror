import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useEffect } from "react";

export interface GroupMessage {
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

// Get messages for a group with realtime
export const useGroupMessages = (groupId: string | undefined) => {
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!groupId) return;

    const channel = supabase
      .channel(`group-messages-${groupId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'egoless_group_messages',
          filter: `group_id=eq.${groupId}`
        },
        () => {
          queryClient.invalidateQueries({ queryKey: ['group-messages', groupId] });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [groupId, queryClient]);

  return useQuery({
    queryKey: ['group-messages', groupId],
    queryFn: async () => {
      if (!groupId) return [];

      const { data, error } = await supabase
        .from('egoless_group_messages')
        .select(`
          *,
          sender:profiles!egoless_group_messages_sender_id_fkey (
            id,
            first_name,
            last_name,
            email
          )
        `)
        .eq('group_id', groupId)
        .order('created_at', { ascending: true });

      if (error) throw error;
      return data as GroupMessage[];
    },
    enabled: !!groupId
  });
};

// Get pinned message
export const usePinnedMessage = (groupId: string | undefined) => {
  return useQuery({
    queryKey: ['pinned-message', groupId],
    queryFn: async () => {
      if (!groupId) return null;

      const { data, error } = await supabase
        .from('egoless_group_messages')
        .select(`
          *,
          sender:profiles!egoless_group_messages_sender_id_fkey (
            id,
            first_name,
            last_name,
            email
          )
        `)
        .eq('group_id', groupId)
        .eq('is_pinned', true)
        .order('created_at', { ascending: false })
        .limit(1)
        .single();

      if (error && error.code !== 'PGRST116') throw error;
      return data as GroupMessage | null;
    },
    enabled: !!groupId
  });
};

// Send message
export const useSendMessage = () => {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async ({ groupId, content }: { groupId: string; content: string }) => {
      if (!user?.id) throw new Error('User not authenticated');

      const { data, error } = await supabase
        .from('egoless_group_messages')
        .insert({
          group_id: groupId,
          sender_id: user.id,
          content
        })
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: (_, { groupId }) => {
      queryClient.invalidateQueries({ queryKey: ['group-messages', groupId] });
    }
  });
};

// Pin/unpin message (tutor only)
export const useTogglePinMessage = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ messageId, isPinned, groupId }: { 
      messageId: string; 
      isPinned: boolean;
      groupId: string;
    }) => {
      // First unpin all messages in the group
      if (isPinned) {
        await supabase
          .from('egoless_group_messages')
          .update({ is_pinned: false })
          .eq('group_id', groupId);
      }

      // Then pin/unpin the target message
      const { data, error } = await supabase
        .from('egoless_group_messages')
        .update({ is_pinned: isPinned })
        .eq('id', messageId)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: (_, { groupId }) => {
      queryClient.invalidateQueries({ queryKey: ['group-messages', groupId] });
      queryClient.invalidateQueries({ queryKey: ['pinned-message', groupId] });
    }
  });
};
