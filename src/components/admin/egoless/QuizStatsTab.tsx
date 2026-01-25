import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
} from "recharts";
import {
  Brain,
  Users,
  Trophy,
  Target,
  TrendingUp,
  Clock,
  CheckCircle,
  XCircle,
  Award,
} from "lucide-react";
import { format, subDays, startOfMonth, endOfMonth } from "date-fns";
import { it } from "date-fns/locale";
import { useState } from "react";

const MONTHS = [
  "Gennaio", "Febbraio", "Marzo", "Aprile", "Maggio", "Giugno",
  "Luglio", "Agosto", "Settembre", "Ottobre", "Novembre", "Dicembre"
];

const STATUS_COLORS = {
  "Egoless Junior": "#22c55e",
  "Egoless Rising": "#3b82f6",
  "Egoless Pro": "#a855f7",
  "Egoless Master": "#f59e0b",
};

const QuizStatsTab = () => {
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth() + 1);
  const [selectedYear, setSelectedYear] = useState(2026);

  // Fetch all quiz attempts with quiz info
  const { data: attemptsData, isLoading: attemptsLoading } = useQuery({
    queryKey: ["quiz-stats-attempts"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("egoless_quiz_attempts")
        .select("*, quiz:egoless_quizzes(title, month_number, year, week_number)")
        .order("started_at", { ascending: false });

      if (error) throw error;
      return data;
    },
  });

  // Fetch all quizzes
  const { data: quizzesData, isLoading: quizzesLoading } = useQuery({
    queryKey: ["quiz-stats-quizzes"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("egoless_quizzes")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) throw error;
      return data;
    },
  });

  // Fetch user stats
  const { data: userStats, isLoading: statsLoading } = useQuery({
    queryKey: ["quiz-stats-user-stats", selectedMonth, selectedYear],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("egoless_user_quiz_stats")
        .select("*")
        .eq("month_number", selectedMonth)
        .eq("year", selectedYear)
        .order("total_points", { ascending: false });

      if (error) throw error;
      return data;
    },
  });

  // Fetch profiles for user names
  const { data: profiles } = useQuery({
    queryKey: ["quiz-stats-profiles"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("profiles")
        .select("id, first_name, last_name, email");

      if (error) throw error;
      return data;
    },
  });

  const isLoading = attemptsLoading || quizzesLoading || statsLoading;

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  const attempts = attemptsData || [];
  const quizzes = quizzesData || [];
  const stats = userStats || [];
  const profilesMap = new Map(profiles?.map((p) => [p.id, p]) || []);

  // Calculate global stats
  const completedAttempts = attempts.filter((a) => a.completed_at);
  const totalAttempts = completedAttempts.length;
  const uniqueUsers = new Set(completedAttempts.map((a) => a.user_id)).size;
  const totalScore = completedAttempts.reduce((sum, a) => sum + (a.score || 0), 0);
  const totalMaxScore = completedAttempts.reduce((sum, a) => sum + (a.max_score || 0), 0);
  const avgSuccessRate = totalMaxScore > 0 ? Math.round((totalScore / totalMaxScore) * 100) : 0;
  const avgTimeSeconds = completedAttempts.length > 0
    ? Math.round(completedAttempts.reduce((sum, a) => sum + (a.time_taken_seconds || 0), 0) / completedAttempts.length)
    : 0;

  // Quiz completion stats
  const activeQuizzes = quizzes.filter((q) => q.status === "active" || q.status === "completed").length;
  const draftQuizzes = quizzes.filter((q) => q.status === "draft").length;

  // Status distribution for selected month
  const statusDistribution = stats.reduce((acc, s) => {
    const status = s.current_status || "Egoless Junior";
    acc[status] = (acc[status] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  const statusChartData = Object.entries(statusDistribution).map(([name, value]) => ({
    name,
    value,
    fill: STATUS_COLORS[name as keyof typeof STATUS_COLORS] || "#94a3b8",
  }));

  // Monthly activity (last 6 months)
  const monthlyActivity = [];
  for (let i = 5; i >= 0; i--) {
    const date = new Date(2026, selectedMonth - 1 - i, 1);
    const month = date.getMonth() + 1;
    const year = date.getFullYear();
    const monthAttempts = attempts.filter((a) => {
      if (!a.completed_at || !a.quiz) return false;
      return a.quiz.month_number === month && a.quiz.year === year;
    });
    monthlyActivity.push({
      month: MONTHS[month - 1]?.substring(0, 3) || `M${month}`,
      completati: monthAttempts.length,
    });
  }

  // Top performers for selected month
  const topPerformers = stats
    .slice(0, 10)
    .map((s) => {
      const profile = profilesMap.get(s.user_id);
      return {
        ...s,
        name: profile
          ? `${profile.first_name || ""} ${profile.last_name || ""}`.trim() || profile.email
          : "Utente",
      };
    });

  // Daily activity (last 30 days)
  const last30Days = [];
  for (let i = 29; i >= 0; i--) {
    const date = subDays(new Date(), i);
    const dateStr = format(date, "yyyy-MM-dd");
    const dayAttempts = attempts.filter((a) => {
      if (!a.completed_at) return false;
      return a.completed_at.startsWith(dateStr);
    });
    last30Days.push({
      date: format(date, "dd/MM"),
      completati: dayAttempts.length,
    });
  }

  // Quiz performance by week
  const weeklyPerformance = attempts.reduce((acc, a) => {
    if (!a.completed_at || !a.quiz) return acc;
    const key = `S${a.quiz.week_number} - ${MONTHS[a.quiz.month_number - 1]?.substring(0, 3)}`;
    if (!acc[key]) {
      acc[key] = { attempts: 0, totalScore: 0, totalMax: 0 };
    }
    acc[key].attempts++;
    acc[key].totalScore += a.score || 0;
    acc[key].totalMax += a.max_score || 0;
    return acc;
  }, {} as Record<string, { attempts: number; totalScore: number; totalMax: number }>);

  const weeklyChartData = Object.entries(weeklyPerformance)
    .slice(-8)
    .map(([week, data]) => ({
      week,
      partecipanti: data.attempts,
      successRate: data.totalMax > 0 ? Math.round((data.totalScore / data.totalMax) * 100) : 0,
    }));

  return (
    <div className="space-y-6">
      {/* Period selector */}
      <div className="flex gap-4 items-center">
        <Select
          value={selectedMonth.toString()}
          onValueChange={(v) => setSelectedMonth(parseInt(v))}
        >
          <SelectTrigger className="w-40">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {MONTHS.map((m, i) => (
              <SelectItem key={i + 1} value={(i + 1).toString()}>
                {m}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select
          value={selectedYear.toString()}
          onValueChange={(v) => setSelectedYear(parseInt(v))}
        >
          <SelectTrigger className="w-28">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="2025">2025</SelectItem>
            <SelectItem value="2026">2026</SelectItem>
            <SelectItem value="2027">2027</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Global KPIs */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center gap-2">
              <Brain className="h-5 w-5 text-primary" />
              <div>
                <p className="text-2xl font-bold">{quizzes.length}</p>
                <p className="text-xs text-muted-foreground">Quiz Totali</p>
              </div>
            </div>
            <div className="mt-2 flex gap-2">
              <Badge variant="outline" className="text-xs">
                {activeQuizzes} attivi
              </Badge>
              <Badge variant="secondary" className="text-xs">
                {draftQuizzes} bozze
              </Badge>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center gap-2">
              <Users className="h-5 w-5 text-blue-500" />
              <div>
                <p className="text-2xl font-bold">{uniqueUsers}</p>
                <p className="text-xs text-muted-foreground">Utenti Attivi</p>
              </div>
            </div>
            <p className="text-xs text-muted-foreground mt-2">
              {totalAttempts} quiz completati
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center gap-2">
              <Target className="h-5 w-5 text-green-500" />
              <div>
                <p className="text-2xl font-bold">{avgSuccessRate}%</p>
                <p className="text-xs text-muted-foreground">Tasso Successo</p>
              </div>
            </div>
            <p className="text-xs text-muted-foreground mt-2">
              Media risposte corrette
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center gap-2">
              <Clock className="h-5 w-5 text-amber-500" />
              <div>
                <p className="text-2xl font-bold">
                  {Math.floor(avgTimeSeconds / 60)}:{String(avgTimeSeconds % 60).padStart(2, "0")}
                </p>
                <p className="text-xs text-muted-foreground">Tempo Medio</p>
              </div>
            </div>
            <p className="text-xs text-muted-foreground mt-2">
              Per completare un quiz
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Charts row */}
      <div className="grid md:grid-cols-2 gap-6">
        {/* Status distribution */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2">
              <Award className="h-4 w-4" />
              Distribuzione Status - {MONTHS[selectedMonth - 1]}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {statusChartData.length > 0 ? (
              <ResponsiveContainer width="100%" height={200}>
                <PieChart>
                  <Pie
                    data={statusChartData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    outerRadius={70}
                    label={({ name, value }) => `${name}: ${value}`}
                  >
                    {statusChartData.map((entry, index) => (
                      <Cell key={index} fill={entry.fill} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <p className="text-sm text-muted-foreground text-center py-8">
                Nessun dato per questo mese
              </p>
            )}
          </CardContent>
        </Card>

        {/* Weekly performance */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2">
              <TrendingUp className="h-4 w-4" />
              Performance Settimanale
            </CardTitle>
          </CardHeader>
          <CardContent>
            {weeklyChartData.length > 0 ? (
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={weeklyChartData}>
                  <XAxis dataKey="week" tick={{ fontSize: 10 }} />
                  <YAxis tick={{ fontSize: 10 }} />
                  <Tooltip />
                  <Bar dataKey="partecipanti" fill="hsl(var(--primary))" name="Partecipanti" />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <p className="text-sm text-muted-foreground text-center py-8">
                Nessun dato disponibile
              </p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Daily activity */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm flex items-center gap-2">
            <TrendingUp className="h-4 w-4" />
            Attività Giornaliera (ultimi 30 giorni)
          </CardTitle>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={150}>
            <BarChart data={last30Days}>
              <XAxis dataKey="date" tick={{ fontSize: 9 }} interval={4} />
              <YAxis tick={{ fontSize: 10 }} />
              <Tooltip />
              <Bar dataKey="completati" fill="hsl(var(--primary))" name="Quiz completati" />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* Top performers table */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm flex items-center gap-2">
            <Trophy className="h-4 w-4" />
            Top 10 Utenti - {MONTHS[selectedMonth - 1]} {selectedYear}
          </CardTitle>
        </CardHeader>
        <CardContent>
          {topPerformers.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-12">#</TableHead>
                  <TableHead>Utente</TableHead>
                  <TableHead className="text-center">Punti</TableHead>
                  <TableHead className="text-center">Quiz</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {topPerformers.map((user, index) => (
                  <TableRow key={user.id}>
                    <TableCell className="font-medium">
                      {index === 0 ? "🥇" : index === 1 ? "🥈" : index === 2 ? "🥉" : index + 1}
                    </TableCell>
                    <TableCell className="font-medium">{user.name}</TableCell>
                    <TableCell className="text-center font-bold text-primary">
                      {user.total_points || 0}
                    </TableCell>
                    <TableCell className="text-center">{user.quizzes_completed || 0}</TableCell>
                    <TableCell>
                      <Badge
                        style={{
                          backgroundColor:
                            STATUS_COLORS[user.current_status as keyof typeof STATUS_COLORS] ||
                            "#94a3b8",
                          color: "white",
                        }}
                      >
                        {user.current_status || "Junior"}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <p className="text-sm text-muted-foreground text-center py-8">
              Nessun partecipante per questo mese
            </p>
          )}
        </CardContent>
      </Card>

      {/* All-time user activity */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm flex items-center gap-2">
            <Users className="h-4 w-4" />
            Attività Utenti (Tutti i Tempi)
          </CardTitle>
        </CardHeader>
        <CardContent>
          <AllTimeUserActivity attempts={attempts} profilesMap={profilesMap} />
        </CardContent>
      </Card>
    </div>
  );
};

// Sub-component for all-time user activity
const AllTimeUserActivity = ({
  attempts,
  profilesMap,
}: {
  attempts: any[];
  profilesMap: Map<string, any>;
}) => {
  const userActivity = attempts
    .filter((a) => a.completed_at)
    .reduce((acc, a) => {
      if (!acc[a.user_id]) {
        acc[a.user_id] = {
          user_id: a.user_id,
          attempts: 0,
          totalScore: 0,
          totalMax: 0,
          lastActivity: a.completed_at,
        };
      }
      acc[a.user_id].attempts++;
      acc[a.user_id].totalScore += a.score || 0;
      acc[a.user_id].totalMax += a.max_score || 0;
      if (a.completed_at > acc[a.user_id].lastActivity) {
        acc[a.user_id].lastActivity = a.completed_at;
      }
      return acc;
    }, {} as Record<string, any>);

  const sortedUsers = Object.values(userActivity)
    .sort((a: any, b: any) => b.attempts - a.attempts)
    .slice(0, 15);

  if (sortedUsers.length === 0) {
    return (
      <p className="text-sm text-muted-foreground text-center py-4">
        Nessuna attività registrata
      </p>
    );
  }

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Utente</TableHead>
          <TableHead className="text-center">Quiz Completati</TableHead>
          <TableHead className="text-center">% Successo</TableHead>
          <TableHead className="text-right">Ultima Attività</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {sortedUsers.map((user: any) => {
          const profile = profilesMap.get(user.user_id);
          const name = profile
            ? `${profile.first_name || ""} ${profile.last_name || ""}`.trim() || profile.email
            : "Utente";
          const successRate =
            user.totalMax > 0 ? Math.round((user.totalScore / user.totalMax) * 100) : 0;

          return (
            <TableRow key={user.user_id}>
              <TableCell className="font-medium">{name}</TableCell>
              <TableCell className="text-center">{user.attempts}</TableCell>
              <TableCell className="text-center">
                <span
                  className={
                    successRate >= 80
                      ? "text-green-600"
                      : successRate >= 60
                      ? "text-amber-600"
                      : "text-red-600"
                  }
                >
                  {successRate}%
                </span>
              </TableCell>
              <TableCell className="text-right text-muted-foreground text-sm">
                {format(new Date(user.lastActivity), "dd/MM/yyyy", { locale: it })}
              </TableCell>
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );
};

export default QuizStatsTab;
