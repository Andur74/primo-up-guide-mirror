import { useGroupKpi } from "@/hooks/useGroupKpi";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Users, TrendingUp, TrendingDown, Minus } from "lucide-react";

interface GroupKpiBannerProps {
  groupId: string | null | undefined;
  compact?: boolean;
}

const GroupKpiBanner = ({ groupId, compact = false }: GroupKpiBannerProps) => {
  const { data: groupKpi, isLoading } = useGroupKpi(groupId);

  if (isLoading) {
    return <Skeleton className={compact ? "h-20 w-full rounded-lg" : "h-28 w-full rounded-xl"} />;
  }

  if (!groupKpi || groupKpi.score === null) {
    return null;
  }

  const scoreColor = groupKpi.score >= 0 ? 'text-accent' : 'text-destructive';
  const scoreBgColor = groupKpi.score >= 0 ? 'bg-accent/10' : 'bg-destructive/10';
  const ScoreIcon = groupKpi.score > 0 ? TrendingUp : groupKpi.score < 0 ? TrendingDown : Minus;

  if (compact) {
    return (
      <Card className="border-secondary/30 bg-gradient-to-r from-secondary/5 to-secondary/10">
        <CardContent className="py-3 px-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-secondary/20 flex items-center justify-center">
                <Users className="w-4 h-4 text-secondary" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Gruppo {groupKpi.group_name}</p>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-muted-foreground">
                    TM: €{groupKpi.current_ticket?.toFixed(0) || '-'}
                  </span>
                  <span className="text-muted-foreground">|</span>
                  <span className="text-xs text-muted-foreground">
                    ACC: {groupKpi.current_accept?.toFixed(1) || '-'}%
                  </span>
                </div>
              </div>
            </div>
            <div className={`flex items-center gap-1 px-2 py-1 rounded-full ${scoreBgColor}`}>
              <ScoreIcon className={`w-3 h-3 ${scoreColor}`} />
              <span className={`text-sm font-bold ${scoreColor}`}>
                {groupKpi.score >= 0 ? '+' : ''}{groupKpi.score.toFixed(2)}%
              </span>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border-secondary/30">
      <CardContent className="pt-4">
        <div className="flex items-center gap-2 mb-3">
          <Users className="w-5 h-5 text-secondary" />
          <span className="text-sm font-medium">Performance Gruppo {groupKpi.group_name}</span>
        </div>
        
        <div className="grid grid-cols-3 gap-4">
          {/* Baseline */}
          <div>
            <p className="text-xs text-muted-foreground mb-1">Baseline</p>
            <p className="text-sm font-medium">
              TM: €{groupKpi.baseline_ticket?.toFixed(0) || '-'}
            </p>
            <p className="text-sm font-medium">
              ACC: {groupKpi.baseline_accept?.toFixed(1) || '-'}%
            </p>
          </div>
          
          {/* Media Attuale */}
          <div>
            <p className="text-xs text-muted-foreground mb-1">Media</p>
            <p className="text-sm font-medium">
              TM: €{groupKpi.current_ticket?.toFixed(0) || '-'}
            </p>
            <p className="text-sm font-medium">
              ACC: {groupKpi.current_accept?.toFixed(1) || '-'}%
            </p>
          </div>
          
          {/* Score */}
          <div className="text-right">
            <p className="text-xs text-muted-foreground mb-1">Score</p>
            <div className={`inline-flex items-center gap-1 px-2 py-1 rounded-full ${scoreBgColor}`}>
              <ScoreIcon className={`w-4 h-4 ${scoreColor}`} />
              <span className={`text-lg font-bold ${scoreColor}`}>
                {groupKpi.score >= 0 ? '+' : ''}{groupKpi.score.toFixed(2)}%
              </span>
            </div>
          </div>
        </div>
        
        <p className="text-[10px] text-muted-foreground mt-2">
          {groupKpi.clinics_with_data}/{groupKpi.total_clinics} cliniche con dati
        </p>
      </CardContent>
    </Card>
  );
};

export default GroupKpiBanner;
