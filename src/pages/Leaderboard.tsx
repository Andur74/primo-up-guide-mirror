import { useState } from "react";
import { useClinicLeaderboard, useGroupLeaderboard } from "@/hooks/useLeaderboard";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { ScrollArea } from "@/components/ui/scroll-area";
import { 
  Trophy, 
  Medal, 
  TrendingUp,
  Building2,
  Users,
  ChevronUp,
  ChevronDown,
  Minus
} from "lucide-react";
import { cn } from "@/lib/utils";

const MONTHS = [
  { number: 2, name: "Feb" },
  { number: 3, name: "Mar" },
  { number: 4, name: "Apr" },
  { number: 5, name: "Mag" },
  { number: 6, name: "Giu" }
];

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
  const [selectedMonth, setSelectedMonth] = useState<number | "cumulative">("cumulative");
  const { data: clinicLeaderboard, isLoading: clinicsLoading } = useClinicLeaderboard();
  const { data: groupLeaderboard, isLoading: groupsLoading } = useGroupLeaderboard();

  const getClinicScoreForMonth = (clinic: typeof clinicLeaderboard[0], month: number) => {
    const monthData = clinic.monthly_scores.find(m => m.month === month);
    return monthData?.score ?? 0;
  };

  const getGroupScoreForMonth = (group: typeof groupLeaderboard[0], month: number) => {
    const monthData = group.monthly_scores.find(m => m.month === month);
    return monthData?.average_score ?? 0;
  };

  const sortedClinics = selectedMonth === "cumulative"
    ? clinicLeaderboard
    : [...(clinicLeaderboard || [])].sort((a, b) => 
        getClinicScoreForMonth(b, selectedMonth) - getClinicScoreForMonth(a, selectedMonth)
      );

  const sortedGroups = selectedMonth === "cumulative"
    ? groupLeaderboard
    : [...(groupLeaderboard || [])].sort((a, b) => 
        getGroupScoreForMonth(b, selectedMonth) - getGroupScoreForMonth(a, selectedMonth)
      );

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="bg-gradient-to-r from-primary to-secondary px-4 py-6 text-primary-foreground">
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <TrendingUp className="w-6 h-6" />
          Classifiche
        </h1>
        <p className="text-sm opacity-90 mt-1">
          Egoless 2026 • Febbraio - Giugno
        </p>
      </div>

      {/* Month Filter */}
      <div className="border-b border-border bg-card px-4 py-3">
        <ScrollArea className="w-full whitespace-nowrap">
          <div className="flex gap-2">
            <Badge
              variant={selectedMonth === "cumulative" ? "default" : "outline"}
              className="cursor-pointer shrink-0"
              onClick={() => setSelectedMonth("cumulative")}
            >
              Cumulato
            </Badge>
            {MONTHS.map(month => (
              <Badge
                key={month.number}
                variant={selectedMonth === month.number ? "default" : "outline"}
                className="cursor-pointer shrink-0"
                onClick={() => setSelectedMonth(month.number)}
              >
                {month.name}
              </Badge>
            ))}
          </div>
        </ScrollArea>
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
              ) : sortedClinics && sortedClinics.length > 0 ? (
                sortedClinics.map((clinic, index) => {
                  const displayScore = selectedMonth === "cumulative"
                    ? clinic.cumulative_score
                    : getClinicScoreForMonth(clinic, selectedMonth);

                  return (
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
                              getScoreColor(displayScore)
                            )}>
                              {displayScore > 0 ? "+" : ""}{displayScore.toFixed(1)}%
                            </p>
                            {selectedMonth === "cumulative" && clinic.monthly_scores.length > 0 && (
                              <p className="text-xs text-muted-foreground">
                                {clinic.monthly_scores.length} mesi
                              </p>
                            )}
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })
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
              ) : sortedGroups && sortedGroups.length > 0 ? (
                sortedGroups.map((group, index) => {
                  const displayScore = selectedMonth === "cumulative"
                    ? group.cumulative_score
                    : getGroupScoreForMonth(group, selectedMonth);

                  return (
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
                              getScoreColor(displayScore)
                            )}>
                              {displayScore > 0 ? "+" : ""}{displayScore.toFixed(1)}%
                            </p>
                            {selectedMonth === "cumulative" && (
                              <p className="text-xs text-muted-foreground">
                                media
                              </p>
                            )}
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })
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
          Score = (Δ% Ticket Medio × 0.70) + (Δ% Accept PV × 0.30)
        </p>
      </div>
    </div>
  );
};

export default Leaderboard;
