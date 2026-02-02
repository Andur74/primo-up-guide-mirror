import { useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  AlertTriangle,
  Upload,
  TrendingUp,
  Settings,
  Clock,
  MessageSquare,
  CheckCircle2,
} from "lucide-react";
import { useCoachingAlertStats } from "@/hooks/useWeeklyKpi";
import AlertsDashboard from "./AlertsDashboard";
import WeeklyKpiImport from "./WeeklyKpiImport";
import WeeklyLeaderboard from "./WeeklyLeaderboard";
import ThresholdSettings from "./ThresholdSettings";

const EgolessCoachingTab = () => {
  const [activeSubTab, setActiveSubTab] = useState("alerts");
  const { data: stats, isLoading: statsLoading } = useCoachingAlertStats();

  return (
    <div className="space-y-6">
      {/* Header with Stats */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-full bg-amber-500/10 flex items-center justify-center">
            <AlertTriangle className="w-6 h-6 text-amber-500" />
          </div>
          <div>
            <h2 className="text-xl font-bold">Sistema di Coaching</h2>
            <p className="text-sm text-muted-foreground">Monitoraggio performance e supporto CM</p>
          </div>
        </div>
      </div>

      {/* Quick Stats */}
      {statsLoading ? (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map(i => <Skeleton key={i} className="h-20" />)}
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <Card className="cursor-pointer hover:border-amber-500/50 transition-colors" onClick={() => setActiveSubTab("alerts")}>
            <CardContent className="pt-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-muted-foreground">Alert Attivi</p>
                  <p className="text-2xl font-bold text-amber-600">{stats?.activeAlerts || 0}</p>
                </div>
                <AlertTriangle className="w-8 h-8 text-amber-500/30" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-muted-foreground">In Attesa CM</p>
                  <p className="text-2xl font-bold">{stats?.pending || 0}</p>
                </div>
                <Clock className="w-8 h-8 text-muted-foreground/30" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-muted-foreground">Da Gestire</p>
                  <p className="text-2xl font-bold text-blue-600">{stats?.submitted || 0}</p>
                </div>
                <MessageSquare className="w-8 h-8 text-blue-500/30" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-muted-foreground">Gestiti</p>
                  <p className="text-2xl font-bold text-emerald-600">{stats?.reviewed || 0}</p>
                </div>
                <CheckCircle2 className="w-8 h-8 text-emerald-500/30" />
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Sub-Tabs */}
      <Tabs value={activeSubTab} onValueChange={setActiveSubTab}>
        <TabsList className="grid grid-cols-4 w-full sm:w-auto sm:inline-flex">
          <TabsTrigger value="alerts" className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4" />
            <span className="hidden sm:inline">Dashboard</span>
            {(stats?.activeAlerts ?? 0) > 0 && (
              <Badge variant="destructive" className="ml-1 h-5 w-5 p-0 flex items-center justify-center text-xs">
                {stats?.activeAlerts}
              </Badge>
            )}
          </TabsTrigger>
          <TabsTrigger value="import" className="flex items-center gap-2">
            <Upload className="w-4 h-4" />
            <span className="hidden sm:inline">Import KPI</span>
          </TabsTrigger>
          <TabsTrigger value="leaderboard" className="flex items-center gap-2">
            <TrendingUp className="w-4 h-4" />
            <span className="hidden sm:inline">Trend</span>
          </TabsTrigger>
          <TabsTrigger value="settings" className="flex items-center gap-2">
            <Settings className="w-4 h-4" />
            <span className="hidden sm:inline">Soglie</span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="alerts" className="mt-6">
          <AlertsDashboard />
        </TabsContent>

        <TabsContent value="import" className="mt-6">
          <WeeklyKpiImport />
        </TabsContent>

        <TabsContent value="leaderboard" className="mt-6">
          <WeeklyLeaderboard />
        </TabsContent>

        <TabsContent value="settings" className="mt-6">
          <ThresholdSettings />
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default EgolessCoachingTab;
