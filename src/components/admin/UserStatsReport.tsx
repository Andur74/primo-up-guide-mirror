import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { supabase } from "@/integrations/supabase/client";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import { Users, UserPlus, MessageSquare, GraduationCap, BookOpen, Activity } from "lucide-react";

const ROLE_LABELS: Record<string, string> = {
  admin: "Admin",
  hq: "HQ",
  am: "Area Manager",
  cm: "Clinic Manager",
  aso: "ASO",
  rec: "Receptionist",
  medico: "Medico",
  tutor_commerciale: "Tutor Commerciale",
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

  // Fetch user registration timeline
  const { data: registrationStats } = useQuery({
    queryKey: ["admin-registration-stats"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("profiles")
        .select("created_at");
      
      if (error) throw error;
      
      const now = new Date();
      const last7Days = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      const last30Days = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
      
      return {
        total: data.length,
        last7Days: data.filter(p => new Date(p.created_at) >= last7Days).length,
        last30Days: data.filter(p => new Date(p.created_at) >= last30Days).length,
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
      const last30Days = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
      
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

  // Fetch tutorial views stats
  const { data: tutorialStats } = useQuery({
    queryKey: ["admin-tutorial-stats"],
    queryFn: async () => {
      const { data: videos, error: videosError } = await supabase
        .from("videos")
        .select("id, title, views_count, type")
        .eq("type", "tutorial")
        .order("views_count", { ascending: false })
        .limit(5);
      
      if (videosError) throw videosError;

      const { data: allTutorials } = await supabase
        .from("videos")
        .select("views_count")
        .eq("type", "tutorial");

      const totalViews = allTutorials?.reduce((sum, t) => sum + (t.views_count || 0), 0) || 0;
      
      return {
        topTutorials: videos || [],
        totalViews,
        totalTutorials: allTutorials?.length || 0,
      };
    },
    staleTime: 5 * 60 * 1000,
  });

  // Fetch clinic distribution
  const { data: clinicStats } = useQuery({
    queryKey: ["admin-clinic-stats"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("user_clinic_associations")
        .select("clinic_id, clinics(name)");
      
      if (error) throw error;
      
      const counts: Record<string, { name: string; count: number }> = {};
      data.forEach((a: any) => {
        const clinicName = a.clinics?.name || "Sconosciuta";
        if (!counts[a.clinic_id]) {
          counts[a.clinic_id] = { name: clinicName, count: 0 };
        }
        counts[a.clinic_id].count++;
      });
      
      return Object.values(counts)
        .sort((a, b) => b.count - a.count)
        .slice(0, 10);
    },
    staleTime: 5 * 60 * 1000,
  });

  const totalUsers = registrationStats?.total || 0;

  return (
    <div className="space-y-6">
      {/* Summary Cards */}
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

        {/* Users by Clinic */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Activity className="w-4 h-4" />
              Top 10 Cliniche per Utenti
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={clinicStats} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                <XAxis type="number" className="text-xs" />
                <YAxis 
                  dataKey="name" 
                  type="category" 
                  width={120} 
                  className="text-xs"
                  tick={{ fontSize: 10 }}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "hsl(var(--card))",
                    border: "1px solid hsl(var(--border))",
                    borderRadius: "8px",
                  }}
                />
                <Bar dataKey="count" fill="hsl(var(--primary))" radius={[0, 4, 4, 0]} name="Utenti" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Tutorial Stats */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <BookOpen className="w-4 h-4" />
            Tutorial - Statistiche Visualizzazioni
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-3 mb-6">
            <div className="text-center p-4 bg-muted/50 rounded-lg">
              <div className="text-2xl font-bold">{tutorialStats?.totalTutorials || 0}</div>
              <p className="text-sm text-muted-foreground">Tutorial Totali</p>
            </div>
            <div className="text-center p-4 bg-muted/50 rounded-lg">
              <div className="text-2xl font-bold">{tutorialStats?.totalViews || 0}</div>
              <p className="text-sm text-muted-foreground">Visualizzazioni Totali</p>
            </div>
            <div className="text-center p-4 bg-muted/50 rounded-lg">
              <div className="text-2xl font-bold">
                {tutorialStats?.totalTutorials 
                  ? Math.round((tutorialStats.totalViews || 0) / tutorialStats.totalTutorials)
                  : 0}
              </div>
              <p className="text-sm text-muted-foreground">Media per Tutorial</p>
            </div>
          </div>
          
          <h4 className="font-medium mb-3">Top 5 Tutorial più visti</h4>
          <div className="space-y-2">
            {tutorialStats?.topTutorials?.length ? (
              tutorialStats.topTutorials.map((t: any, i: number) => (
                <div key={t.id} className="flex items-center gap-3 p-2 bg-muted/30 rounded">
                  <span className="font-bold text-muted-foreground w-6">{i + 1}.</span>
                  <span className="flex-1 truncate">{t.title}</span>
                  <span className="font-semibold">{t.views_count} views</span>
                </div>
              ))
            ) : (
              <p className="text-muted-foreground text-sm">Nessuna visualizzazione registrata</p>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default UserStatsReport;