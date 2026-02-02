import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  TrendingUp,
  TrendingDown,
  Minus,
  Trophy,
  AlertTriangle,
  Info,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useWeeklyLeaderboard, useAvailableWeeklyPeriods } from "@/hooks/useWeeklyKpi";

const MONTHS = [
  "Gennaio", "Febbraio", "Marzo", "Aprile", "Maggio", "Giugno",
  "Luglio", "Agosto", "Settembre", "Ottobre", "Novembre", "Dicembre"
];

const WeeklyLeaderboard = () => {
  const currentYear = new Date().getFullYear();
  const currentMonth = new Date().getMonth() + 1;
  
  const [year, setYear] = useState(currentYear);
  const [month, setMonth] = useState(currentMonth);

  const { data: availablePeriods } = useAvailableWeeklyPeriods();
  const { data: leaderboard, isLoading } = useWeeklyLeaderboard(year, month);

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
        {isPositive && <TrendingUp className="w-4 h-4" />}
        {isNegative && <TrendingDown className="w-4 h-4" />}
        {!isPositive && !isNegative && <Minus className="w-4 h-4" />}
        {isPositive ? '+' : ''}{delta.toFixed(1)}%
      </div>
    );
  };

  const getRankIcon = (rank: number) => {
    if (rank === 1) return <Trophy className="w-5 h-5 text-yellow-500" />;
    if (rank === 2) return <Trophy className="w-5 h-5 text-gray-400" />;
    if (rank === 3) return <Trophy className="w-5 h-5 text-amber-700" />;
    return <span className="text-muted-foreground font-medium">{rank}</span>;
  };

  const getTrendBadge = (score: number | undefined) => {
    if (score === undefined) return null;
    if (score > 5) {
      return <Badge className="bg-emerald-500/10 text-emerald-600 border-emerald-500/30">In crescita</Badge>;
    }
    if (score >= -2) {
      return <Badge variant="outline" className="text-muted-foreground">Stabile</Badge>;
    }
    return <Badge variant="outline" className="bg-amber-500/10 text-amber-600 border-amber-500/30">In calo</Badge>;
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-96 w-full" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Disclaimer */}
      <Alert className="border-blue-500/30 bg-blue-500/5">
        <Info className="h-4 w-4 text-blue-600" />
        <AlertDescription className="text-blue-600">
          <strong>Trend Settimanale</strong> - Questa classifica mostra le variazioni week-over-week e <strong>non influenza</strong> la classifica ufficiale mensile. Serve a monitorare l'andamento e mantenere alta l'attenzione.
        </AlertDescription>
      </Alert>

      {/* Period Selection */}
      <div className="flex flex-wrap gap-4">
        <div className="flex items-center gap-2">
          <span className="text-sm text-muted-foreground">Anno:</span>
          <Select value={String(year)} onValueChange={(v) => setYear(Number(v))}>
            <SelectTrigger className="w-24">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="2025">2025</SelectItem>
              <SelectItem value="2026">2026</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-sm text-muted-foreground">Mese:</span>
          <Select value={String(month)} onValueChange={(v) => setMonth(Number(v))}>
            <SelectTrigger className="w-36">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {MONTHS.map((name, idx) => (
                <SelectItem key={idx} value={String(idx + 1)}>{name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {availablePeriods && availablePeriods.length > 0 && (
          <div className="text-xs text-muted-foreground flex items-center gap-1">
            <span>Dati disponibili:</span>
            {availablePeriods.slice(0, 3).map((p, idx) => (
              <Badge key={idx} variant="secondary" className="text-xs">
                {MONTHS[p.month - 1].slice(0, 3)} {p.year}
              </Badge>
            ))}
          </div>
        )}
      </div>

      {/* Leaderboard Table */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-primary" />
            Classifica Trend Settimanale
          </CardTitle>
          <CardDescription>
            {MONTHS[month - 1]} {year} - Ordinata per variazione week-over-week
          </CardDescription>
        </CardHeader>
        <CardContent>
          {!leaderboard || leaderboard.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              <AlertTriangle className="w-12 h-12 mx-auto mb-4 opacity-50" />
              <p>Nessun dato settimanale disponibile per questo periodo</p>
              <p className="text-sm mt-2">Importa i KPI settimanali dalla tab "Import KPI"</p>
            </div>
          ) : (
            <ScrollArea className="h-[500px]">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-16">Pos.</TableHead>
                    <TableHead>Clinica</TableHead>
                    <TableHead>Area</TableHead>
                    <TableHead className="text-right">Ticket Medio</TableHead>
                    <TableHead className="text-right">Accept PV</TableHead>
                    <TableHead className="text-right">Δ Ticket</TableHead>
                    <TableHead className="text-right">Δ Accept</TableHead>
                    <TableHead>Trend</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {leaderboard.map((clinic) => (
                    <TableRow 
                      key={clinic.id}
                      className={cn(
                        clinic.rank && clinic.rank <= 3 && "bg-yellow-500/5",
                        clinic.alert_triggered && "bg-red-500/5"
                      )}
                    >
                      <TableCell className="text-center">
                        {getRankIcon(clinic.rank || 0)}
                      </TableCell>
                      <TableCell className="font-medium">
                        {clinic.clinic?.name || '-'}
                        {clinic.alert_triggered && (
                          <AlertTriangle className="w-4 h-4 text-amber-500 inline ml-2" />
                        )}
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        {clinic.clinic?.area || '-'}
                      </TableCell>
                      <TableCell className="text-right font-medium">
                        €{clinic.ticket_medio?.toFixed(0) || '-'}
                      </TableCell>
                      <TableCell className="text-right font-medium">
                        {clinic.accept_pv?.toFixed(1) || '-'}%
                      </TableCell>
                      <TableCell className="text-right">
                        {formatDelta(clinic.delta_ticket_pct)}
                      </TableCell>
                      <TableCell className="text-right">
                        {formatDelta(clinic.delta_accept_pct)}
                      </TableCell>
                      <TableCell>
                        {getTrendBadge(clinic.weekly_score)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </ScrollArea>
          )}
        </CardContent>
      </Card>

      {/* Legend */}
      <div className="flex flex-wrap gap-4 text-xs text-muted-foreground">
        <div className="flex items-center gap-1">
          <TrendingUp className="w-3 h-3 text-emerald-600" />
          <span>Miglioramento vs settimana precedente</span>
        </div>
        <div className="flex items-center gap-1">
          <TrendingDown className="w-3 h-3 text-destructive" />
          <span>Calo vs settimana precedente</span>
        </div>
        <div className="flex items-center gap-1">
          <AlertTriangle className="w-3 h-3 text-amber-500" />
          <span>Alert attivato (sotto soglia)</span>
        </div>
      </div>
    </div>
  );
};

export default WeeklyLeaderboard;
