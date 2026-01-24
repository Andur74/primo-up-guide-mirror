import { Link } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Progress } from "@/components/ui/progress";
import {
  useUserQuizAttempt,
  useUserQuizStats,
  useQuizLeaderboard,
  Quiz,
  STATUS_CONFIG
} from "@/hooks/useQuiz";
import { useAuth } from "@/contexts/AuthContext";
import { 
  Trophy, 
  Home, 
  TrendingUp, 
  Users, 
  Clock,
  Target,
  Medal
} from "lucide-react";
import { cn } from "@/lib/utils";

interface QuizResultsProps {
  quiz: Quiz;
}

const QuizResults = ({ quiz }: QuizResultsProps) => {
  const { user } = useAuth();
  const { data: attempt, isLoading: attemptLoading } = useUserQuizAttempt(quiz.id);
  const { data: stats, isLoading: statsLoading } = useUserQuizStats();
  const { data: leaderboard, isLoading: leaderboardLoading } = useQuizLeaderboard();

  if (attemptLoading || !attempt) {
    return (
      <div className="p-4 space-y-4">
        <Skeleton className="h-40 w-full" />
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-48 w-full" />
      </div>
    );
  }

  const percentage = Math.round((attempt.score / attempt.max_score) * 100);
  const isGoodScore = percentage >= 70;
  const isPerfect = percentage === 100;

  // Find user's position in leaderboard
  const userPosition = leaderboard?.findIndex(l => l.user_id === user?.id) ?? -1;
  const userRank = userPosition >= 0 ? userPosition + 1 : null;

  // Current status config
  const statusKey = stats?.current_status || 'Egoless Junior';
  const statusConfig = STATUS_CONFIG[statusKey as keyof typeof STATUS_CONFIG];
  
  // Next status calculation
  const nextStatus = Object.entries(STATUS_CONFIG).find(
    ([_, config]) => config.minPoints > (stats?.total_points || 0)
  );
  const pointsToNext = nextStatus ? nextStatus[1].minPoints - (stats?.total_points || 0) : 0;

  const formatTime = (seconds: number | null) => {
    if (!seconds) return '-';
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="min-h-screen bg-background p-4 pb-20">
      {/* Score Card */}
      <Card className={cn(
        "mb-4 overflow-hidden",
        isPerfect && "bg-gradient-to-br from-amber-50 to-amber-100 dark:from-amber-950 dark:to-amber-900",
        isGoodScore && !isPerfect && "bg-gradient-to-br from-accent/10 to-accent/5"
      )}>
        <CardContent className="pt-6 text-center">
          <div className="mb-4">
            {isPerfect ? (
              <div className="text-6xl mb-2">🎉</div>
            ) : isGoodScore ? (
              <div className="text-6xl mb-2">👏</div>
            ) : (
              <div className="text-6xl mb-2">💪</div>
            )}
          </div>
          
          <h2 className="text-4xl font-bold text-foreground mb-1">
            {attempt.score} <span className="text-lg font-normal text-muted-foreground">/ {attempt.max_score}</span>
          </h2>
          <p className="text-muted-foreground mb-4">punti</p>

          <Progress value={percentage} className="h-3 mb-2" />
          <p className="text-sm text-muted-foreground">
            {percentage}% risposte corrette
          </p>

          <div className="flex justify-center gap-4 mt-4 text-sm">
            <div className="flex items-center gap-1 text-muted-foreground">
              <Clock className="w-4 h-4" />
              {formatTime(attempt.time_taken_seconds)}
            </div>
            <div className="flex items-center gap-1 text-muted-foreground">
              <Target className="w-4 h-4" />
              {attempt.score / 10} / 10 corrette
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Status Card */}
      {!statsLoading && stats && (
        <Card className="mb-4">
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-primary" />
              Il tuo Progresso
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <span className="text-2xl">{statusConfig.emoji}</span>
                <Badge className={statusConfig.color}>
                  {stats.current_status}
                </Badge>
              </div>
              <div className="text-right">
                <p className="text-xl font-bold">{stats.total_points}</p>
                <p className="text-xs text-muted-foreground">punti totali</p>
              </div>
            </div>

            {nextStatus && (
              <div className="bg-muted/50 rounded-lg p-3">
                <p className="text-xs text-muted-foreground mb-1">
                  Prossimo livello: {nextStatus[0]} {STATUS_CONFIG[nextStatus[0] as keyof typeof STATUS_CONFIG].emoji}
                </p>
                <Progress 
                  value={((stats.total_points - (STATUS_CONFIG[statusKey as keyof typeof STATUS_CONFIG].minPoints)) / 
                    (nextStatus[1].minPoints - STATUS_CONFIG[statusKey as keyof typeof STATUS_CONFIG].minPoints)) * 100} 
                  className="h-2"
                />
                <p className="text-xs text-muted-foreground mt-1">
                  Mancano {pointsToNext} punti
                </p>
              </div>
            )}

            <p className="text-sm text-muted-foreground mt-3">
              Quiz completati questo mese: {stats.quizzes_completed}
            </p>
          </CardContent>
        </Card>
      )}

      {/* Mini Leaderboard */}
      {!leaderboardLoading && leaderboard && leaderboard.length > 0 && (
        <Card className="mb-4">
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              <Users className="w-4 h-4 text-secondary" />
              Classifica Mensile
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {leaderboard.slice(0, 5).map((entry: any, idx) => {
                const isCurrentUser = entry.user_id === user?.id;
                const profile = entry.profiles;
                
                return (
                  <div
                    key={entry.id}
                    className={cn(
                      "flex items-center justify-between p-2 rounded-lg",
                      isCurrentUser && "bg-primary/10"
                    )}
                  >
                    <div className="flex items-center gap-2">
                      <span className="w-6 text-center font-bold">
                        {idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : `#${idx + 1}`}
                      </span>
                      <span className={cn("text-sm", isCurrentUser && "font-semibold")}>
                        {profile ? `${profile.first_name} ${profile.last_name}` : 'Utente'}
                        {isCurrentUser && ' (Tu)'}
                      </span>
                    </div>
                    <span className="font-semibold">{entry.total_points} pt</span>
                  </div>
                );
              })}
            </div>

            {userRank && userRank > 5 && (
              <div className="mt-2 pt-2 border-t flex items-center justify-between text-sm">
                <span className="text-muted-foreground">La tua posizione</span>
                <Badge variant="secondary">#{userRank}</Badge>
              </div>
            )}

            <Button asChild variant="outline" className="w-full mt-3">
              <Link to="/leaderboard">
                <Trophy className="w-4 h-4 mr-2" />
                Vedi classifica completa
              </Link>
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Action Button */}
      <Button asChild className="w-full">
        <Link to="/">
          <Home className="w-4 h-4 mr-2" />
          Torna alla Home
        </Link>
      </Button>
    </div>
  );
};

export default QuizResults;
