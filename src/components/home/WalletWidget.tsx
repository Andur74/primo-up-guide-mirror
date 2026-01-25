import { Link } from "react-router-dom";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { useUserWalletSummary } from "@/hooks/useUserWalletSummary";
import { STATUS_CONFIG } from "@/hooks/useQuiz";
import { Wallet, TrendingUp, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

const WalletWidget = () => {
  const { data: wallet, isLoading } = useUserWalletSummary();

  if (isLoading) {
    return <Skeleton className="h-24 w-full rounded-xl" />;
  }

  if (!wallet) {
    return null;
  }

  const statusConfig = STATUS_CONFIG[wallet.currentStatus];

  return (
    <Card className="overflow-hidden border-0 bg-gradient-to-br from-primary/10 via-accent/5 to-secondary/10 shadow-sm">
      <CardContent className="p-4">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center">
              <Wallet className="w-4 h-4 text-primary" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Il tuo bilancio</p>
              <p className="text-xl font-bold text-foreground">
                {wallet.totalBalance} <span className="text-sm font-normal text-muted-foreground">pt</span>
              </p>
            </div>
          </div>

          <Badge className={cn("text-xs", statusConfig.color)}>
            {statusConfig.emoji} {wallet.currentStatus.replace('Egoless ', '')}
          </Badge>
        </div>

        {/* Progress to next level */}
        {wallet.nextStatus && (
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[10px] text-muted-foreground">
              <span className="flex items-center gap-1">
                <TrendingUp className="w-3 h-3" />
                Prossimo: {wallet.nextStatus.replace('Egoless ', '')}
              </span>
              <span>{wallet.pointsToNextLevel} pt mancanti</span>
            </div>
            <Progress value={wallet.progressToNextLevel} className="h-1.5" />
          </div>
        )}

        {/* Quick stats */}
        <div className="flex items-center justify-between mt-3 pt-3 border-t border-border/50">
          <div className="flex gap-4 text-[10px] text-muted-foreground">
            <span>🧠 Quiz: {wallet.quizPoints} pt</span>
            {wallet.simulatorEarnings > 0 && (
              <span>🎮 Simulator: €{wallet.simulatorEarnings}</span>
            )}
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
