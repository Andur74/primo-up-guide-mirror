import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  TrendingUp,
  TrendingDown,
  Minus,
  Trophy,
  Medal,
  Award,
  Info,
  Building2,
  Users,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useWeeklyLeaderboard } from "@/hooks/useWeeklyKpi";
import { useAuth } from "@/contexts/AuthContext";
import { useUserClinics } from "@/hooks/useUserClinics";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

const MONTHS = [
  "Gennaio", "Febbraio", "Marzo", "Aprile", "Maggio", "Giugno",
  "Luglio", "Agosto", "Settembre", "Ottobre", "Novembre", "Dicembre"
];

// Get user's group ID hook
const useUserGroupId = () => {
  const { user } = useAuth();
  const { userClinicAssociations } = useUserClinics();
  const primaryClinicId = userClinicAssociations?.[0]?.clinic_id;

  return useQuery({
    queryKey: ['user-group-for-trend', primaryClinicId],
    queryFn: async () => {
      if (!primaryClinicId) return null;
      const { data, error } = await supabase
        .from('egoless_group_clinics')
        .select('group_id')
        .eq('clinic_id', primaryClinicId)
        .single();
      if (error) return null;
      return data?.group_id;
    },
    enabled: !!primaryClinicId
  });
};

// Get group clinics
const useGroupClinics = (groupId: string | null) => {
  return useQuery({
    queryKey: ['group-clinics-for-trend', groupId],
    queryFn: async () => {
      if (!groupId) return [];
      const { data, error } = await supabase
        .from('egoless_group_clinics')
        .select('clinic_id')
        .eq('group_id', groupId);
      if (error) return [];
      return data?.map(d => d.clinic_id) || [];
    },
    enabled: !!groupId
  });
};

