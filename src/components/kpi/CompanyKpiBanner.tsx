import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Building, TrendingUp, TrendingDown, Minus, Target } from "lucide-react";
import { cn } from "@/lib/utils";
import { useCompanyKpi } from "@/hooks/useCompanyKpi";

interface CompanyKpiBannerProps {
  compact?: boolean;
  className?: string;
}

const CompanyKpiBanner = ({ compact = false, className }: CompanyKpiBannerProps) => {
  const { data: companyKpi, isLoading } = useCompanyKpi();

  if (isLoading) {
    return <Skeleton className={cn("h-20 w-full rounded-lg", className)} />;
  }

  if (!companyKpi || companyKpi.clinics_with_baseline === 0) {
    return null;
  }

  const { score, delta_ticket, delta_accept, clinics_with_data, total_months } = companyKpi;
  const hasData = score !== null;

  const getScoreColor = (score: number | null) => {
    if (score === null) return "text-muted-foreground";
    if (score > 10) return "text-emerald-600";
    if (score > 0) return "text-emerald-500";
    if (score > -10) return "text-orange-500";
    return "text-destructive";
  };

  const getDeltaIcon = (delta: number | null) => {
    if (delta === null) return <Minus className="w-3 h-3" />;
    if (delta > 0) return <TrendingUp className="w-3 h-3 text-emerald-500" />;
    if (delta < 0) return <TrendingDown className="w-3 h-3 text-destructive" />;
    return <Minus className="w-3 h-3" />;
  };

  if (compact) {
    return (
      <Card className={cn("border-primary/20 bg-gradient-to-r from-primary/5 to-secondary/5", className)}>
        <CardContent className="py-3 px-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
                <Building className="w-4 h-4 text-primary" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Performance Aziendale</p>
                <p className="text-sm font-medium text-foreground">
                  {clinics_with_data} cliniche • {total_months} {total_months === 1 ? 'mese' : 'mesi'}
                </p>
              </div>
            </div>
            {hasData && (
              <Badge 
                variant="outline" 
                className={cn(
                  "text-lg font-bold",
                  score && score > 0 && "border-emerald-500 bg-emerald-500/10",
                  score && score < 0 && "border-destructive bg-destructive/10"
                )}
              >
                <span className={getScoreColor(score)}>
                  {score! > 0 ? '+' : ''}{score!.toFixed(1)}%
                </span>
              </Badge>
            )}
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className={cn("border-primary/30 bg-gradient-to-r from-primary/5 via-background to-secondary/5", className)}>
      <CardContent className="py-4">
        <div className="flex items-center gap-2 mb-3">
          <Building className="w-5 h-5 text-primary" />
          <h3 className="font-semibold text-foreground">Performance Aziendale</h3>
          <Badge variant="secondary" className="ml-auto text-xs">
            {clinics_with_data} cliniche
          </Badge>
        </div>

        <div className="grid grid-cols-3 gap-4">
          {/* Baseline */}
          <div className="text-center">
            <p className="text-xs text-muted-foreground mb-1">Baseline</p>
            <div className="space-y-1">
              <p className="text-sm font-medium">
                €{companyKpi.baseline_ticket?.toFixed(0) || '—'}
              </p>
              <p className="text-xs text-muted-foreground">
                {companyKpi.baseline_accept?.toFixed(1) || '—'}%
              </p>
            </div>
          </div>

          {/* Current (Cumulative Average) */}
          <div className="text-center">
            <p className="text-xs text-muted-foreground mb-1">
              Media ({total_months} {total_months === 1 ? 'mese' : 'mesi'})
            </p>
            <div className="space-y-1">
              <div className="flex items-center justify-center gap-1">
                <p className="text-sm font-medium">
                  €{companyKpi.current_ticket?.toFixed(0) || '—'}
                </p>
                {getDeltaIcon(delta_ticket)}
              </div>
              <div className="flex items-center justify-center gap-1">
                <p className="text-xs text-muted-foreground">
                  {companyKpi.current_accept?.toFixed(1) || '—'}%
                </p>
                {getDeltaIcon(delta_accept)}
              </div>
            </div>
          </div>

          {/* Score */}
          <div className="text-center">
            <p className="text-xs text-muted-foreground mb-1">Score</p>
            {hasData ? (
              <p className={cn("text-xl font-bold", getScoreColor(score))}>
                {score! > 0 ? '+' : ''}{score!.toFixed(1)}%
              </p>
            ) : (
              <p className="text-sm text-muted-foreground">—</p>
            )}
          </div>
        </div>

        {/* Deltas row */}
        {hasData && (
          <div className="flex justify-center gap-6 mt-3 pt-3 border-t border-border">
            <div className="flex items-center gap-1 text-xs">
              <span className="text-muted-foreground">Δ Ticket:</span>
              <span className={cn(
                "font-medium",
                delta_ticket && delta_ticket > 0 && "text-emerald-600",
                delta_ticket && delta_ticket < 0 && "text-destructive"
              )}>
                {delta_ticket !== null ? `${delta_ticket > 0 ? '+' : ''}${delta_ticket.toFixed(1)}%` : '—'}
              </span>
            </div>
            <div className="flex items-center gap-1 text-xs">
              <span className="text-muted-foreground">Δ Accept:</span>
              <span className={cn(
                "font-medium",
                delta_accept && delta_accept > 0 && "text-emerald-600",
                delta_accept && delta_accept < 0 && "text-destructive"
              )}>
                {delta_accept !== null ? `${delta_accept > 0 ? '+' : ''}${delta_accept.toFixed(1)}%` : '—'}
              </span>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default CompanyKpiBanner;
