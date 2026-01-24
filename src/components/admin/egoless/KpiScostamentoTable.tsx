import { useMemo } from "react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { TrendingUp, TrendingDown, Minus, Trophy } from "lucide-react";
import { cn } from "@/lib/utils";
import KpiDataNote from "@/components/kpi/KpiDataNote";

interface KpiData {
  id: string;
  clinic_id: string;
  month_number: number;
  year: number;
  ticket_medio_accettato: number | null;
  accept_pv_percentage: number | null;
  is_baseline: boolean;
  clinic?: { name: string } | null;
}

interface ClinicScostamento {
  clinicId: string;
  clinicName: string;
  baselineTicket: number | null;
  baselineAccept: number | null;
  baselinePeriod: string | null;
  currentTicket: number | null;
  currentAccept: number | null;
  currentPeriod: string | null;
  deltaTicketPct: number | null;
  deltaAcceptPct: number | null;
  score: number;
}

interface KpiScostamentoTableProps {
  kpis: KpiData[];
  months: string[];
}

const MONTHS = [
  "Gen", "Feb", "Mar", "Apr", "Mag", "Giu",
  "Lug", "Ago", "Set", "Ott", "Nov", "Dic"
];

const calculateDeltaPercent = (baseline: number | null, current: number | null): number | null => {
  if (baseline === null || current === null || baseline === 0) return null;
  return ((current - baseline) / baseline) * 100;
};

const calculateScore = (deltaTicket: number | null, deltaAccept: number | null): number => {
  const ticketScore = deltaTicket ?? 0;
  const acceptScore = deltaAccept ?? 0;
  return (ticketScore * 0.7) + (acceptScore * 0.3);
};

