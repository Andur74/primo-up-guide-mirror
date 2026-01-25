import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

interface DailyStreak {
  current_streak: number;
  longest_streak: number;
  last_activity_date: string | null;
  streak_started_at: string | null;
}

export const useDailyStreak = () => {
  const { user } = useAuth();

  return useQuery({
    queryKey: ['daily-streak', user?.id],
    queryFn: async (): Promise<DailyStreak | null> => {
      if (!user?.id) return null;

      const { data, error } = await supabase
        .from('user_daily_streaks')
        .select('current_streak, longest_streak, last_activity_date, streak_started_at')
        .eq('user_id', user.id)
        .maybeSingle();

      if (error) throw error;
      return data;
    },
    enabled: !!user?.id,
  });
};

export const useUpdateStreak = () => {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async () => {
      if (!user?.id) throw new Error('User not authenticated');

      // Call the database function to update streak
      const { error } = await supabase.rpc('update_user_streak', {
        p_user_id: user.id
      });

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['daily-streak'] });
    },
  });
};
