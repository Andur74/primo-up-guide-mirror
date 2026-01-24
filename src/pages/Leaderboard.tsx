import { useUserClinics } from "@/hooks/useUserClinics";
import { useClinicLeaderboard } from "@/hooks/useLeaderboard";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useNavigate } from "react-router-dom";
import { useEffect, useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { ScrollArea } from "@/components/ui/scroll-area";
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from "@/components/ui/table";
import { 
  Building2,
  Trophy,
  Target,
  TrendingUp,
  TrendingDown,
  Minus,
  AlertCircle
} from "lucide-react";
import { cn } from "@/lib/utils";
import KpiDataNote from "@/components/kpi/KpiDataNote";

const MONTH_NAMES = [
  "Gen", "Feb", "Mar", "Apr", "Mag", "Giu",
  "Lug", "Ago", "Set", "Ott", "Nov", "Dic"
];

const Leaderboard = () => {
  const { role, isLoading: authLoading } = useAuth();
  const navigate = useNavigate();
  const { userClinicAssociations, isLoading: clinicsLoading } = useUserClinics();
  const { data: leaderboard, isLoading: leaderboardLoading } = useClinicLeaderboard();

  // Redirect AM users to /group (their dashboard lives there now)
  useEffect(() => {
    if (!authLoading && role === 'am') {
      navigate('/group', { replace: true });
    }
  }, [role, authLoading, navigate]);

  // Get primary clinic (or first one)
  const primaryClinic = userClinicAssociations?.find(a => a.is_primary)?.clinic 
    || userClinicAssociations?.[0]?.clinic;

  // Fetch KPI data for user's clinic
  const { data: clinicKpis, isLoading: kpisLoading } = useQuery({
    queryKey: ['my-clinic-kpis', primaryClinic?.id],
    queryFn: async () => {
      if (!primaryClinic?.id) return null;
      
      const { data, error } = await supabase
        .from('egoless_clinic_kpi')
        .select('*')
        .eq('clinic_id', primaryClinic.id)
        .order('year', { ascending: true })
        .order('month_number', { ascending: true });

      if (error) throw error;
      return data;
    },
    enabled: !!primaryClinic?.id && role !== 'am'
  });

  // Process KPI data with cumulative average logic
  const baseline = clinicKpis?.find(k => k.is_baseline);
  const detections = useMemo(() => {
    return clinicKpis?.filter(k => !k.is_baseline)
      .sort((a, b) => (a.year * 100 + a.month_number) - (b.year * 100 + b.month_number)) || [];
  }, [clinicKpis]);

  // Calculate cumulative average for ticket
  const cumulativeTicket = useMemo(() => {
    if (detections.length === 0) return null;
    const validDetections = detections.filter(d => d.ticket_medio_accettato !== null);
    if (validDetections.length === 0) return null;
    const sum = validDetections.reduce((acc, d) => acc + Number(d.ticket_medio_accettato || 0), 0);
    return sum / validDetections.length;
  }, [detections]);

  // Calculate cumulative average for accept
  const cumulativeAccept = useMemo(() => {
    if (detections.length === 0) return null;
    const validDetections = detections.filter(d => d.accept_pv_percentage !== null);
    if (validDetections.length === 0) return null;
    const sum = validDetections.reduce((acc, d) => acc + Number(d.accept_pv_percentage || 0), 0);
    return sum / validDetections.length;
  }, [detections]);

  // Calculate deltas from cumulative average
  const calculateDelta = (base: number | null, current: number | null) => {
    if (!base || !current || base === 0) return null;
    return ((current - base) / base) * 100;
  };

  const deltaTicket = calculateDelta(
    baseline?.ticket_medio_accettato ? Number(baseline.ticket_medio_accettato) : null,
    cumulativeTicket
  );

  const deltaAccept = calculateDelta(
    baseline?.accept_pv_percentage ? Number(baseline.accept_pv_percentage) : null,
    cumulativeAccept
  );

  const score = deltaTicket !== null && deltaAccept !== null
    ? (deltaTicket * 0.70) + (deltaAccept * 0.30)
    : null;

  // Get clinic position from leaderboard
  const clinicRank = leaderboard?.find(c => c.clinic_id === primaryClinic?.id)?.rank || null;

  const formatPeriod = (kpi: typeof baseline) => {
    if (!kpi) return null;
    return `${MONTH_NAMES[kpi.month_number - 1]} ${kpi.year}`;
  };

  // Get period range for display
  const periodRange = useMemo(() => {
    if (detections.length === 0) return null;
    const first = detections[0];
    const last = detections[detections.length - 1];
    const firstPeriod = `${MONTH_NAMES[first.month_number - 1]} ${first.year}`;
    const lastPeriod = `${MONTH_NAMES[last.month_number - 1]} ${last.year}`;
    if (detections.length === 1) return firstPeriod;
    return `${firstPeriod} - ${lastPeriod}`;
  }, [detections]);

  const formatDelta = (delta: number | null) => {
    if (delta === null) return <span className="text-muted-foreground">—</span>;
    const isPositive = delta > 0;
    const isNegative = delta < 0;
    return (
      <div className={cn(
        "flex items-center gap-1 font-medium",
        isPositive && "text-success",
        isNegative && "text-destructive",
        !isPositive && !isNegative && "text-muted-foreground"
      )}>
        {isPositive && <TrendingUp className="w-4 h-4" />}
        {isNegative && <TrendingDown className="w-4 h-4" />}
        {!isPositive && !isNegative && <Minus className="w-4 h-4" />}
        {isPositive ? '+' : ''}{delta.toFixed(1)}%
      </div>
    );
  };

  const isLoading = authLoading || clinicsLoading || leaderboardLoading || kpisLoading;

  // If AM role, wait for redirect (show loading)
  if (role === 'am') {
    return (
      <div className="flex flex-col h-full">
        <div className="bg-gradient-to-r from-primary to-secondary px-4 py-6 text-primary-foreground">
          <Skeleton className="h-8 w-48 bg-primary-foreground/20" />
        </div>
        <div className="p-4 space-y-4">
          <Skeleton className="h-32 w-full" />
          <Skeleton className="h-48 w-full" />
        </div>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="flex flex-col h-full">
        <div className="bg-gradient-to-r from-primary to-secondary px-4 py-6 text-primary-foreground">
          <Skeleton className="h-8 w-48 bg-primary-foreground/20" />
        </div>
        <div className="p-4 space-y-4">
          <Skeleton className="h-32 w-full" />
          <Skeleton className="h-48 w-full" />
        </div>
      </div>
    );
  }

  if (!primaryClinic) {
    return (
      <div className="flex flex-col h-full">
        <div className="bg-gradient-to-r from-primary to-secondary px-4 py-6 text-primary-foreground">
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Building2 className="w-6 h-6" />
            La mia Clinica
          </h1>
        </div>
        <div className="flex-1 flex items-center justify-center p-4">
          <div className="text-center">
            <AlertCircle className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
            <h2 className="text-xl font-semibold mb-2">Nessuna clinica associata</h2>
            <p className="text-muted-foreground">
              Non sei ancora associato a una clinica.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="bg-gradient-to-r from-primary to-secondary px-4 py-6 text-primary-foreground">
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <Building2 className="w-6 h-6" />
          La mia Clinica
        </h1>
        <div className="flex items-center justify-between mt-2">
          <p className="text-sm opacity-90">{primaryClinic.name}</p>
          {clinicRank && (
            <Badge className="bg-primary-foreground/20 text-primary-foreground border-0">
              <Trophy className="w-3 h-3 mr-1" />
              Posizione #{clinicRank}
            </Badge>
          )}
        </div>
      </div>

      {/* Content */}
      <ScrollArea className="flex-1">
        <div className="p-4 space-y-4">
          <KpiDataNote />

          {/* Baseline Card */}
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm flex items-center gap-2 text-muted-foreground">
                <Target className="w-4 h-4" />
                Baseline ({formatPeriod(baseline) || 'Non disponibile'})
              </CardTitle>
            </CardHeader>
            <CardContent>
              {baseline ? (
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-xs text-muted-foreground">Ticket Ftt</p>
                    <p className="text-xl font-bold text-foreground">
                      €{Number(baseline.ticket_medio_accettato || 0).toFixed(0)}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Accept PV</p>
                    <p className="text-xl font-bold text-foreground">
                      {Number(baseline.accept_pv_percentage || 0).toFixed(1)}%
                    </p>
                  </div>
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">
                  Dati baseline non ancora disponibili
                </p>
              )}
            </CardContent>
          </Card>

          {/* Cumulative Average Card */}
          <Card className={cn(score !== null && score > 0 && "border-emerald-500/30 bg-emerald-500/5")}>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-primary" />
                Media Cumulativa ({detections.length} {detections.length === 1 ? 'mese' : 'mesi'})
              </CardTitle>
              {periodRange && (
                <p className="text-xs text-muted-foreground">{periodRange}</p>
              )}
            </CardHeader>
            <CardContent>
              {detections.length > 0 ? (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-xs text-muted-foreground">Media Ticket Ftt</p>
                      <p className="text-xl font-bold text-foreground">
                        €{cumulativeTicket !== null ? cumulativeTicket.toFixed(0) : '—'}
                      </p>
                      {formatDelta(deltaTicket)}
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Media Accept PV</p>
                      <p className="text-xl font-bold text-foreground">
                        {cumulativeAccept !== null ? `${cumulativeAccept.toFixed(1)}%` : '—'}
                      </p>
                      {formatDelta(deltaAccept)}
                    </div>
                  </div>

                  {/* Score */}
                  {score !== null && (
                    <div className="border-t pt-4">
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-muted-foreground">Score Totale</span>
                        <Badge 
                          variant="outline"
                          className={cn(
                            "text-lg font-bold",
                            score > 10 && "border-emerald-500 bg-emerald-500/10 text-emerald-700",
                            score > 0 && score <= 10 && "border-emerald-400 bg-emerald-400/10 text-emerald-600",
                            score < 0 && score >= -10 && "border-orange-400 bg-orange-400/10 text-orange-600",
                            score < -10 && "border-destructive bg-destructive/10 text-destructive"
                          )}
                        >
                          {score > 0 ? '+' : ''}{score.toFixed(1)}%
                        </Badge>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">
                  Nessuna rilevazione disponibile
                </p>
              )}
            </CardContent>
          </Card>

          {/* Historical Table - Shows cumulative progression */}
          {detections.length > 0 && (
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm text-muted-foreground">
                  Progressione Cumulativa
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-0">
                <div className="overflow-x-auto -mx-4 sm:mx-0">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Periodo</TableHead>
                        <TableHead className="text-right">Mesi</TableHead>
                        <TableHead className="text-right">Media Ticket</TableHead>
                        <TableHead className="text-right">Media Accept</TableHead>
                        <TableHead className="text-right">Score</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {detections.map((detection, index) => {
                        // Calculate cumulative average up to this point
                        const detectionsUpToNow = detections.slice(0, index + 1);
                        const ticketSum = detectionsUpToNow
                          .filter(d => d.ticket_medio_accettato !== null)
                          .reduce((acc, d) => acc + Number(d.ticket_medio_accettato || 0), 0);
                        const acceptSum = detectionsUpToNow
                          .filter(d => d.accept_pv_percentage !== null)
                          .reduce((acc, d) => acc + Number(d.accept_pv_percentage || 0), 0);
                        
                        const ticketCount = detectionsUpToNow.filter(d => d.ticket_medio_accettato !== null).length;
                        const acceptCount = detectionsUpToNow.filter(d => d.accept_pv_percentage !== null).length;
                        
                        const avgTicket = ticketCount > 0 ? ticketSum / ticketCount : null;
                        const avgAccept = acceptCount > 0 ? acceptSum / acceptCount : null;

                        const dTicket = calculateDelta(
                          baseline?.ticket_medio_accettato ? Number(baseline.ticket_medio_accettato) : null,
                          avgTicket
                        );
                        const dAccept = calculateDelta(
                          baseline?.accept_pv_percentage ? Number(baseline.accept_pv_percentage) : null,
                          avgAccept
                        );
                        const dScore = dTicket !== null && dAccept !== null
                          ? (dTicket * 0.70) + (dAccept * 0.30)
                          : null;

                        return (
                          <TableRow key={detection.id}>
                            <TableCell className="font-medium">
                              {formatPeriod(detection)}
                            </TableCell>
                            <TableCell className="text-right text-muted-foreground">
                              {index + 1}
                            </TableCell>
                            <TableCell className="text-right">
                              €{avgTicket !== null ? avgTicket.toFixed(0) : '—'}
                            </TableCell>
                            <TableCell className="text-right">
                              {avgAccept !== null ? `${avgAccept.toFixed(1)}%` : '—'}
                            </TableCell>
                            <TableCell className="text-right">
                              {dScore !== null ? (
                                <span className={cn(
                                  "font-medium",
                                  dScore > 0 && "text-emerald-600",
                                  dScore < 0 && "text-destructive"
                                )}>
                                  {dScore > 0 ? '+' : ''}{dScore.toFixed(1)}%
                                </span>
                              ) : '—'}
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Formula note */}
          <p className="text-xs text-muted-foreground text-center">
            Score = (Δ% Ticket Ftt × 0.70) + (Δ% Accept PV × 0.30) — Media cumulativa vs Baseline
          </p>
        </div>
      </ScrollArea>
    </div>
  );
};

export default Leaderboard;
