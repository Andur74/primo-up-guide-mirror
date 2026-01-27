import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { STATUS_CONFIG } from "@/hooks/useQuiz";

interface WalletSummary {
  quizPoints: number;
  simulatorPoints: number;
  simulatorEarnings: number;
  totalBalance: number;
  currentStatus: keyof typeof STATUS_CONFIG;
  quizzesCompleted: number;
  progressToNextLevel: number;
  nextStatus: keyof typeof STATUS_CONFIG | null;
  pointsToNextLevel: number;
}

// New balanced thresholds
const STATUS_THRESHOLDS: { status: keyof typeof STATUS_CONFIG; minPoints: number }[] = [
  { status: 'Egoless Junior', minPoints: 0 },
  { status: 'Egoless Rising', minPoints: 150 },
  { status: 'Egoless Pro', minPoints: 400 },
  { status: 'Egoless Master', minPoints: 700 },
];

export const useUserWalletSummary = () => {
  const { user } = useAuth();
  const currentMonth = new Date().getMonth() + 1;
  const currentYear = 2026;

  return useQuery({
    queryKey: ['user-wallet-summary', user?.id, currentMonth, currentYear],
    queryFn: async (): Promise<WalletSummary> => {
      if (!user?.id) {
        throw new Error('User not authenticated');
      }

      // Fetch quiz stats (now includes simulator_points)
      const { data: quizStats } = await supabase
        .from('egoless_user_quiz_stats')
        .select('total_points, quizzes_completed, current_status, simulator_points')
        .eq('user_id', user.id)
        .eq('month_number', currentMonth)
        .eq('year', currentYear)
        .maybeSingle();

      // Fetch active simulator contest and wallet for earnings (€)
      const { data: activeContest } = await supabase
        .from('egoless_simulator_contests')
        .select('id')
        .eq('status', 'active')
        .maybeSingle();

      let simulatorEarnings = 0;
      if (activeContest) {
        const { data: wallet } = await supabase
          .from('egoless_simulator_wallets')
          .select('total_amount')
          .eq('user_id', user.id)
          .eq('contest_id', activeContest.id)
          .maybeSingle();
        
        simulatorEarnings = wallet?.total_amount || 0;
      }

      const simulatorPoints = (quizStats as any)?.simulator_points || 0;
      const quizPoints = (quizStats?.total_points || 0) - simulatorPoints; // Quiz points only
      const totalBalance = quizStats?.total_points || 0; // Total includes both
      const quizzesCompleted = quizStats?.quizzes_completed || 0;
      
      // Calculate status based on total points with new thresholds
      let currentStatus: keyof typeof STATUS_CONFIG = 'Egoless Junior';
      for (const threshold of STATUS_THRESHOLDS) {
        if (totalBalance >= threshold.minPoints) {
          currentStatus = threshold.status;
        }
      }

      // Calculate progress to next level
      const currentThresholdIndex = STATUS_THRESHOLDS.findIndex(t => t.status === currentStatus);
      const nextThreshold = STATUS_THRESHOLDS[currentThresholdIndex + 1];
      
      let progressToNextLevel = 100;
      let pointsToNextLevel = 0;
      let nextStatus: keyof typeof STATUS_CONFIG | null = null;

      if (nextThreshold) {
        const currentMin = STATUS_THRESHOLDS[currentThresholdIndex].minPoints;
        const nextMin = nextThreshold.minPoints;
        const pointsInCurrentLevel = totalBalance - currentMin;
        const pointsNeededForLevel = nextMin - currentMin;
        progressToNextLevel = Math.min(100, (pointsInCurrentLevel / pointsNeededForLevel) * 100);
        pointsToNextLevel = nextMin - totalBalance;
        nextStatus = nextThreshold.status;
      }

      return {
        quizPoints,
        simulatorPoints,
        simulatorEarnings,
        totalBalance,
        currentStatus,
        quizzesCompleted,
        progressToNextLevel,
        nextStatus,
        pointsToNextLevel
      };
    },
    enabled: !!user?.id,
  });
};
