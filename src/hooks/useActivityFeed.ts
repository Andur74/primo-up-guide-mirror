import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";

interface ActivityEvent {
  id: string;
  user_id: string | null;
  event_type: string;
  event_data: {
    user_name?: string;
    score?: number;
    max_score?: number;
    quiz_title?: string;
    outcome?: string;
    [key: string]: unknown;
  };
  visibility: string;
  created_at: string;
}

export const useActivityFeed = (limit: number = 10) => {
  const queryClient = useQueryClient();

  // Set up realtime subscription
  useEffect(() => {
    const channel = supabase
      .channel('activity-feed-changes')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'user_activity_feed'
        },
        () => {
          queryClient.invalidateQueries({ queryKey: ['activity-feed'] });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [queryClient]);

  return useQuery({
    queryKey: ['activity-feed', limit],
    queryFn: async (): Promise<ActivityEvent[]> => {
      const { data, error } = await supabase
        .from('user_activity_feed')
        .select('*')
        .eq('visibility', 'company')
        .order('created_at', { ascending: false })
        .limit(limit);

      if (error) throw error;
      return (data || []) as ActivityEvent[];
    },
  });
};
