import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Progress } from "@/components/ui/progress";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  BarChart3,
  Users,
  Target,
  TrendingUp,
  Clock,
  CheckCircle2,
  XCircle,
  Gamepad2,
  Calendar,
  Trophy,
} from "lucide-react";
import { format, formatDistanceToNow } from "date-fns";
import { it } from "date-fns/locale";
import { supabase } from "@/integrations/supabase/client";

interface GlobalStats {
  total_sessions: number;
  completed_sessions: number;
  contest_sessions: number;
  training_sessions: number;
  ok_count: number;
  ko_count: number;
  unique_users: number;
}

interface UserStats {
  user_id: string;
  first_name: string | null;
  last_name: string | null;
  email: string | null;
  total_sessions: number;
  contest_sessions: number;
  training_sessions: number;
  ok_count: number;
  ko_count: number;
  first_session: string;
  last_session: string;
}

interface PhaseStats {
  phase_number: number;
  phase_name: string;
  usage_count: number;
  ok_count: number;
  ko_count: number;
}

interface DailyStats {
  date: string;
  sessions: number;
}

const useSimulatorStats = () => {
  return useQuery({
    queryKey: ['simulator-admin-stats'],
    queryFn: async () => {
      // Global stats
      const { data: globalRaw } = await supabase
        .from('egoless_simulator_sessions')
        .select('id, status, mode, outcome');

      const globalStats: GlobalStats = {
        total_sessions: globalRaw?.length || 0,
        completed_sessions: globalRaw?.filter(s => s.status === 'completed').length || 0,
        contest_sessions: globalRaw?.filter(s => s.mode === 'contest').length || 0,
        training_sessions: globalRaw?.filter(s => s.mode === 'training').length || 0,
        ok_count: globalRaw?.filter(s => s.outcome === 'OK').length || 0,
        ko_count: globalRaw?.filter(s => s.outcome === 'KO').length || 0,
        unique_users: new Set(globalRaw?.map(s => s.id)).size || 0,
      };

      // User stats
      const { data: sessionsWithUsers } = await supabase
        .from('egoless_simulator_sessions')
        .select('user_id, mode, outcome, status, created_at')
        .eq('status', 'completed')
        .order('created_at', { ascending: false });

      // Get unique user IDs
      const userIds = [...new Set(sessionsWithUsers?.map(s => s.user_id) || [])];

      // Get profiles
      const { data: profiles } = await supabase
        .from('profiles')
        .select('id, first_name, last_name, email')
        .in('id', userIds);

      const profileMap = new Map(profiles?.map(p => [p.id, p]) || []);

      // Aggregate user stats
      const userStatsMap = new Map<string, UserStats>();
      sessionsWithUsers?.forEach(s => {
        const existing = userStatsMap.get(s.user_id);
        const profile = profileMap.get(s.user_id);
        
        if (existing) {
          existing.total_sessions++;
          if (s.mode === 'contest') existing.contest_sessions++;
          if (s.mode === 'training') existing.training_sessions++;
          if (s.outcome === 'OK') existing.ok_count++;
          if (s.outcome === 'KO') existing.ko_count++;
          if (s.created_at < existing.first_session) existing.first_session = s.created_at;
          if (s.created_at > existing.last_session) existing.last_session = s.created_at;
        } else {
          userStatsMap.set(s.user_id, {
            user_id: s.user_id,
            first_name: profile?.first_name || null,
            last_name: profile?.last_name || null,
            email: profile?.email || null,
            total_sessions: 1,
            contest_sessions: s.mode === 'contest' ? 1 : 0,
            training_sessions: s.mode === 'training' ? 1 : 0,
            ok_count: s.outcome === 'OK' ? 1 : 0,
            ko_count: s.outcome === 'KO' ? 1 : 0,
            first_session: s.created_at,
            last_session: s.created_at,
          });
        }
      });

      const userStats = Array.from(userStatsMap.values())
        .sort((a, b) => b.total_sessions - a.total_sessions);

      // Phase stats
      const { data: phaseSessions } = await supabase
        .from('egoless_simulator_sessions')
        .select('phase_number, outcome')
        .eq('status', 'completed')
        .not('phase_number', 'is', null);

      const { data: phases } = await supabase
        .from('egoless_simulator_phases')
        .select('phase_number, name');

      const phaseNameMap = new Map(phases?.map(p => [p.phase_number, p.name]) || []);

      const phaseStatsMap = new Map<number, PhaseStats>();
      phaseSessions?.forEach(s => {
        if (s.phase_number === null) return;
        const existing = phaseStatsMap.get(s.phase_number);
        if (existing) {
          existing.usage_count++;
          if (s.outcome === 'OK') existing.ok_count++;
          if (s.outcome === 'KO') existing.ko_count++;
        } else {
          phaseStatsMap.set(s.phase_number, {
            phase_number: s.phase_number,
            phase_name: phaseNameMap.get(s.phase_number) || `Fase ${s.phase_number}`,
            usage_count: 1,
            ok_count: s.outcome === 'OK' ? 1 : 0,
            ko_count: s.outcome === 'KO' ? 1 : 0,
          });
        }
      });

      const phaseStats = Array.from(phaseStatsMap.values())
        .sort((a, b) => a.phase_number - b.phase_number);

      // Daily stats (last 30 days) - initialize all 30 days with 0
      const now = new Date();
      const dailyMap = new Map<string, number>();
      
      // Pre-populate all 30 days with 0
      for (let i = 29; i >= 0; i--) {
        const date = new Date(now);
        date.setDate(date.getDate() - i);
        const dateStr = date.toISOString().split('T')[0];
        dailyMap.set(dateStr, 0);
      }

      const { data: dailySessions } = await supabase
        .from('egoless_simulator_sessions')
        .select('created_at')
        .gte('created_at', new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString());

      dailySessions?.forEach(s => {
        const date = s.created_at.split('T')[0];
        if (dailyMap.has(date)) {
          dailyMap.set(date, (dailyMap.get(date) || 0) + 1);
        }
      });

      const dailyStats = Array.from(dailyMap.entries())
        .map(([date, sessions]) => ({ date, sessions }))
        .sort((a, b) => a.date.localeCompare(b.date));

      return {
        globalStats,
        userStats,
        phaseStats,
        dailyStats,
        uniqueUsers: userIds.length,
      };
    },
    refetchInterval: 60000, // Refresh every minute
  });
};

