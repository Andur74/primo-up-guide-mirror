import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Target, Building2, Trophy, TrendingUp, TrendingDown, BarChart3, Calendar, AlertTriangle } from "lucide-react";
import { useAMStats } from "@/hooks/useAMClinics";
import { useAMAlerts } from "@/hooks/useAMAlerts";
import AMKpiTable from "./AMKpiTable";
import AMClinicsTable from "./AMClinicsTable";
import GeneralLeaderboard from "@/components/group/GeneralLeaderboard";
import AMCalendarTab from "./AMCalendarTab";
import AMAlertsTab from "./AMAlertsTab";

interface AreaManagerDashboardProps {
  // For admin "view as" mode
  adminViewUserId?: string;
  adminViewClinics?: { id: string; name: string }[];
}

const AreaManagerDashboard = ({ adminViewUserId, adminViewClinics }: AreaManagerDashboardProps = {}) => {
  const [searchParams] = useSearchParams();
  const { stats, isLoading } = useAMStats(adminViewClinics?.map(c => c.id));
  const { submittedAlerts } = useAMAlerts();

  const alertCount = submittedAlerts.length;

  // Get tab from URL or default to "alerts" if there are alerts, otherwise "kpi"
  const tabFromUrl = searchParams.get("tab");
  const validTabs = ["alerts", "kpi", "clinics", "ranking", "calendar"];
  const defaultTab = alertCount > 0 ? "alerts" : "kpi";
  const initialTab = tabFromUrl && validTabs.includes(tabFromUrl) ? tabFromUrl : defaultTab;
  
  const [activeTab, setActiveTab] = useState(initialTab);

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="border-b border-border bg-card px-4 py-3">
        <div>
          <h1 className="text-lg font-semibold text-foreground">Le mie Cliniche</h1>
          <p className="text-xs text-muted-foreground">
            {stats.totalClinics} cliniche supervisionate • Egoless 2026
          </p>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="px-4 py-3 border-b border-border bg-muted/30">
        {isLoading ? (
          <div className="grid grid-cols-2 gap-3">
            <Skeleton className="h-16" />
            <Skeleton className="h-16" />
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3">
            {/* Average Score */}
            <Card className="border-0 shadow-sm">
              <CardContent className="p-3">
                <div className="flex items-center gap-2 text-muted-foreground mb-1">
                  <BarChart3 className="w-3.5 h-3.5" />
                  <span className="text-xs">Score Medio Area</span>
                </div>
                <p className={`text-xl font-bold ${stats.averageScore > 0 ? 'text-chart-2' : stats.averageScore < 0 ? 'text-destructive' : ''}`}>
                  {stats.clinicsWithData > 0 
                    ? `${stats.averageScore > 0 ? '+' : ''}${stats.averageScore.toFixed(1)}%`
                    : 'N/D'
                  }
                </p>
              </CardContent>
            </Card>

            {/* Best/Worst Performer */}
            <Card className="border-0 shadow-sm">
              <CardContent className="p-3">
                <div className="space-y-1">
                  {stats.bestPerformer && (
                    <div className="flex items-center gap-2">
                      <TrendingUp className="w-3.5 h-3.5 text-chart-2" />
                      <span className="text-xs truncate">
                        {stats.bestPerformer.clinic_name}
                      </span>
                      <span className="text-xs font-medium text-chart-2 ml-auto">
                        +{stats.bestPerformer.score?.toFixed(1)}%
                      </span>
                    </div>
                  )}
                  {stats.worstPerformer && stats.worstPerformer !== stats.bestPerformer && (
                    <div className="flex items-center gap-2">
                      <TrendingDown className="w-3.5 h-3.5 text-destructive" />
                      <span className="text-xs truncate">
                        {stats.worstPerformer.clinic_name}
                      </span>
                      <span className="text-xs font-medium text-destructive ml-auto">
                        {stats.worstPerformer.score?.toFixed(1)}%
                      </span>
                    </div>
                  )}
                  {!stats.bestPerformer && (
                    <p className="text-xs text-muted-foreground">Nessun dato disponibile</p>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        )}
      </div>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="flex-1 flex flex-col">
        <div className="border-b border-border px-4">
          <TabsList className="h-10 bg-transparent p-0 gap-4">
            <TabsTrigger 
              value="alerts" 
              className="h-10 px-0 pb-3 pt-2 data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none bg-transparent data-[state=active]:bg-transparent data-[state=active]:shadow-none relative"
            >
              <AlertTriangle className="w-4 h-4 mr-2" />
              Alert
              {alertCount > 0 && (
                <Badge
                  variant="destructive"
                  className="absolute -top-1 -right-3 h-5 min-w-5 px-1 text-xs"
                >
                  {alertCount}
                </Badge>
              )}
            </TabsTrigger>
            <TabsTrigger 
              value="kpi" 
              className="h-10 px-0 pb-3 pt-2 data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none bg-transparent data-[state=active]:bg-transparent data-[state=active]:shadow-none"
            >
              <Target className="w-4 h-4 mr-2" />
              KPI
            </TabsTrigger>
            <TabsTrigger 
              value="clinics" 
              className="h-10 px-0 pb-3 pt-2 data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none bg-transparent data-[state=active]:bg-transparent data-[state=active]:shadow-none"
            >
              <Building2 className="w-4 h-4 mr-2" />
              Cliniche
            </TabsTrigger>
            <TabsTrigger 
              value="ranking" 
              className="h-10 px-0 pb-3 pt-2 data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none bg-transparent data-[state=active]:bg-transparent data-[state=active]:shadow-none"
            >
              <Trophy className="w-4 h-4 mr-2" />
              Classifica
            </TabsTrigger>
            <TabsTrigger 
              value="calendar" 
              className="h-10 px-0 pb-3 pt-2 data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none bg-transparent data-[state=active]:bg-transparent data-[state=active]:shadow-none"
            >
              <Calendar className="w-4 h-4 mr-2" />
              Calendario
            </TabsTrigger>
          </TabsList>
        </div>

        {/* Alerts Tab */}
        <TabsContent value="alerts" className="flex-1 m-0 p-4 overflow-auto data-[state=inactive]:hidden">
          <AMAlertsTab />
        </TabsContent>

        {/* KPI Tab */}
        <TabsContent value="kpi" className="flex-1 m-0 p-4 overflow-auto data-[state=inactive]:hidden">
          <AMKpiTable clinicIds={adminViewClinics?.map(c => c.id)} />
        </TabsContent>

        {/* Clinics Tab */}
        <TabsContent value="clinics" className="flex-1 m-0 p-4 overflow-auto data-[state=inactive]:hidden">
          <AMClinicsTable clinicIds={adminViewClinics?.map(c => c.id)} />
        </TabsContent>

        {/* General Ranking Tab */}
        <TabsContent value="ranking" className="flex-1 m-0 overflow-auto data-[state=inactive]:hidden">
          <GeneralLeaderboard />
        </TabsContent>

        {/* Calendar Tab */}
        <TabsContent value="calendar" className="flex-1 m-0 p-4 overflow-auto data-[state=inactive]:hidden">
          <AMCalendarTab clinicIds={adminViewClinics?.map(c => c.id)} />
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default AreaManagerDashboard;
