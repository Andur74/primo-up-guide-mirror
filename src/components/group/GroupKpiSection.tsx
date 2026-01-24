import { useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from "@/components/ui/table";
import { TrendingUp, TrendingDown, Minus, Trophy, Target } from "lucide-react";
import { cn } from "@/lib/utils";
import { useClinicKpis, useGroupClinics, EgolessClinicKpi } from "@/hooks/useEgolessProgram";
import KpiDataNote from "@/components/kpi/KpiDataNote";

interface GroupKpiSectionProps {
  groupId: string;
}

interface ClinicScoreData {
  clinicId: string;
  clinicName: string;
  baseline: EgolessClinicKpi | null;
  currentTicket: number | null;
  currentAccept: number | null;
  deltaTicket: number | null;
  deltaAccept: number | null;
  score: number | null;
  latestPeriod: string | null;
}

const MONTH_NAMES = [
  "Gen", "Feb", "Mar", "Apr", "Mag", "Giu",
  "Lug", "Ago", "Set", "Ott", "Nov", "Dic"
];

const GroupKpiSection = ({ groupId }: GroupKpiSectionProps) => {
  const { data: groupClinics, isLoading: clinicsLoading } = useGroupClinics(groupId);
  const { data: allKpis, isLoading: kpisLoading } = useClinicKpis();

  const clinicScores = useMemo(() => {
    if (!groupClinics || !allKpis) return [];

    const clinicIds = groupClinics.map(gc => gc.clinic_id);
    const groupKpis = allKpis.filter(k => clinicIds.includes(k.clinic_id));

    const scores: ClinicScoreData[] = [];

    groupClinics.forEach(gc => {
      const clinicKpis = groupKpis.filter(k => k.clinic_id === gc.clinic_id);
      if (clinicKpis.length === 0) {
        scores.push({
          clinicId: gc.clinic_id,
          clinicName: gc.clinic?.name || 'N/A',
          baseline: null,
          currentTicket: null,
          currentAccept: null,
          deltaTicket: null,
          deltaAccept: null,
          score: null,
          latestPeriod: null,
        });
        return;
      }

      const baseline = clinicKpis.find(k => k.is_baseline);
      const nonBaseline = clinicKpis.filter(k => !k.is_baseline);
      
      // Get the LATEST period (most recent month/year) - media mobile a 5 mesi
      const sortedKpis = nonBaseline.sort((a, b) => {
        const dateA = a.year * 100 + a.month_number;
        const dateB = b.year * 100 + b.month_number;
        return dateB - dateA; // Descending
      });
      const latestKpi = sortedKpis[0] || null;
      
      const currentTicket = latestKpi?.ticket_medio_accettato ? Number(latestKpi.ticket_medio_accettato) : null;
      const currentAccept = latestKpi?.accept_pv_percentage ? Number(latestKpi.accept_pv_percentage) : null;

      let deltaTicket: number | null = null;
      let deltaAccept: number | null = null;
      let score: number | null = null;

      if (baseline && currentTicket !== null && currentAccept !== null) {
        if (baseline.ticket_medio_accettato) {
          deltaTicket = ((currentTicket - Number(baseline.ticket_medio_accettato)) / Number(baseline.ticket_medio_accettato)) * 100;
        }
        if (baseline.accept_pv_percentage) {
          deltaAccept = ((currentAccept - Number(baseline.accept_pv_percentage)) / Number(baseline.accept_pv_percentage)) * 100;
        }
        if (deltaTicket !== null && deltaAccept !== null) {
          score = (deltaTicket * 0.70) + (deltaAccept * 0.30);
        }
      }

      // Format latest period for display
      let latestPeriod: string | null = null;
      if (latestKpi) {
        latestPeriod = `${MONTH_NAMES[latestKpi.month_number - 1]} ${latestKpi.year}`;
      }

      scores.push({
        clinicId: gc.clinic_id,
        clinicName: gc.clinic?.name || 'N/A',
        baseline,
        currentTicket,
        currentAccept,
        deltaTicket,
        deltaAccept,
        score,
        latestPeriod,
      });
    });

    return scores.sort((a, b) => {
      if (a.score === null && b.score === null) return 0;
      if (a.score === null) return 1;
      if (b.score === null) return -1;
      return b.score - a.score;
    });
  }, [groupClinics, allKpis]);

  const getRankBadge = (index: number, hasScore: boolean) => {
    if (!hasScore) return null;
    if (index === 0) return <span className="text-lg">🥇</span>;
    if (index === 1) return <span className="text-lg">🥈</span>;
    if (index === 2) return <span className="text-lg">🥉</span>;
    return <span className="text-sm text-muted-foreground font-medium">#{index + 1}</span>;
  };

  const formatDelta = (delta: number | null) => {
    if (delta === null) return <span className="text-muted-foreground">—</span>;
    const isPositive = delta > 0;
    const isNegative = delta < 0;
    return (
      <div className={cn(
        "flex items-center gap-1 font-medium",
        isPositive && "text-emerald-600",
        isNegative && "text-destructive",
        !isPositive && !isNegative && "text-muted-foreground"
      )}>
        {isPositive && <TrendingUp className="w-3 h-3" />}
        {isNegative && <TrendingDown className="w-3 h-3" />}
        {!isPositive && !isNegative && <Minus className="w-3 h-3" />}
        {isPositive ? '+' : ''}{delta.toFixed(1)}%
      </div>
    );
  };

  const formatScore = (score: number | null) => {
    if (score === null) return <span className="text-muted-foreground">—</span>;
    const isPositive = score > 0;
    const isNegative = score < 0;
    return (
      <Badge 
        variant="outline"
        className={cn(
          "font-bold text-sm",
          isPositive && score >= 10 && "border-emerald-500 bg-emerald-500/10 text-emerald-700",
          isPositive && score < 10 && "border-emerald-400 bg-emerald-400/10 text-emerald-600",
          isNegative && score <= -10 && "border-destructive bg-destructive/10 text-destructive",
          isNegative && score > -10 && "border-orange-400 bg-orange-400/10 text-orange-600",
          !isPositive && !isNegative && "border-muted"
        )}
      >
        {isPositive ? '+' : ''}{score.toFixed(1)}
      </Badge>
    );
  };

  if (clinicsLoading || kpisLoading) {
    return (
      <Card>
        <CardHeader>
          <Skeleton className="h-6 w-40" />
        </CardHeader>
        <CardContent>
          <Skeleton className="h-32 w-full" />
        </CardContent>
      </Card>
    );
  }

  const hasAnyData = clinicScores.some(c => c.baseline || c.latestPeriod);

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-base flex items-center gap-2">
            <Target className="w-4 h-4 text-primary" />
            KPI Gruppo
          </CardTitle>
          {hasAnyData && (
            <div className="flex items-center gap-1 text-xs text-muted-foreground">
              <Trophy className="w-3 h-3" />
              Classifica
            </div>
          )}
        </div>
      </CardHeader>
      <CardContent className="pt-0">
        <KpiDataNote />
        {!hasAnyData ? (
          <div className="text-center py-6 text-muted-foreground">
            <Target className="w-10 h-10 mx-auto mb-2 opacity-50" />
            <p className="text-sm">Nessun dato KPI disponibile</p>
            <p className="text-xs mt-1">I dati verranno mostrati dopo l'import</p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto -mx-4 sm:mx-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-10">#</TableHead>
                    <TableHead>Clinica</TableHead>
                    <TableHead className="text-right">Δ% Ticket</TableHead>
                    <TableHead className="text-right">Δ% Accept</TableHead>
                    <TableHead className="text-right">Score</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {clinicScores.map((clinic, index) => (
                    <TableRow key={clinic.clinicId}>
                      <TableCell className="py-2">
                        {getRankBadge(index, clinic.score !== null)}
                      </TableCell>
                      <TableCell className="py-2 font-medium text-sm">
                        {clinic.clinicName}
                      </TableCell>
                      <TableCell className="py-2 text-right">
                        {formatDelta(clinic.deltaTicket)}
                      </TableCell>
                      <TableCell className="py-2 text-right">
                        {formatDelta(clinic.deltaAccept)}
                      </TableCell>
                      <TableCell className="py-2 text-right">
                        {formatScore(clinic.score)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
            <p className="text-xs text-muted-foreground mt-3 text-center">
              Score = (Δ% Ticket Ftt × 0.70) + (Δ% Accept PV × 0.30) — Ultimo periodo vs Baseline
            </p>
          </>
        )}
      </CardContent>
    </Card>
  );
};

export default GroupKpiSection;