const SimulatorStatsTab = () => {
  const { data, isLoading } = useSimulatorStats();

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map(i => (
            <Skeleton key={i} className="h-24" />
          ))}
        </div>
        <Skeleton className="h-64" />
      </div>
    );
  }

  const { globalStats, userStats, phaseStats, dailyStats, uniqueUsers } = data || {
    globalStats: { total_sessions: 0, completed_sessions: 0, contest_sessions: 0, training_sessions: 0, ok_count: 0, ko_count: 0, unique_users: 0 },
    userStats: [],
    phaseStats: [],
    dailyStats: [],
    uniqueUsers: 0,
  };

  const successRate = globalStats.completed_sessions > 0
    ? ((globalStats.ok_count / globalStats.completed_sessions) * 100).toFixed(1)
    : 0;

  const avgSessionsPerUser = uniqueUsers > 0
    ? (globalStats.completed_sessions / uniqueUsers).toFixed(1)
    : 0;

  return (
    <div className="space-y-6">
      {/* Global Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-primary/10 rounded-lg">
                <Gamepad2 className="w-5 h-5 text-primary" />
              </div>
              <div>
                <p className="text-2xl font-bold">{globalStats.total_sessions}</p>
                <p className="text-xs text-muted-foreground">Sessioni Totali</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-secondary/10 rounded-lg">
                <Users className="w-5 h-5 text-secondary" />
              </div>
              <div>
                <p className="text-2xl font-bold">{uniqueUsers}</p>
                <p className="text-xs text-muted-foreground">Utenti Attivi</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-accent/10 rounded-lg">
                <TrendingUp className="w-5 h-5 text-accent" />
              </div>
              <div>
                <p className="text-2xl font-bold">{successRate}%</p>
                <p className="text-xs text-muted-foreground">Tasso Successo</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-chart-1/10 rounded-lg">
                <BarChart3 className="w-5 h-5 text-chart-1" />
              </div>
              <div>
                <p className="text-2xl font-bold">{avgSessionsPerUser}</p>
                <p className="text-xs text-muted-foreground">Media/Utente</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Mode Breakdown */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <Target className="w-4 h-4" />
            Distribuzione Modalità
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span className="flex items-center gap-2">
                  <Trophy className="w-4 h-4 text-amber-500" />
                  Contest
                </span>
                <span className="font-medium">{globalStats.contest_sessions}</span>
              </div>
              <Progress 
                value={globalStats.total_sessions > 0 ? (globalStats.contest_sessions / globalStats.total_sessions) * 100 : 0} 
                className="h-2"
              />
            </div>
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span className="flex items-center gap-2">
                  <Gamepad2 className="w-4 h-4 text-primary" />
                  Training
                </span>
                <span className="font-medium">{globalStats.training_sessions}</span>
              </div>
              <Progress 
                value={globalStats.total_sessions > 0 ? (globalStats.training_sessions / globalStats.total_sessions) * 100 : 0} 
                className="h-2"
              />
            </div>
          </div>

          <div className="mt-4 pt-4 border-t grid grid-cols-2 gap-4">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-2 text-sm">
                <CheckCircle2 className="w-4 h-4 text-accent" />
                Esiti OK
              </span>
              <Badge variant="outline" className="bg-accent/10 text-accent border-accent/30">
                {globalStats.ok_count}
              </Badge>
            </div>
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-2 text-sm">
                <XCircle className="w-4 h-4 text-destructive" />
                Esiti KO
              </span>
              <Badge variant="outline" className="bg-destructive/10 text-destructive border-destructive/30">
                {globalStats.ko_count}
              </Badge>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Phase Usage */}
      {phaseStats.length > 0 && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <BarChart3 className="w-4 h-4" />
              Utilizzo per Fase
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {phaseStats.map(phase => {
                const total = phase.ok_count + phase.ko_count;
                const okPercent = total > 0 ? (phase.ok_count / total) * 100 : 0;
                return (
                  <div key={phase.phase_number} className="space-y-1">
                    <div className="flex justify-between text-sm">
                      <span className="flex items-center gap-2">
                        <Badge variant="outline" className="w-6 h-6 rounded-full flex items-center justify-center p-0">
                          {phase.phase_number}
                        </Badge>
                        {phase.phase_name}
                      </span>
                      <span className="text-muted-foreground">
                        {phase.usage_count} sessioni • {okPercent.toFixed(0)}% OK
                      </span>
                    </div>
                    <div className="flex gap-1 h-2">
                      <div 
                        className="bg-accent rounded-l" 
                        style={{ width: `${okPercent}%` }}
                      />
                      <div 
                        className="bg-destructive/50 rounded-r" 
                        style={{ width: `${100 - okPercent}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}

      {/* User Leaderboard */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <Users className="w-4 h-4" />
            Utenti più Attivi
          </CardTitle>
          <CardDescription>
            Classifica per numero di sessioni completate
          </CardDescription>
        </CardHeader>
        <CardContent>
          {userStats.length === 0 ? (
            <p className="text-center text-muted-foreground py-8">
              Nessuna sessione completata ancora
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-12">#</TableHead>
                  <TableHead>Utente</TableHead>
                  <TableHead className="text-center">Sessioni</TableHead>
                  <TableHead className="text-center">Contest</TableHead>
                  <TableHead className="text-center">Training</TableHead>
                  <TableHead className="text-center">OK/KO</TableHead>
                  <TableHead className="text-right">Ultima Attività</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {userStats.slice(0, 20).map((user, index) => (
                  <TableRow key={user.user_id}>
                    <TableCell className="font-medium">
                      {index === 0 ? "🥇" : index === 1 ? "🥈" : index === 2 ? "🥉" : index + 1}
                    </TableCell>
                    <TableCell>
                      <div>
                        <p className="font-medium">
                          {user.first_name || ''} {user.last_name || ''}
                        </p>
                        <p className="text-xs text-muted-foreground">{user.email}</p>
                      </div>
                    </TableCell>
                    <TableCell className="text-center font-bold">
                      {user.total_sessions}
                    </TableCell>
                    <TableCell className="text-center">
                      <Badge variant="outline" className="bg-amber-500/10">
                        {user.contest_sessions}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-center">
                      <Badge variant="secondary">
                        {user.training_sessions}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-center">
                      <span className="text-accent">{user.ok_count}</span>
                      <span className="text-muted-foreground mx-1">/</span>
                      <span className="text-destructive">{user.ko_count}</span>
                    </TableCell>
                    <TableCell className="text-right text-sm text-muted-foreground">
                      {formatDistanceToNow(new Date(user.last_session), { 
                        addSuffix: true, 
                        locale: it 
                      })}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Daily Activity */}
      {dailyStats.length > 0 && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <Calendar className="w-4 h-4" />
              Attività Ultimi 30 Giorni
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-end gap-1 h-24">
              {dailyStats.slice(-30).map((day, i) => {
                const maxSessions = Math.max(...dailyStats.map(d => d.sessions));
                const height = maxSessions > 0 ? (day.sessions / maxSessions) * 100 : 0;
                return (
                  <div
                    key={day.date}
                    className="flex-1 bg-primary/20 hover:bg-primary/40 rounded-t transition-colors cursor-pointer"
                    style={{ height: `${Math.max(height, 4)}%` }}
                    title={`${format(new Date(day.date), "d MMM", { locale: it })}: ${day.sessions} sessioni`}
                  />
                );
              })}
            </div>
            <div className="flex justify-between mt-2 text-xs text-muted-foreground">
              <span>{dailyStats[0] ? format(new Date(dailyStats[0].date), "d MMM", { locale: it }) : ''}</span>
              <span>{dailyStats[dailyStats.length - 1] ? format(new Date(dailyStats[dailyStats.length - 1].date), "d MMM", { locale: it }) : ''}</span>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default SimulatorStatsTab;