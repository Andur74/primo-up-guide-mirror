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
import CompanyKpiBanner from "@/components/kpi/CompanyKpiBanner";
import GroupKpiBanner from "@/components/kpi/GroupKpiBanner";

interface GroupKpiSectionProps {
  groupId: string;
}

interface ClinicScoreData {
  clinicId: string;
  clinicName: string;
  baseline: EgolessClinicKpi | null;
  avgTicket: number | null;
  avgAccept: number | null;
  deltaTicket: number | null;
  deltaAccept: number | null;
  score: number | null;
  monthsCount: number;
  periodRange: string | null;
}

const MONTH_NAMES = [
  "Gen", "Feb", "Mar", "Apr", "Mag", "Giu",
  "Lug", "Ago", "Set", "Ott", "Nov", "Dic"
];

// Calculate cumulative average of all non-baseline months
const calculateCumulativeAverage = (
  kpis: EgolessClinicKpi[],
  field: 'ticket_medio_accettato' | 'accept_pv_percentage'
): { average: number | null; count: number } => {
  const sorted = kpis
    .filter(k => !k.is_baseline && k[field] !== null)
    .sort((a, b) => (a.year * 100 + a.month_number) - (b.year * 100 + b.month_number));
  
  if (sorted.length === 0) return { average: null, count: 0 };
  
  const sum = sorted.reduce((acc, kpi) => acc + (Number(kpi[field]) || 0), 0);
  return { average: sum / sorted.length, count: sorted.length };
};

// Get period range string
const getPeriodRange = (kpis: EgolessClinicKpi[]): string | null => {
  const nonBaseline = kpis
    .filter(k => !k.is_baseline)
    .sort((a, b) => (a.year * 100 + a.month_number) - (b.year * 100 + b.month_number));
  
  if (nonBaseline.length === 0) return null;
  
  const first = nonBaseline[0];
  const last = nonBaseline[nonBaseline.length - 1];
  
  const firstPeriod = `${MONTH_NAMES[first.month_number - 1]} ${first.year}`;
  const lastPeriod = `${MONTH_NAMES[last.month_number - 1]} ${last.year}`;
  
  if (nonBaseline.length === 1) return firstPeriod;
  return `${firstPeriod} - ${lastPeriod}`;
};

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
          avgTicket: null,
          avgAccept: null,
          deltaTicket: null,
          deltaAccept: null,
          score: null,
          monthsCount: 0,
          periodRange: null,
        });
        return;
      }

      const baseline = clinicKpis.find(k => k.is_baseline);
      
      // Calculate CUMULATIVE AVERAGE of all non-baseline months
      const ticketResult = calculateCumulativeAverage(clinicKpis, 'ticket_medio_accettato');
      const acceptResult = calculateCumulativeAverage(clinicKpis, 'accept_pv_percentage');

      let deltaTicket: number | null = null;
      let deltaAccept: number | null = null;
      let score: number | null = null;

      if (baseline && ticketResult.average !== null && acceptResult.average !== null) {
        if (baseline.ticket_medio_accettato) {
          deltaTicket = ((ticketResult.average - Number(baseline.ticket_medio_accettato)) / Number(baseline.ticket_medio_accettato)) * 100;
        }
        if (baseline.accept_pv_percentage) {
          deltaAccept = ((acceptResult.average - Number(baseline.accept_pv_percentage)) / Number(baseline.accept_pv_percentage)) * 100;
        }
        if (deltaTicket !== null && deltaAccept !== null) {
          score = (deltaTicket * 0.70) + (deltaAccept * 0.30);
        }
      }

      const periodRange = getPeriodRange(clinicKpis);

      scores.push({
        clinicId: gc.clinic_id,
        clinicName: gc.clinic?.name || 'N/A',
        baseline,
        avgTicket: ticketResult.average,
        avgAccept: acceptResult.average,
        deltaTicket,
        deltaAccept,
        score,
        monthsCount: ticketResult.count,
        periodRange,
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

  const hasAnyData = clinicScores.some(c => c.baseline || c.monthsCount > 0);

  return (
    <div className="space-y-3">
      {/* Compact Company-wide KPI Banner */}
      <CompanyKpiBanner compact />
      
      {/* Group KPI Banner */}
      <GroupKpiBanner groupId={groupId} compact />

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
                    <TableHead className="text-center">Mesi</TableHead>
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
                      <TableCell className="py-2 text-center text-sm text-muted-foreground">
                        {clinic.monthsCount > 0 ? clinic.monthsCount : '—'}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
            <p className="text-xs text-muted-foreground mt-3 text-center">
              Score = (Δ% Ticket Ftt × 0.70) + (Δ% Accept PV × 0.30) — Media cumulativa vs Baseline
            </p>
          </>
        )}
      </CardContent>
    </Card>
  </div>
  );
};

export default GroupKpiSection;
