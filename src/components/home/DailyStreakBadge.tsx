import { useDailyStreak } from "@/hooks/useDailyStreak";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { Flame } from "lucide-react";

const DailyStreakBadge = () => {
  const { data: streak, isLoading } = useDailyStreak();

  if (isLoading) {
    return <Skeleton className="h-8 w-32" />;
  }

  const currentStreak = streak?.current_streak || 0;

  // Don't show if no streak
  if (currentStreak === 0) {
    return null;
  }

  // Determine color based on streak length
  const getStreakColor = () => {
    if (currentStreak >= 7) return "text-orange-600 bg-orange-100";
    if (currentStreak >= 3) return "text-amber-600 bg-amber-100";
    return "text-yellow-600 bg-yellow-100";
  };

  return (
    <div className={cn(
      "inline-flex items-center gap-2 px-3 py-1.5 rounded-full",
      getStreakColor()
    )}>
      <div className="flex -space-x-1">
        {Array.from({ length: Math.min(7, currentStreak) }).map((_, i) => (
          <div
            key={i}
            className={cn(
              "w-3 h-3 rounded-full border-2 border-white",
              i < currentStreak ? "bg-current" : "bg-gray-200"
            )}
            style={{ opacity: 0.4 + (i * 0.1) }}
          />
        ))}
      </div>
      <Flame className="w-4 h-4" />
      <span className="text-xs font-semibold">
        {currentStreak} {currentStreak === 1 ? 'giorno' : 'giorni'}
      </span>
    </div>
  );
};

export default DailyStreakBadge;
