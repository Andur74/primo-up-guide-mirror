import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { TrendingUp, TrendingDown, Minus, Users, Target, BarChart3 } from "lucide-react";
import { OkrMonthlyReport, getMonthName } from "@/hooks/useOkrReports";

interface OkrReportCardProps {
  report: OkrMonthlyReport;
  onClick?: () => void;
  compact?: boolean;
}

const OkrReportCard = ({ report, onClick, compact = false }: OkrReportCardProps) => {
  const formatPercent = (value: number | null) => {
    if (value === null || value === undefined) return '—';
    return `${value.toFixed(1)}%`;
  };

  const formatDelta = (value: number | null) => {
    if (value === null || value === undefined) return null;
    const isPositive = value > 0;
    const isNegative = value < 0;
    return {
      value: `${isPositive ? '+' : ''}${value.toFixed(1)}%`,
      isPositive,
      isNegative,
    };
  };

  const ticketDelta = formatDelta(report.kr1_company_ticket_delta);
  const kr3 = report.kr3_company_distribution as Record<string, number> | null;

  if (compact) {
    return (
      <Card 
        className="cursor-pointer hover:border-primary/50 transition-colors"
        onClick={onClick}
      >
        <CardContent className="p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                <Target className="w-5 h-5 text-primary" />
              </div>
              <div>
                <h3 className="font-semibold">
                  {getMonthName(report.month_number)} {report.year}
                </h3>
                <p className="text-sm text-muted-foreground">
                  Report OKR mensile
                </p>
              </div>
            </div>
            
            <div className="flex items-center gap-4">
              <div className="text-right">
                <p className="text-xs text-muted-foreground">Ticket</p>
                <div className="flex items-center gap-1">
                  <span className="font-medium">
                    €{report.kr1_company_ticket_value?.toFixed(0) || '—'}
                  </span>
                  {ticketDelta && (
                    <span className={ticketDelta.isPositive ? 'text-primary' : ticketDelta.isNegative ? 'text-destructive' : ''}>
                      {ticketDelta.isPositive ? <TrendingUp className="w-3 h-3" /> : 
                       ticketDelta.isNegative ? <TrendingDown className="w-3 h-3" /> : 
                       <Minus className="w-3 h-3" />}
                    </span>
                  )}
                </div>
              </div>
              
              <Badge variant={report.report_status === 'sent' ? 'default' : 'secondary'}>
                {report.report_status === 'sent' ? 'Inviato' : 
                 report.report_status === 'failed' ? 'Errore' : 'Generato'}
              </Badge>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card onClick={onClick} className={onClick ? 'cursor-pointer hover:border-primary/50 transition-colors' : ''}>
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <Target className="w-5 h-5 text-primary" />
            {getMonthName(report.month_number)} {report.year}
          </CardTitle>
          <Badge variant={report.report_status === 'sent' ? 'default' : 'secondary'}>
            {report.report_status === 'sent' ? 'Inviato' : 
             report.report_status === 'failed' ? 'Errore' : 'Generato'}
          </Badge>
        </div>
      </CardHeader>
      
      <CardContent className="space-y-4">
        {/* KR1 - Ticket */}
        <div className="p-3 bg-muted/30 rounded-lg">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium flex items-center gap-2">
              <BarChart3 className="w-4 h-4" />
              KR1 - Ticket Fatturato
            </span>
            {ticketDelta && (
              <span className={`text-sm font-medium ${ticketDelta.isPositive ? 'text-primary' : ticketDelta.isNegative ? 'text-destructive' : 'text-muted-foreground'}`}>
                {ticketDelta.value}
              </span>
            )}
          </div>
          <p className="text-2xl font-bold">
            €{report.kr1_company_ticket_value?.toFixed(0) || '—'}
          </p>
        </div>

        {/* KR2 - Allenamento */}
        <div className="p-3 bg-muted/30 rounded-lg">
          <span className="text-sm font-medium flex items-center gap-2 mb-3">
            <Users className="w-4 h-4" />
            KR2 - Allenamento Reale
          </span>
          <div className="grid grid-cols-3 gap-2 text-center">
            <div>
              <p className="text-xs text-muted-foreground">Partecipazione</p>
              <p className="font-semibold">{formatPercent(report.kr2_participation_rate_company)}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Quality Score</p>
              <p className="font-semibold">{formatPercent(report.kr2_quality_rate_company)}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Report</p>
              <p className="font-semibold">{formatPercent(report.kr2_report_rate_company)}</p>
            </div>
          </div>
          <p className="text-xs text-muted-foreground text-center mt-2">
            Il Quality Score ora include: copertura tema, engagement, aderenza metodo
          </p>
        </div>

        {/* KR3 - Coerenza (aggregato) */}
        {kr3 && (
          <div className="p-3 bg-muted/30 rounded-lg">
            <span className="text-sm font-medium mb-3 block">
              KR3 - Coerenza Metodo
            </span>
            <div className="flex gap-2">
              <Badge variant="default" className="bg-primary">
                Strong {kr3.strong?.toFixed(0) || 0}%
              </Badge>
              <Badge variant="secondary">
                Partial {kr3.partial?.toFixed(0) || 0}%
              </Badge>
              <Badge variant="outline">
                Weak {kr3.weak?.toFixed(0) || 0}%
              </Badge>
            </div>
          </div>
        )}

        {/* KR4 - Efficacia Tutor */}
        {report.kr4_avg_group_score !== null && (
          <div className="p-3 bg-muted/30 rounded-lg">
            <span className="text-sm font-medium mb-2 block">
              KR4 - Efficacia Tutor
            </span>
            <p className="text-xl font-bold">
              Score medio: {report.kr4_avg_group_score?.toFixed(1) || '—'}
            </p>
          </div>
        )}

        {/* Sessions info */}
        <div className="text-xs text-muted-foreground text-center pt-2 border-t">
          {report.kr2_sessions_completed}/{report.kr2_sessions_total} sessioni completate
        </div>
      </CardContent>
    </Card>
  );
};

export default OkrReportCard;
