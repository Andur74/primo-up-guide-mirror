import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { TrendingUp, TrendingDown, Minus } from "lucide-react";
import { GroupDetail } from "@/hooks/useOkrReports";

interface OkrGroupDetailTableProps {
  groups: GroupDetail[];
}

const OkrGroupDetailTable = ({ groups }: OkrGroupDetailTableProps) => {
  const formatPercent = (value: number | null | undefined) => {
    if (value === null || value === undefined) return '—';
    return `${(value * 100).toFixed(1)}%`;
  };

  const getKr3Badge = (status: string) => {
    switch (status) {
      case 'strong':
        return <Badge variant="default" className="bg-primary">Strong</Badge>;
      case 'partial':
        return <Badge variant="secondary">Partial</Badge>;
      case 'weak':
        return <Badge variant="outline" className="text-destructive border-destructive">Weak</Badge>;
      default:
        return <Badge variant="outline">—</Badge>;
    }
  };

  const getTrendIcon = (delta: number | null) => {
    if (delta === null) return <Minus className="w-4 h-4 text-muted-foreground" />;
    if (delta > 0) return <TrendingUp className="w-4 h-4 text-primary" />;
    if (delta < 0) return <TrendingDown className="w-4 h-4 text-destructive" />;
    return <Minus className="w-4 h-4 text-muted-foreground" />;
  };

  if (!groups || groups.length === 0) {
    return (
      <div className="text-center py-8 text-muted-foreground">
        Nessun dato di gruppo disponibile
      </div>
    );
  }

  return (
    <div className="border rounded-lg overflow-hidden">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Gruppo</TableHead>
            <TableHead>Tutor</TableHead>
            <TableHead className="text-center">Cliniche</TableHead>
            <TableHead className="text-center">Partecipazione</TableHead>
            <TableHead className="text-center">Quality Score</TableHead>
            <TableHead className="text-center">Report</TableHead>
            <TableHead className="text-center">IA Score</TableHead>
            <TableHead className="text-center">Δ Ticket</TableHead>
            <TableHead className="text-center">KR3</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {groups.map((group) => (
            <TableRow key={group.group_id}>
              <TableCell className="font-medium">{group.group_name}</TableCell>
              <TableCell>{group.tutor_name || '—'}</TableCell>
              <TableCell className="text-center">{group.clinics_count}</TableCell>
              <TableCell className="text-center">{formatPercent(group.participation_rate)}</TableCell>
              <TableCell className="text-center">
                <div className="flex flex-col items-center">
                  <span className="font-medium">{group.quality_score?.toFixed(0) || '—'}%</span>
                  {(group.avg_theme_coverage || group.avg_engagement || group.avg_method_adherence) && (
                    <div className="flex gap-1 mt-1">
                      {group.avg_theme_coverage && (
                        <span className="text-xs text-muted-foreground" title="Tema">
                          T:{group.avg_theme_coverage.toFixed(1)}
                        </span>
                      )}
                      {group.avg_engagement && (
                        <span className="text-xs text-muted-foreground" title="Engagement">
                          E:{group.avg_engagement.toFixed(1)}
                        </span>
                      )}
                      {group.avg_method_adherence && (
                        <span className="text-xs text-muted-foreground" title="Metodo">
                          M:{group.avg_method_adherence.toFixed(1)}
                        </span>
                      )}
                    </div>
                  )}
                </div>
              </TableCell>
              <TableCell className="text-center">{formatPercent(group.report_rate)}</TableCell>
              <TableCell className="text-center font-medium">
                {(group.ia_score * 100).toFixed(0)}%
              </TableCell>
              <TableCell className="text-center">
                <div className="flex items-center justify-center gap-1">
                  {getTrendIcon(group.ticket_delta)}
                  {group.ticket_delta !== null && (
                    <span className={group.ticket_delta > 0 ? 'text-primary' : group.ticket_delta < 0 ? 'text-destructive' : ''}>
                      {group.ticket_delta > 0 ? '+' : ''}{group.ticket_delta?.toFixed(1)}%
                    </span>
                  )}
                </div>
              </TableCell>
              <TableCell className="text-center">
                {getKr3Badge(group.kr3_status)}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
};

export default OkrGroupDetailTable;
