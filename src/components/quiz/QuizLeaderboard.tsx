import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { useQuizLeaderboard, STATUS_CONFIG } from "@/hooks/useQuiz";
import { useAuth } from "@/contexts/AuthContext";
import { Trophy, Medal, Award, Brain } from "lucide-react";
import { cn } from "@/lib/utils";

interface QuizLeaderboardProps {
  compact?: boolean; // For home page - shows top 10
  showTitle?: boolean;
}

const QuizLeaderboard = ({ compact = false, showTitle = true }: QuizLeaderboardProps) => {
  const { user } = useAuth();
  const { data: leaderboard, isLoading } = useQuizLeaderboard();

  if (isLoading) {
    return (
      <Card className="border-0 shadow-sm">
        {showTitle && (
          <CardHeader className="pb-2">
            <Skeleton className="h-6 w-40" />
          </CardHeader>
        )}
        <CardContent className={compact ? "pt-2" : ""}>
          <div className="space-y-2">
            {[1, 2, 3, 4, 5].map(i => (
              <Skeleton key={i} className="h-12 w-full" />
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  const displayLeaderboard = compact 
    ? (leaderboard || []).slice(0, 10) 
    : leaderboard || [];

  if (displayLeaderboard.length === 0) {
    return (
      <Card className="border-0 shadow-sm">
        {showTitle && (
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              <Brain className="w-5 h-5 text-primary" />
              Classifica Quiz Mensile
            </CardTitle>
          </CardHeader>
        )}
        <CardContent className={compact ? "pt-2" : ""}>
          <div className="text-center py-8 text-muted-foreground">
            <Brain className="w-12 h-12 mx-auto mb-3 opacity-50" />
            <p className="text-sm">Nessun partecipante questo mese</p>
            <p className="text-xs mt-1">Completa i quiz per apparire in classifica!</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  const getRankIcon = (rank: number) => {
    switch (rank) {
      case 1:
        return <Trophy className="w-5 h-5 text-yellow-500" />;
      case 2:
        return <Medal className="w-5 h-5 text-gray-400" />;
      case 3:
        return <Award className="w-5 h-5 text-amber-600" />;
      default:
        return (
          <span className="w-5 h-5 flex items-center justify-center text-sm font-medium text-muted-foreground">
            {rank}
          </span>
        );
    }
  };

  const getInitials = (firstName?: string | null, lastName?: string | null) => {
    const f = firstName?.charAt(0) || '';
    const l = lastName?.charAt(0) || '';
    return (f + l).toUpperCase() || '?';
  };

  return (
    <Card className="border-0 shadow-sm">
      {showTitle && (
        <CardHeader className="py-2 px-4">
          <CardTitle className="text-sm flex items-center gap-2">
            <Brain className="w-4 h-4 text-primary" />
            Classifica Quiz
          </CardTitle>
        </CardHeader>
      )}
      <CardContent className={cn("px-3", compact ? "pt-1 pb-3" : "")}>
        <div className="space-y-0.5">
          {displayLeaderboard.map((entry, index) => {
            const rank = index + 1;
            const isCurrentUser = entry.user_id === user?.id;
            const profile = entry.profiles as { first_name?: string; last_name?: string; email?: string } | null;

            return (
              <div
                key={entry.id}
                className={cn(
                  "flex items-center gap-2 py-1.5 px-2 rounded-md transition-colors",
                  isCurrentUser && "bg-primary/10 border border-primary/20",
                  rank <= 3 && !isCurrentUser && "bg-muted/50"
                )}
              >
                {/* Rank */}
                <div className="w-5 flex justify-center shrink-0">
                  {rank <= 3 ? (
                    rank === 1 ? <Trophy className="w-3.5 h-3.5 text-yellow-500" /> :
                    rank === 2 ? <Medal className="w-3.5 h-3.5 text-gray-400" /> :
                    <Award className="w-3.5 h-3.5 text-amber-600" />
                  ) : (
                    <span className="text-xs font-medium text-muted-foreground">{rank}</span>
                  )}
                </div>

                {/* Avatar - smaller */}
                <Avatar className="w-6 h-6">
                  <AvatarFallback className={cn(
                    "text-[10px]",
                    rank === 1 && "bg-yellow-100 text-yellow-700",
                    rank === 2 && "bg-gray-100 text-gray-700",
                    rank === 3 && "bg-amber-100 text-amber-700"
                  )}>
                    {getInitials(profile?.first_name, profile?.last_name)}
                  </AvatarFallback>
                </Avatar>

                {/* Name */}
                <div className="flex-1 min-w-0">
                  <p className={cn(
                    "text-xs font-medium truncate",
                    isCurrentUser && "text-primary"
                  )}>
                    {profile?.first_name || 'Utente'} {profile?.last_name?.charAt(0) || ''}.
                    {isCurrentUser && <span className="text-[10px] ml-1">(tu)</span>}
                  </p>
                </div>

                {/* Points */}
                <div className="text-right shrink-0">
                  <span className={cn(
                    "text-xs font-bold",
                    rank === 1 && "text-yellow-600",
                    rank === 2 && "text-gray-600",
                    rank === 3 && "text-amber-600",
                    rank > 3 && "text-foreground"
                  )}>
                    {entry.total_points || 0}
                  </span>
                  <span className="text-[10px] text-muted-foreground ml-0.5">pt</span>
                </div>
              </div>
            );
          })}
        </div>

        {/* User position indicator if not in top displayed */}
        {compact && leaderboard && leaderboard.length > 10 && (
          (() => {
            const userIndex = leaderboard.findIndex(e => e.user_id === user?.id);
            if (userIndex >= 10) {
              const userEntry = leaderboard[userIndex];
              const profile = userEntry?.profiles as { first_name?: string; last_name?: string } | null;
              return (
                <div className="mt-3 pt-3 border-t border-border">
                  <div className="flex items-center gap-3 p-2 bg-primary/10 rounded-lg border border-primary/20">
                    <div className="w-6 flex justify-center">
                      <span className="text-sm font-medium text-primary">
                        {userIndex + 1}
                      </span>
                    </div>
                    <Avatar className="w-8 h-8">
                      <AvatarFallback className="text-xs bg-primary/20 text-primary">
                        {getInitials(profile?.first_name, profile?.last_name)}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-primary truncate">
                        {profile?.first_name} {profile?.last_name} (tu)
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-bold text-primary">{userEntry?.total_points || 0}</p>
                      <p className="text-xs text-muted-foreground">pt</p>
                    </div>
                  </div>
                </div>
              );
            }
            return null;
          })()
        )}
      </CardContent>
    </Card>
  );
};

export default QuizLeaderboard;
