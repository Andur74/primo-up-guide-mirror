import { Link } from "react-router-dom";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { useUserWalletSummary } from "@/hooks/useUserWalletSummary";
import { useDailyStreak } from "@/hooks/useDailyStreak";
import { STATUS_CONFIG } from "@/hooks/useQuiz";
import { Wallet, TrendingUp, ChevronRight, Flame, Brain, Gamepad2, Trophy } from "lucide-react";
import { cn } from "@/lib/utils";

const WalletWidget = () => {
  const { data: wallet, isLoading } = useUserWalletSummary();
  const { data: streak } = useDailyStreak();

  if (isLoading) {
    return <Skeleton className="h-32 w-full rounded-xl" />;
  }

  if (!wallet) {
    return null;
  }

  const statusConfig = STATUS_CONFIG[wallet.currentStatus];

  return (
    <Card className="overflow-hidden border-0 bg-gradient-to-br from-primary/10 via-accent/5 to-secondary/10 shadow-sm">
      <CardContent className="p-4">
        {/* Header Row: Balance + Status + Streak */}
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center">
              <Wallet className="w-5 h-5 text-primary" />
            </div>
            <div>
              <p className="text-[10px] text-muted-foreground uppercase tracking-wider">Bilancio Punti</p>
              <p className="text-2xl font-bold text-foreground">
                {wallet.totalBalance} <span className="text-sm font-normal text-muted-foreground">pt</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Daily Streak inline */}
            {streak && streak.current_streak > 0 && (
              <div className="flex items-center gap-1 px-2 py-1 bg-orange-100 rounded-full">
                <Flame className="w-3.5 h-3.5 text-orange-500" />
                <span className="text-xs font-bold text-orange-600">{streak.current_streak}</span>
              </div>
            )}
            <Badge className={cn("text-xs", statusConfig.color)}>
              {statusConfig.emoji} {wallet.currentStatus.replace('Egoless ', '')}
            </Badge>
          </div>
        </div>

        {/* Motivational message */}
        <div className="bg-gradient-to-r from-amber-50 to-yellow-50 dark:from-amber-950/30 dark:to-yellow-950/30 rounded-lg p-2.5 mb-3 border border-amber-200/50">
          <div className="flex items-center gap-2">
            <Trophy className="w-4 h-4 text-amber-500 flex-shrink-0" />
            <p className="text-xs text-amber-800 dark:text-amber-200">
              <span className="font-semibold">Diventa Egoless Master!</span> Accumula punti con Quiz e Simulator AI
            </p>
          </div>
        </div>

        {/* Progress to next level */}
        {wallet.nextStatus && (
          <div className="space-y-1.5 mb-3">
            <div className="flex items-center justify-between text-[10px] text-muted-foreground">
              <span className="flex items-center gap-1">
                <TrendingUp className="w-3 h-3" />
                Prossimo: {wallet.nextStatus.replace('Egoless ', '')}
              </span>
              <span>{wallet.pointsToNextLevel} pt mancanti</span>
            </div>
            <Progress value={wallet.progressToNextLevel} className="h-2" />
          </div>
        )}

        {/* Points breakdown */}
        <div className="flex items-center justify-between pt-3 border-t border-border/50">
          <div className="flex gap-3 text-[10px] text-muted-foreground">
            <span className="flex items-center gap-1">
              <Brain className="w-3 h-3 text-purple-500" />
              Quiz: {wallet.quizPoints} pt
            </span>
            <span className="flex items-center gap-1">
              <Gamepad2 className="w-3 h-3 text-green-500" />
              Simulator: {wallet.simulatorPoints} pt
            </span>
          </div>
          <Link 
            to="/group?tab=performance&subtab=quiz" 
            className="text-xs text-primary flex items-center gap-0.5 hover:underline"
          >
            Classifica <ChevronRight className="w-3 h-3" />
          </Link>
        </div>
      </CardContent>
    </Card>
  );
};

export default WalletWidget;