const WeeklyTrendLeaderboard = () => {
  const currentYear = new Date().getFullYear();
  const currentMonth = new Date().getMonth() + 1;
  
  const { user } = useAuth();
  const { userClinicAssociations } = useUserClinics();
  const userClinicId = userClinicAssociations?.[0]?.clinic_id;

  // Get user's group and clinics in their group
  const { data: userGroupId } = useUserGroupId();
  const { data: groupClinicIds } = useGroupClinics(userGroupId || null);

  const { data: leaderboard, isLoading } = useWeeklyLeaderboard(currentYear, currentMonth);

  // Filter leaderboard for group
  const groupLeaderboard = leaderboard?.filter(c => 
    groupClinicIds?.includes(c.clinic_id)
  ) || [];

  const formatDelta = (delta: number | null) => {
    if (delta === null) return <span className="text-muted-foreground">—</span>;
    const isPositive = delta > 0;
    const isNegative = delta < 0;
    return (
      <span className={cn(
        "flex items-center gap-0.5 font-medium text-xs",
        isPositive && "text-success",
        isNegative && "text-destructive",
        !isPositive && !isNegative && "text-muted-foreground"
      )}>
        {isPositive && <TrendingUp className="w-3 h-3" />}
        {isNegative && <TrendingDown className="w-3 h-3" />}
        {!isPositive && !isNegative && <Minus className="w-3 h-3" />}
        {isPositive ? '+' : ''}{delta.toFixed(1)}%
      </span>
    );
  };

  const getRankIcon = (rank: number) => {
    switch (rank) {
      case 1:
        return <Trophy className="w-4 h-4 text-yellow-500" />;
      case 2:
        return <Medal className="w-4 h-4 text-gray-400" />;
      case 3:
        return <Award className="w-4 h-4 text-amber-600" />;
      default:
        return <span className="text-xs font-medium text-muted-foreground">{rank}</span>;
    }
  };

  const getTrendBadge = (score: number | undefined) => {
    if (score === undefined) return null;
    if (score > 5) {
      return <Badge className="text-[10px] bg-success/10 text-success border-success/30">↑</Badge>;
    }
    if (score >= -2) {
      return <Badge variant="outline" className="text-[10px]">→</Badge>;
    }
    return <Badge variant="outline" className="text-[10px] bg-warning/10 text-warning border-warning/30">↓</Badge>;
  };

  const renderLeaderboardList = (data: typeof leaderboard, showEmpty: string) => {
    if (!data || data.length === 0) {
      return (
        <div className="text-center py-8 text-muted-foreground">
          <TrendingUp className="w-10 h-10 mx-auto mb-3 opacity-50" />
          <p className="text-sm">{showEmpty}</p>
          <p className="text-xs mt-1">I dati saranno disponibili dopo il primo import settimanale</p>
        </div>
      );
    }

    return (
      <ScrollArea className="h-[400px]">
        <div className="space-y-1">
          {data.map((clinic, index) => {
            const isCurrentUser = clinic.clinic_id === userClinicId;
            const rank = index + 1;
            
            return (
              <div
                key={clinic.id}
                className={cn(
                  "flex items-center gap-2 py-2 px-3 rounded-md transition-colors",
                  isCurrentUser && "bg-primary/10 border border-primary/20",
                  rank <= 3 && !isCurrentUser && "bg-muted/50"
                )}
              >
                {/* Rank */}
                <div className="w-6 flex justify-center shrink-0">
                  {getRankIcon(rank)}
                </div>

                {/* Clinic name */}
                <div className="flex-1 min-w-0">
                  <p className={cn(
                    "text-sm font-medium truncate",
                    isCurrentUser && "text-primary"
                  )}>
                    {clinic.clinic?.name || 'Clinica'}
                    {isCurrentUser && <span className="text-[10px] ml-1">(tu)</span>}
                  </p>
                  {clinic.clinic?.area && (
                    <p className="text-[10px] text-muted-foreground">{clinic.clinic.area}</p>
                  )}
                </div>

                {/* Delta columns */}
                <div className="text-right shrink-0 space-y-0.5">
                  <div className="flex items-center gap-1 justify-end">
                    <span className="text-[10px] text-muted-foreground">Ticket:</span>
                    {formatDelta(clinic.delta_ticket_pct)}
                  </div>
                  <div className="flex items-center gap-1 justify-end">
                    <span className="text-[10px] text-muted-foreground">Accept:</span>
                    {formatDelta(clinic.delta_accept_pct)}
                  </div>
                </div>

                {/* Trend badge */}
                <div className="shrink-0">
                  {getTrendBadge(clinic.weekly_score)}
                </div>
              </div>
            );
          })}
        </div>
      </ScrollArea>
    );
  };

  if (isLoading) {
    return (
      <Card className="border-0 shadow-sm">
        <CardContent className="pt-4">
          <div className="space-y-2">
            {[1, 2, 3, 4, 5].map(i => (
              <Skeleton key={i} className="h-14 w-full" />
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {/* Disclaimer */}
      <Alert className="border-blue-500/30 bg-blue-500/5">
        <Info className="h-4 w-4 text-blue-600" />
        <AlertDescription className="text-xs text-blue-600">
          <strong>Trend Settimanale</strong> — Variazioni week-over-week per {MONTHS[currentMonth - 1]} {currentYear}. 
          Questa classifica <strong>non influenza</strong> il ranking ufficiale mensile.
        </AlertDescription>
      </Alert>

      <Tabs defaultValue="global" className="w-full">
        <TabsList className="w-full grid grid-cols-2 h-9">
          <TabsTrigger value="global" className="text-xs">
            <Building2 className="w-3 h-3 mr-1" />
            Globale
          </TabsTrigger>
          <TabsTrigger value="group" className="text-xs">
            <Users className="w-3 h-3 mr-1" />
            Il mio Gruppo
          </TabsTrigger>
        </TabsList>

        <TabsContent value="global" className="mt-4">
          <Card className="border-0 shadow-sm">
            <CardHeader className="py-3 px-4">
              <CardTitle className="text-sm flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-primary" />
                Trend Globale
              </CardTitle>
            </CardHeader>
            <CardContent className="px-2 pb-3">
              {renderLeaderboardList(leaderboard, "Nessun dato globale disponibile")}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="group" className="mt-4">
          <Card className="border-0 shadow-sm">
            <CardHeader className="py-3 px-4">
              <CardTitle className="text-sm flex items-center gap-2">
                <Users className="w-4 h-4 text-secondary" />
                Trend del mio Gruppo
              </CardTitle>
            </CardHeader>
            <CardContent className="px-2 pb-3">
              {renderLeaderboardList(groupLeaderboard, "Nessun dato del gruppo disponibile")}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Legend */}
      <div className="flex flex-wrap gap-3 text-[10px] text-muted-foreground justify-center">
        <div className="flex items-center gap-1">
          <TrendingUp className="w-3 h-3 text-success" />
          <span>Miglioramento</span>
        </div>
        <div className="flex items-center gap-1">
          <TrendingDown className="w-3 h-3 text-destructive" />
          <span>Calo</span>
        </div>
        <div className="flex items-center gap-1">
          <Minus className="w-3 h-3" />
          <span>Stabile</span>
        </div>
      </div>
    </div>
  );
};

export default WeeklyTrendLeaderboard;
