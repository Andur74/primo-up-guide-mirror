import { useClinicLeaderboard, useGroupLeaderboard } from "@/hooks/useLeaderboard";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { ScrollArea } from "@/components/ui/scroll-area";
import { 
  Trophy, 
  Medal, 
  TrendingUp,
  Building2,
  Users
} from "lucide-react";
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

const getScoreColor = (score: number) => {
  if (score > 10) return "text-success";
  if (score > 0) return "text-primary";
  if (score < -10) return "text-destructive";
  if (score < 0) return "text-warning";
  return "text-muted-foreground";
};

const Leaderboard = () => {
  const { data: clinicLeaderboard, isLoading: clinicsLoading } = useClinicLeaderboard();
  const { data: groupLeaderboard, isLoading: groupsLoading } = useGroupLeaderboard();

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="bg-gradient-to-r from-primary to-secondary px-4 py-6 text-primary-foreground">
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <TrendingUp className="w-6 h-6" />
          Classifiche
        </h1>
        <p className="text-sm opacity-90 mt-1">
          Egoless 2026 • Score basato su media KPI
        </p>
      </div>

      {/* Tabs Content */}
      <Tabs defaultValue="clinics" className="flex-1 flex flex-col">
        <TabsList className="w-full justify-start border-b rounded-none bg-transparent p-0">
          <TabsTrigger 
            value="clinics" 
            className="flex-1 rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent"
          >
            <Building2 className="w-4 h-4 mr-2" />
            Cliniche
          </TabsTrigger>
          <TabsTrigger 
            value="groups"
            className="flex-1 rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent"
          >
            <Users className="w-4 h-4 mr-2" />
            Gruppi
          </TabsTrigger>
        </TabsList>

        {/* Clinics Tab */}
        <TabsContent value="clinics" className="flex-1 m-0">
          <ScrollArea className="h-full">
            <div className="p-4 space-y-2">
              {clinicsLoading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <Skeleton key={i} className="h-20 w-full" />
                ))
              ) : clinicLeaderboard && clinicLeaderboard.length > 0 ? (
                clinicLeaderboard.map((clinic, index) => (
                  <Card 
                    key={clinic.clinic_id} 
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
                        <div className="flex-1 min-w-0">
                          <p className="font-medium text-foreground truncate">
                            {clinic.clinic_name}
                          </p>
                          <div className="flex items-center gap-2 text-xs text-muted-foreground">
                            {clinic.area && <span>{clinic.area}</span>}
                            {clinic.group_name && (
                              <>
                                <span>•</span>
                                <span>{clinic.group_name}</span>
                              </>
                            )}
                          </div>
                        </div>
                        <div className="text-right">
                          <p className={cn(
                            "text-lg font-bold",
                            getScoreColor(clinic.score)
                          )}>
                            {clinic.score > 0 ? "+" : ""}{clinic.score.toFixed(1)}%
                          </p>
                          {clinic.months_count > 0 && (
                            <p className="text-xs text-muted-foreground">
                              media {clinic.months_count} {clinic.months_count === 1 ? 'mese' : 'mesi'}
                            </p>
                          )}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))
              ) : (
                <div className="text-center py-12">
                  <Building2 className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                  <p className="text-muted-foreground">Nessun dato disponibile</p>
                </div>
              )}
            </div>
          </ScrollArea>
        </TabsContent>

        {/* Groups Tab */}
        <TabsContent value="groups" className="flex-1 m-0">
          <ScrollArea className="h-full">
            <div className="p-4 space-y-2">
              {groupsLoading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <Skeleton key={i} className="h-20 w-full" />
                ))
              ) : groupLeaderboard && groupLeaderboard.length > 0 ? (
                groupLeaderboard.map((group, index) => (
                  <Card 
                    key={group.group_id}
                    className={cn(
                      "transition-all",
                      index < 3 && "border-secondary/30 bg-secondary/5"
                    )}
                  >
                    <CardContent className="py-3 px-4">
                      <div className="flex items-center gap-3">
                        <div className="w-8 flex justify-center">
                          {getRankIcon(index + 1)}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-medium text-foreground truncate">
                            {group.group_name}
                          </p>
                          <div className="flex items-center gap-2 text-xs text-muted-foreground">
                            <span>{group.clinics_count} cliniche</span>
                            {group.tutor_name && (
                              <>
                                <span>•</span>
                                <span>Tutor: {group.tutor_name}</span>
                              </>
                            )}
                          </div>
                        </div>
                        <div className="text-right">
                          <p className={cn(
                            "text-lg font-bold",
                            getScoreColor(group.score)
                          )}>
                            {group.score > 0 ? "+" : ""}{group.score.toFixed(1)}%
                          </p>
                          <p className="text-xs text-muted-foreground">
                            media gruppo
                          </p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))
              ) : (
                <div className="text-center py-12">
                  <Users className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                  <p className="text-muted-foreground">Nessun gruppo disponibile</p>
                </div>
              )}
            </div>
          </ScrollArea>
        </TabsContent>
      </Tabs>

      {/* Legend */}
      <div className="border-t border-border bg-muted/30 px-4 py-3">
        <p className="text-xs text-muted-foreground text-center">
          Score = (Δ% Media Ticket × 0.70) + (Δ% Media Accept × 0.30)
        </p>
      </div>
    </div>
  );
};

export default Leaderboard;