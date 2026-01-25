import { useActivityFeed } from "@/hooks/useActivityFeed";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { Brain, Gamepad2, TrendingUp, Flame, Activity } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { it } from "date-fns/locale";
import { cn } from "@/lib/utils";
import { motion, AnimatePresence } from "framer-motion";

const eventConfig: Record<string, { icon: typeof Brain; color: string; label: string }> = {
  quiz_completed: {
    icon: Brain,
    color: "text-purple-600 bg-purple-100",
    label: "Quiz"
  },
  simulator_ok: {
    icon: Gamepad2,
    color: "text-green-600 bg-green-100",
    label: "Simulator OK"
  },
  simulator_ko: {
    icon: Gamepad2,
    color: "text-red-600 bg-red-100",
    label: "Simulator"
  },
  rank_change: {
    icon: TrendingUp,
    color: "text-blue-600 bg-blue-100",
    label: "Classifica"
  },
  streak_milestone: {
    icon: Flame,
    color: "text-orange-600 bg-orange-100",
    label: "Streak"
  }
};

interface LiveActivityFeedProps {
  compact?: boolean;
}

const LiveActivityFeed = ({ compact = false }: LiveActivityFeedProps) => {
  const { data: activities, isLoading } = useActivityFeed(compact ? 5 : 15);

  if (isLoading) {
    return (
      <Card>
        <CardHeader className="pb-2">
          <Skeleton className="h-5 w-32" />
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {[1, 2, 3].map(i => (
              <Skeleton key={i} className="h-10 w-full" />
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!activities || activities.length === 0) {
    return null;
  }

  const formatEventMessage = (event: typeof activities[0]) => {
    const userName = event.event_data?.user_name || 'Qualcuno';
    
    switch (event.event_type) {
      case 'quiz_completed':
        const score = event.event_data?.score || 0;
        return `${userName} ha completato il quiz con ${score} pt! 🎯`;
      case 'simulator_ok':
        return `${userName} ha superato la simulazione! ✅`;
      case 'simulator_ko':
        return `${userName} ha tentato la simulazione 💪`;
      case 'streak_milestone':
        return `${userName} ha raggiunto un nuovo streak! 🔥`;
      default:
        return `${userName} ha completato un'attività`;
    }
  };

  return (
    <Card className={cn("overflow-hidden", compact && "border-0 shadow-sm")}>
      <CardHeader className="pb-2 pt-3 px-4">
        <CardTitle className="text-sm font-semibold flex items-center gap-2">
          <Activity className="w-4 h-4 text-primary" />
          Attività Live
          <Badge variant="outline" className="text-[10px] ml-auto animate-pulse">
            Live
          </Badge>
        </CardTitle>
      </CardHeader>
      <CardContent className="px-4 pb-3">
        <ScrollArea className={compact ? "h-[180px]" : "h-[300px]"}>
          <AnimatePresence mode="popLayout">
            <div className="space-y-2">
              {activities.map((activity, index) => {
                const config = eventConfig[activity.event_type] || eventConfig.quiz_completed;
                const Icon = config.icon;

                return (
                  <motion.div
                    key={activity.id}
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 10 }}
                    transition={{ delay: index * 0.05 }}
                    className="flex items-center gap-3 p-2 rounded-lg bg-muted/30 hover:bg-muted/50 transition-colors"
                  >
                    <div className={cn(
                      "w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0",
                      config.color
                    )}>
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs text-foreground truncate">
                        {formatEventMessage(activity)}
                      </p>
                      <p className="text-[10px] text-muted-foreground">
                        {formatDistanceToNow(new Date(activity.created_at), { 
                          addSuffix: true,
                          locale: it 
                        })}
                      </p>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          </AnimatePresence>
        </ScrollArea>
      </CardContent>
    </Card>
  );
};

export default LiveActivityFeed;
