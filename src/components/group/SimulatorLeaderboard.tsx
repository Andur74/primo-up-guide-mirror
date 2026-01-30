import { useGlobalSimulatorLeaderboard } from "@/hooks/useSimulator";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Trophy, Medal, Wallet, Gamepad2 } from "lucide-react";
import { cn } from "@/lib/utils";

const getRankIcon = (rank: number) => {
  switch (rank) {
    case 1:
      return <Trophy className="w-5 h-5 text-yellow-500" />;
    case 2:
      return <Medal className="w-5 h-5 text-gray-400" />;
    case 3:
      return <Medal className="w-5 h-5 text-amber-600" />;
    default:
      return <span className="text-sm font-bold text-muted-foreground w-5 text-center">{rank}</span>;
  }
};

const getInitials = (firstName?: string | null, lastName?: string | null) => {
  const first = firstName?.charAt(0) || '';
  const last = lastName?.charAt(0) || '';
  return (first + last).toUpperCase() || '?';
};

interface SimulatorLeaderboardProps {
  showTitle?: boolean;
}

const SimulatorLeaderboard = ({ showTitle = true }: SimulatorLeaderboardProps) => {
  const { data: leaderboard, isLoading } = useGlobalSimulatorLeaderboard();

  return (
    <div className="flex flex-col h-full">
      {showTitle && (
        <div className="flex items-center gap-2 mb-4">
          <Gamepad2 className="w-5 h-5 text-primary" />
          <h2 className="text-lg font-semibold">Classifica Simulator</h2>
        </div>
      )}

      <ScrollArea className="flex-1">
        <div className="space-y-2">
          {isLoading ? (
            Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className="h-20 w-full" />
            ))
          ) : leaderboard && leaderboard.length > 0 ? (
            leaderboard.map((entry, index) => (
              <Card 
                key={entry.user_id}
                className={cn(
                  "transition-all",
                  index < 3 && "border-primary/30 bg-primary/5"
                )}
              >
                <CardContent className="py-3 px-4">
                  <div className="flex items-center gap-3">
                    <div className="w-8 flex justify-center">
                      {getRankIcon(index + 1)}
                    </div>
                    <Avatar className="w-10 h-10">
                      <AvatarFallback className="bg-primary/10 text-primary text-sm">
                        {getInitials(entry.user?.first_name, entry.user?.last_name)}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-foreground truncate">
                        {entry.user?.first_name} {entry.user?.last_name}
                      </p>
                      <div className="flex items-center gap-3 text-xs text-muted-foreground">
                        <span>{entry.attempts_used || 0} tentativi</span>
                        <span className="text-success">{entry.ok_count || 0} OK</span>
                        <span className="text-destructive">{entry.ko_count || 0} KO</span>
                      </div>
                    </div>
                    <div className="text-right flex items-center gap-2">
                      <Wallet className="w-4 h-4 text-success" />
                      <p className="text-lg font-bold text-success">
                        {entry.total_amount?.toFixed(0) || 0} pt
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))
          ) : (
            <div className="text-center py-12">
              <Gamepad2 className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
              <p className="text-muted-foreground">Nessun partecipante ancora</p>
              <p className="text-xs text-muted-foreground mt-1">
                La classifica mostrerà i risultati dei contest del Simulator
              </p>
            </div>
          )}
        </div>
      </ScrollArea>
    </div>
  );
};

export default SimulatorLeaderboard;
