import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Trophy, Medal, Award, TrendingUp, TrendingDown, Minus } from "lucide-react";
import { useAMClinics } from "@/hooks/useAMClinics";
import KpiDataNote from "@/components/kpi/KpiDataNote";

const getRankBadge = (rank: number | null) => {
  if (rank === null) {
    return <span className="text-muted-foreground">-</span>;
  }
  
  switch (rank) {
    case 1:
      return <Trophy className="w-5 h-5 text-chart-4" />;
    case 2:
      return <Medal className="w-5 h-5 text-muted-foreground" />;
    case 3:
      return <Award className="w-5 h-5 text-chart-3" />;
    default:
      return (
        <span className="w-5 h-5 flex items-center justify-center text-sm font-medium text-muted-foreground">
          {rank}
        </span>
      );
  }
};

const formatDelta = (delta: number | null) => {
  if (delta === null) return <Minus className="w-4 h-4 text-muted-foreground" />;
  
  const isPositive = delta > 0;
  const isNegative = delta < 0;
  
  return (
    <div className={`flex items-center gap-1 ${isPositive ? 'text-chart-2' : isNegative ? 'text-destructive' : 'text-muted-foreground'}`}>
      {isPositive ? <TrendingUp className="w-4 h-4" /> : isNegative ? <TrendingDown className="w-4 h-4" /> : <Minus className="w-4 h-4" />}
      <span className="font-medium">{isPositive ? '+' : ''}{delta.toFixed(1)}%</span>
    </div>
  );
};

const formatScore = (score: number | null) => {
  if (score === null) return <Badge variant="secondary">N/D</Badge>;
  
  const isPositive = score > 0;
  const isNegative = score < 0;
  
  return (
    <Badge 
      variant="outline" 
      className={`${isPositive ? 'bg-chart-2/10 text-chart-2 border-chart-2/30' : isNegative ? 'bg-destructive/10 text-destructive border-destructive/30' : ''}`}
    >
      {isPositive ? '+' : ''}{score.toFixed(1)}%
    </Badge>
  );
};

interface AMKpiTableProps {
  clinicIds?: string[];
}

const AMKpiTable = ({ clinicIds }: AMKpiTableProps) => {
  const { data: clinics, isLoading } = useAMClinics(clinicIds);

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <Skeleton className="h-6 w-48" />
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {[1, 2, 3, 4, 5].map(i => (
              <Skeleton key={i} className="h-12 w-full" />
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!clinics?.length) {
    return (
      <Card>
        <CardContent className="py-8 text-center">
          <p className="text-muted-foreground">Nessuna clinica associata</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <KpiDataNote />
      
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Performance KPI - Le mie Cliniche</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-12 text-center">#</TableHead>
                  <TableHead>Clinica</TableHead>
                  <TableHead className="text-center">Δ Ticket</TableHead>
                  <TableHead className="text-center">Δ Accept</TableHead>
                  <TableHead className="text-center">Score</TableHead>
                  <TableHead className="text-center">Mesi</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {clinics.map((clinic, index) => (
                  <TableRow 
                    key={clinic.clinic_id}
                    className={index < 3 ? 'bg-yellow-50/50' : ''}
                  >
                    <TableCell className="text-center">
                      {getRankBadge(clinic.rank)}
                    </TableCell>
                    <TableCell className="font-medium">{clinic.clinic_name}</TableCell>
                    <TableCell className="text-center">
                      {formatDelta(clinic.deltaTicket)}
                    </TableCell>
                    <TableCell className="text-center">
                      {formatDelta(clinic.deltaAccept)}
                    </TableCell>
                    <TableCell className="text-center">
                      {formatScore(clinic.score)}
                    </TableCell>
                    <TableCell className="text-center text-sm text-muted-foreground">
                      {clinic.monthsCount > 0 ? clinic.monthsCount : '-'}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      <p className="text-xs text-muted-foreground text-center">
        Score = (Δ% Ticket × 0.70) + (Δ% Accept × 0.30) — Media cumulativa vs Baseline
      </p>
    </div>
  );
};

export default AMKpiTable;
