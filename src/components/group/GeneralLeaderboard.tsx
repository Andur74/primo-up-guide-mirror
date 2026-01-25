import { useClinicLeaderboard, useGroupLeaderboard } from "@/hooks/useLeaderboard";
import { useActiveContest, useContestLeaderboard } from "@/hooks/useSimulator";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { 
  Trophy, 
  Medal, 
  Building2,
  Users,
  Gamepad2,
  Wallet
} from "lucide-react";
import { cn } from "@/lib/utils";
import KpiDataNote from "@/components/kpi/KpiDataNote";
import CompanyKpiBanner from "@/components/kpi/CompanyKpiBanner";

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

const getInitials = (firstName?: string | null, lastName?: string | null) => {
  const first = firstName?.charAt(0) || '';
  const last = lastName?.charAt(0) || '';
  return (first + last).toUpperCase() || '?';
};

const GeneralLeaderboard = () => {
  const { data: clinicLeaderboard, isLoading: clinicsLoading } = useClinicLeaderboard();
  const { data: groupLeaderboard, isLoading: groupsLoading } = useGroupLeaderboard();
  const { data: activeContest } = useActiveContest();
  const { data: simulatorLeaderboard, isLoading: simulatorLoading } = useContestLeaderboard(activeContest?.id);

  return (
    <div className="flex flex-col h-full">
      <div className="px-4 pt-4">
        <CompanyKpiBanner compact className="mb-3" />
      </div>
      <KpiDataNote />
      
      <Tabs defaultValue="clinics" className="flex-1 flex flex-col">
        <TabsList className="w-full justify-start border-b rounded-none bg-transparent p-0 mx-4">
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
          <TabsTrigger 
            value="simulator"
            className="flex-1 rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent"
          >
            <Gamepad2 className="w-4 h-4 mr-2" />
            Simulator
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
                              {clinic.months_count} {clinic.months_count === 1 ? 'mese' : 'mesi'}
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

        {/* Simulator Tab */}
        <TabsContent value="simulator" className="flex-1 m-0">
          <ScrollArea className="h-full">
            <div className="p-4 space-y-2">
              {!activeContest ? (
                <div className="text-center py-12">
                  <Gamepad2 className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                  <p className="text-muted-foreground">Nessun contest attivo</p>
                  <p className="text-xs text-muted-foreground mt-1">
                    La classifica sarà visibile quando un contest è in corso
                  </p>
                </div>
              ) : simulatorLoading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <Skeleton key={i} className="h-20 w-full" />
                ))
              ) : simulatorLeaderboard && simulatorLeaderboard.length > 0 ? (
                simulatorLeaderboard.map((entry, index) => (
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
                        <Avatar className="h-10 w-10">
                          <AvatarFallback className="bg-primary/10 text-primary text-sm">
                            {getInitials(entry.user?.first_name, entry.user?.last_name)}
                          </AvatarFallback>
                        </Avatar>
                        <div className="flex-1 min-w-0">
                          <p className="font-medium text-foreground truncate">
                            {entry.user?.first_name} {entry.user?.last_name}
                          </p>
                          <div className="flex items-center gap-2 text-xs text-muted-foreground">
                            <span>{entry.attempts_used || 0} tentativi</span>
                          </div>
                        </div>
                        <div className="text-right flex items-center gap-2">
                          <Wallet className="w-4 h-4 text-success" />
                          <p className="text-lg font-bold text-success">
                            €{entry.total_amount?.toFixed(0) || 0}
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
                    Completa una simulazione contest per entrare in classifica!
                  </p>
                </div>
              )}
            </div>
          </ScrollArea>
        </TabsContent>
      </Tabs>

      {/* Legend */}
      <div className="border-t border-border bg-muted/30 px-4 py-3">
        <p className="text-xs text-muted-foreground text-center">
          Score = (Δ% Ticket Ftt × 0.70) + (Δ% Accept PV × 0.30)
        </p>
      </div>
    </div>
  );
};

export default GeneralLeaderboard;
