import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { useUserQuizStats, STATUS_CONFIG } from "@/hooks/useQuiz";
import { Trophy, TrendingUp } from "lucide-react";

const UserQuizStatus = () => {
  const { data: stats, isLoading } = useUserQuizStats();

  if (isLoading) {
    return <Skeleton className="h-20 w-full rounded-xl" />;
  }

  // Default status for users who haven't played yet
  const statusKey = stats?.current_status || 'Egoless Junior';
  const statusConfig = STATUS_CONFIG[statusKey as keyof typeof STATUS_CONFIG];
  const totalPoints = stats?.total_points || 0;

  // Calculate progress to next level
  const statusEntries = Object.entries(STATUS_CONFIG);
  const currentStatusIndex = statusEntries.findIndex(([key]) => key === statusKey);
  const nextStatus = statusEntries[currentStatusIndex + 1];
  
  let progressPercent = 100;
  let pointsToNext = 0;
  
  if (nextStatus) {
    const currentMin = statusConfig.minPoints;
    const nextMin = nextStatus[1].minPoints;
    progressPercent = Math.min(100, ((totalPoints - currentMin) / (nextMin - currentMin)) * 100);
    pointsToNext = nextMin - totalPoints;
  }

  return (
    <Card className="border-0 shadow-sm">
      <CardContent className="pt-4">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2">
            <span className="text-xl">{statusConfig.emoji}</span>
            <Badge className={statusConfig.color}>
              {statusKey}
            </Badge>
          </div>
          <div className="flex items-center gap-1 text-sm text-muted-foreground">
            <Trophy className="w-4 h-4" />
            <span className="font-semibold text-foreground">{totalPoints}</span>
            <span>pt</span>
          </div>
        </div>

        {nextStatus && (
          <>
            <Progress value={progressPercent} className="h-1.5 mb-1" />
            <p className="text-xs text-muted-foreground flex items-center gap-1">
              <TrendingUp className="w-3 h-3" />
              {pointsToNext} punti per {nextStatus[0]}
            </p>
          </>
        )}

        {!nextStatus && (
          <p className="text-xs text-muted-foreground">
            Hai raggiunto il livello massimo! 🏆
          </p>
        )}
      </CardContent>
    </Card>
  );
};

export default UserQuizStatus;