export const KpiScostamentoTable = ({ kpis, months }: KpiScostamentoTableProps) => {
  const scostamenti = useMemo(() => {
    // Group KPIs by clinic
    const byClinic = new Map<string, KpiData[]>();
    
    kpis.forEach(kpi => {
      const existing = byClinic.get(kpi.clinic_id) || [];
      existing.push(kpi);
      byClinic.set(kpi.clinic_id, existing);
    });

    const results: ClinicScostamento[] = [];

    byClinic.forEach((clinicKpis, clinicId) => {
      // Find baseline
      const baseline = clinicKpis.find(k => k.is_baseline);
      
      // Get all non-baseline KPIs and find the LATEST one (media mobile a 5 mesi)
      const nonBaseline = clinicKpis.filter(k => !k.is_baseline);
      const sortedNonBaseline = nonBaseline.sort((a, b) => {
        const dateA = a.year * 100 + a.month_number;
        const dateB = b.year * 100 + b.month_number;
        return dateB - dateA; // Descending
      });
      const latestKpi = sortedNonBaseline[0] || null;
      
      const clinicName = clinicKpis[0]?.clinic?.name || 'Clinica';

      const baselineTicket = baseline?.ticket_medio_accettato ?? null;
      const baselineAccept = baseline?.accept_pv_percentage ?? null;
      
      // Use LATEST period values
      const currentTicket = latestKpi?.ticket_medio_accettato ?? null;
      const currentAccept = latestKpi?.accept_pv_percentage ?? null;

      const deltaTicketPct = calculateDeltaPercent(baselineTicket, currentTicket);
      const deltaAcceptPct = calculateDeltaPercent(baselineAccept, currentAccept);
      const score = calculateScore(deltaTicketPct, deltaAcceptPct);

      // Format periods for display
      let baselinePeriod: string | null = null;
      if (baseline) {
        baselinePeriod = `${MONTHS[baseline.month_number - 1]} ${baseline.year}`;
      }
      
      let currentPeriod: string | null = null;
      if (latestKpi) {
        currentPeriod = `${MONTHS[latestKpi.month_number - 1]} ${latestKpi.year}`;
      }

      results.push({
        clinicId,
        clinicName,
        baselineTicket,
        baselineAccept,
        baselinePeriod,
        currentTicket,
        currentAccept,
        currentPeriod,
        deltaTicketPct,
        deltaAcceptPct,
        score,
      });
    });

    // Sort by score descending
    return results.sort((a, b) => b.score - a.score);
  }, [kpis]);

  const getRankBadge = (index: number) => {
    if (index === 0) return <span className="text-xl">🥇</span>;
    if (index === 1) return <span className="text-xl">🥈</span>;
    if (index === 2) return <span className="text-xl">🥉</span>;
    return <span className="text-muted-foreground font-medium">{index + 1}</span>;
  };

  const getDeltaDisplay = (delta: number | null) => {
    if (delta === null) return <span className="text-muted-foreground">—</span>;
    
    const isPositive = delta > 0;
    const isNegative = delta < 0;
    
    return (
      <div className={cn(
        "flex items-center gap-1 font-medium",
        isPositive && "text-green-600",
        isNegative && "text-red-600",
        !isPositive && !isNegative && "text-muted-foreground"
      )}>
        {isPositive && <TrendingUp className="w-4 h-4" />}
        {isNegative && <TrendingDown className="w-4 h-4" />}
        {!isPositive && !isNegative && <Minus className="w-4 h-4" />}
        {isPositive && "+"}
        {delta.toFixed(1)}%
      </div>
    );
  };

  const getScoreDisplay = (score: number) => {
    const isPositive = score > 0;
    const isNegative = score < 0;
    const isHigh = Math.abs(score) > 10;
    
    return (
      <Badge 
        variant="outline"
        className={cn(
          "font-bold",
          isPositive && isHigh && "bg-green-100 text-green-800 border-green-300",
          isPositive && !isHigh && "bg-green-50 text-green-700 border-green-200",
          isNegative && isHigh && "bg-red-100 text-red-800 border-red-300",
          isNegative && !isHigh && "bg-red-50 text-red-700 border-red-200",
          !isPositive && !isNegative && "bg-muted"
        )}
      >
        {isPositive && "+"}
        {score.toFixed(1)}
      </Badge>
    );
  };

  if (scostamenti.length === 0) {
    return (
      <div className="text-center py-12 text-muted-foreground">
        <Trophy className="w-12 h-12 mx-auto mb-4 opacity-50" />
        <p>Nessun dato disponibile per calcolare lo scostamento.</p>
        <p className="text-sm mt-2">Importa i dati baseline e almeno una rilevazione.</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <KpiDataNote />
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-12 text-center">#</TableHead>
            <TableHead>Clinica</TableHead>
            <TableHead className="text-right">Baseline Ticket</TableHead>
            <TableHead className="text-right">Ultimo Ticket</TableHead>
            <TableHead className="text-center">Δ% Ticket</TableHead>
            <TableHead className="text-right">Baseline Accept</TableHead>
            <TableHead className="text-right">Ultimo Accept</TableHead>
            <TableHead className="text-center">Δ% Accept</TableHead>
            <TableHead className="text-center">Score</TableHead>
            <TableHead className="text-center">Periodo</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {scostamenti.map((item, index) => (
            <TableRow key={item.clinicId} className={index < 3 ? "bg-muted/30" : ""}>
              <TableCell className="text-center">
                {getRankBadge(index)}
              </TableCell>
              <TableCell className="font-medium">
                {item.clinicName}
              </TableCell>
              <TableCell className="text-right">
                {item.baselineTicket ? `€${item.baselineTicket.toFixed(0)}` : '—'}
              </TableCell>
              <TableCell className="text-right">
                {item.currentTicket ? `€${item.currentTicket.toFixed(0)}` : '—'}
              </TableCell>
              <TableCell className="text-center">
                {getDeltaDisplay(item.deltaTicketPct)}
              </TableCell>
              <TableCell className="text-right">
                {item.baselineAccept ? `${item.baselineAccept.toFixed(1)}%` : '—'}
              </TableCell>
              <TableCell className="text-right">
                {item.currentAccept ? `${item.currentAccept.toFixed(1)}%` : '—'}
              </TableCell>
              <TableCell className="text-center">
                {getDeltaDisplay(item.deltaAcceptPct)}
              </TableCell>
              <TableCell className="text-center">
                {getScoreDisplay(item.score)}
              </TableCell>
              <TableCell className="text-muted-foreground text-sm text-center">
                {item.currentPeriod || '—'}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      
      <div className="text-xs text-muted-foreground text-center border-t pt-4">
        <strong>Formula Score:</strong> (Δ% Ticket Ftt × 0.70) + (Δ% Accept PV × 0.30) — Ultimo periodo vs Baseline (media mobile 5 mesi)
      </div>
    </div>
  );
};
