import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { supabase } from "@/integrations/supabase/client";
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";
import { Users, UserPlus, MessageSquare, GraduationCap, MessageCircle, Theater, BarChart3, ClipboardList, TrendingUp } from "lucide-react";
import { format, subDays } from "date-fns";
import { it } from "date-fns/locale";

const ROLE_LABELS: Record<string, string> = {
  admin: "Admin",
  hq: "HQ",
  am: "Area Manager",
  cm: "Clinic Manager",
  aso: "ASO",
  rec: "Receptionist",
  medico: "Medico",
  tutor: "Tutor",
};

const COLORS = [
  "hsl(var(--primary))",
  "hsl(var(--accent))",
  "hsl(142 76% 36%)",
  "hsl(38 92% 50%)",
  "hsl(280 65% 60%)",
  "hsl(200 70% 50%)",
  "hsl(350 80% 60%)",
];

const UserStatsReport = () => {
  // Fetch user role distribution
  const { data: roleStats = [] } = useQuery({
    queryKey: ["admin-user-roles-stats"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("user_roles")
        .select("role");
      
      if (error) throw error;
      
      const counts: Record<string, number> = {};
      data.forEach((r) => {
        counts[r.role] = (counts[r.role] || 0) + 1;
      });
      
      return Object.entries(counts).map(([role, count]) => ({
        role,
        name: ROLE_LABELS[role] || role,
        count,
      })).sort((a, b) => b.count - a.count);
    },
    staleTime: 5 * 60 * 1000,
  });

  // Fetch user registration timeline + 30 day trend
  const { data: registrationStats } = useQuery({
    queryKey: ["admin-registration-stats"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("profiles")
        .select("created_at");
      
      if (error) throw error;
      
      const now = new Date();
      const last7Days = subDays(now, 7);
      const last30Days = subDays(now, 30);
      
      // Generate 30-day trend data
      const trendData: { date: string; label: string; count: number }[] = [];
      for (let i = 29; i >= 0; i--) {
        const date = subDays(now, i);
        const dateStr = format(date, "yyyy-MM-dd");
        const label = format(date, "d MMM", { locale: it });
        const count = data.filter(p => {
          const createdDate = format(new Date(p.created_at), "yyyy-MM-dd");
          return createdDate === dateStr;
        }).length;
        trendData.push({ date: dateStr, label, count });
      }
      
      return {
        total: data.length,
        last7Days: data.filter(p => new Date(p.created_at) >= last7Days).length,
        last30Days: data.filter(p => new Date(p.created_at) >= last30Days).length,
        trendData,
      };
    },
    staleTime: 5 * 60 * 1000,
  });

  // Fetch messaging activity
  const { data: messagingStats } = useQuery({
    queryKey: ["admin-messaging-stats"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("internal_messages")
        .select("sender_id, created_at");
      
      if (error) throw error;
      
      const now = new Date();
      const last30Days = subDays(now, 30);
      
      const recentMessages = data.filter(m => new Date(m.created_at) >= last30Days);
      const uniqueSenders = new Set(recentMessages.map(m => m.sender_id));
      
      return {
        totalMessages: data.length,
        messagesLast30Days: recentMessages.length,
        activeUsers: uniqueSenders.size,
      };
    },
    staleTime: 5 * 60 * 1000,
  });

  // Fetch training feedback stats
  const { data: feedbackStats } = useQuery({
    queryKey: ["admin-feedback-stats"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("training_feedback")
        .select("feedback_completed_at, overall_satisfaction");
      
      if (error) throw error;
      
      const completed = data.filter(f => f.feedback_completed_at);
      const avgSatisfaction = completed.length > 0
        ? completed.reduce((sum, f) => sum + (f.overall_satisfaction || 0), 0) / completed.length
        : 0;
      
      return {
        total: data.length,
        completed: completed.length,
        pending: data.length - completed.length,
        avgSatisfaction: avgSatisfaction.toFixed(1),
      };
    },
    staleTime: 5 * 60 * 1000,
  });

  // NEW: Group Chat Activity
  const { data: groupChatStats } = useQuery({
    queryKey: ["admin-group-chat-stats"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("egoless_group_messages")
        .select("id, created_at, group_id");
      
      if (error) throw error;
      
      const { data: allGroups } = await supabase
        .from("egoless_groups")
        .select("id");
      
      const now = new Date();
      const last7Days = subDays(now, 7);
      
      const recentMessages = data?.filter(m => new Date(m.created_at) >= last7Days) || [];
      const activeGroupIds = new Set(recentMessages.map(m => m.group_id));
      
      return {
        total: data?.length || 0,
        last7Days: recentMessages.length,
        activeGroups: activeGroupIds.size,
        totalGroups: allGroups?.length || 0,
      };
    },
    staleTime: 5 * 60 * 1000,
  });

  // NEW: Role Play Stats
  const { data: roleplayStats } = useQuery({
    queryKey: ["admin-roleplay-stats"],
    queryFn: async () => {
      const { data: sessions, error } = await supabase
        .from("egoless_roleplay_sessions")
        .select("id, status, scheduled_date");
      
      if (error) throw error;
      
      const { data: reports } = await supabase
        .from("egoless_tutor_reports")
        .select("session_id");
      
      const now = new Date();
      const next7Days = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
      
      const completed = sessions?.filter(s => s.status === "completed") || [];
      const reportSessionIds = new Set(reports?.map(r => r.session_id) || []);
      const withReport = sessions?.filter(s => reportSessionIds.has(s.id)) || [];
      const upcoming = sessions?.filter(s => {
        if (!s.scheduled_date) return false;
        const schedDate = new Date(s.scheduled_date);
        return schedDate > now && schedDate <= next7Days;
      }) || [];
      
      return {
        total: sessions?.length || 0,
        completed: completed.length,
        withReport: withReport.length,
        upcoming: upcoming.length,
      };
    },
    staleTime: 5 * 60 * 1000,
  });

  // NEW: KPI Coverage Stats
  const { data: kpiCoverageStats } = useQuery({
    queryKey: ["admin-kpi-coverage"],
    queryFn: async () => {
      const { data: clinics } = await supabase.from("clinics").select("id");
      const { data: kpis } = await supabase
        .from("egoless_clinic_kpi")
        .select("clinic_id, is_baseline, created_at")
        .order("created_at", { ascending: false });
      
      const withBaseline = new Set(kpis?.filter(k => k.is_baseline).map(k => k.clinic_id) || []);
      const withDetection = new Set(kpis?.filter(k => !k.is_baseline).map(k => k.clinic_id) || []);
      const lastImport = kpis?.[0]?.created_at;
      
      return {
        totalClinics: clinics?.length || 0,
        withBaseline: withBaseline.size,
        withDetection: withDetection.size,
        lastImport: lastImport ? format(new Date(lastImport), "d MMM yyyy", { locale: it }) : "-",
      };
    },
    staleTime: 5 * 60 * 1000,
  });

  // NEW: Survey Stats
  const { data: surveyStats } = useQuery({
    queryKey: ["admin-survey-stats"],
    queryFn: async () => {
      const { data: surveys } = await supabase.from("surveys").select("id, is_active");
      const { data: responses } = await supabase.from("survey_responses").select("id, submitted_at");
      const { data: sends } = await supabase
        .from("survey_sends")
        .select("sent_at, total_recipients")
        .order("sent_at", { ascending: false });
      
      const activeSurveys = surveys?.filter(s => s.is_active) || [];
      const totalRecipients = sends?.reduce((sum, s) => sum + (s.total_recipients || 0), 0) || 0;
      const responseRate = totalRecipients > 0 
        ? ((responses?.length || 0) / totalRecipients * 100).toFixed(0)
        : 0;
      const lastSend = sends?.[0]?.sent_at;
      
      return {
        activeSurveys: activeSurveys.length,
        totalResponses: responses?.length || 0,
        responseRate,
        lastSend: lastSend ? format(new Date(lastSend), "d MMM yyyy", { locale: it }) : "-",
      };
    },
    staleTime: 5 * 60 * 1000,
  });

  const totalUsers = registrationStats?.total || 0;

  return (
    <div className="space-y-6">
      {/* Summary Cards - Row 1 */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Utenti Totali</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalUsers}</div>
            <p className="text-xs text-muted-foreground">
              {roleStats.length} ruoli diversi
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Nuovi Utenti</CardTitle>
            <UserPlus className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{registrationStats?.last7Days || 0}</div>
            <p className="text-xs text-muted-foreground">
              Ultimi 7 giorni ({registrationStats?.last30Days || 0} in 30gg)
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Messaggi Interni</CardTitle>
            <MessageSquare className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{messagingStats?.messagesLast30Days || 0}</div>
            <p className="text-xs text-muted-foreground">
              Ultimi 30gg · {messagingStats?.activeUsers || 0} utenti attivi
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Feedback Formazione</CardTitle>
            <GraduationCap className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{feedbackStats?.completed || 0}</div>
            <p className="text-xs text-muted-foreground">
              Completati · Media: {feedbackStats?.avgSatisfaction || 0}/5
            </p>
          </CardContent>
        </Card>
      </div>

      {/* NEW: Operational Monitors - Row 2 */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {/* Chat Gruppi */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Chat Gruppi</CardTitle>
            <MessageCircle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{groupChatStats?.last7Days || 0}</div>
            <p className="text-xs text-muted-foreground">
              Msg ultimi 7gg · {groupChatStats?.activeGroups || 0}/{groupChatStats?.totalGroups || 0} gruppi attivi
            </p>
          </CardContent>
        </Card>

        {/* Role Play */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Role Play</CardTitle>
            <Theater className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {roleplayStats?.completed || 0}/{roleplayStats?.total || 0}
            </div>
            <p className="text-xs text-muted-foreground">
              Completate · {roleplayStats?.withReport || 0} con report · {roleplayStats?.upcoming || 0} prossime
            </p>
          </CardContent>
        </Card>

        {/* Copertura KPI */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Copertura KPI</CardTitle>
            <BarChart3 className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {kpiCoverageStats?.withBaseline || 0}/{kpiCoverageStats?.totalClinics || 0}
            </div>
            <p className="text-xs text-muted-foreground">
              Con baseline · {kpiCoverageStats?.withDetection || 0} con rilevazioni
            </p>
          </CardContent>
        </Card>

        {/* Survey */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Survey</CardTitle>
            <ClipboardList className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{surveyStats?.totalResponses || 0}</div>
            <p className="text-xs text-muted-foreground">
              Risposte · {surveyStats?.responseRate || 0}% tasso · {surveyStats?.activeSurveys || 0} attivi
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Charts Row */}
      <div className="grid gap-6 md:grid-cols-2">
        {/* Users by Role */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Users className="w-4 h-4" />
              Distribuzione Ruoli
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={250}>
              <PieChart>
                <Pie
                  data={roleStats}
                  cx="50%"
                  cy="50%"
                  innerRadius={50}
                  outerRadius={90}
                  paddingAngle={3}
                  dataKey="count"
                  label={({ name, count }) => `${name}: ${count}`}
                >
                  {roleStats.map((_, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: "hsl(var(--card))",
                    border: "1px solid hsl(var(--border))",
                    borderRadius: "8px",
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Registration Trend 30 days */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <TrendingUp className="w-4 h-4" />
              Trend Registrazioni (30gg)
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={250}>
              <LineChart data={registrationStats?.trendData || []}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                <XAxis 
                  dataKey="label" 
                  className="text-xs" 
                  tick={{ fontSize: 10 }}
                  interval={4}
                />
                <YAxis className="text-xs" allowDecimals={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "hsl(var(--card))",
                    border: "1px solid hsl(var(--border))",
                    borderRadius: "8px",
                  }}
                  labelFormatter={(label) => `Data: ${label}`}
                />
                <Line
                  type="monotone"
                  dataKey="count"
                  stroke="hsl(var(--primary))"
                  strokeWidth={2}
                  dot={{ fill: "hsl(var(--primary))", strokeWidth: 2, r: 3 }}
                  name="Registrazioni"
                />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default UserStatsReport;
