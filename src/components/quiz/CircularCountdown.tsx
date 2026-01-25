import { useState, useEffect } from "react";
import { differenceInSeconds, differenceInMinutes, differenceInHours, differenceInDays } from "date-fns";
import { cn } from "@/lib/utils";

interface CircularCountdownProps {
  endDate: string;
  size?: number;
  strokeWidth?: number;
  className?: string;
}

const CircularCountdown = ({ 
  endDate, 
  size = 56, 
  strokeWidth = 4,
  className 
}: CircularCountdownProps) => {
  const [timeLeft, setTimeLeft] = useState({ value: "", label: "", percentage: 0 });
  const [isUrgent, setIsUrgent] = useState(false);

  useEffect(() => {
    const calculateTimeLeft = () => {
      const now = new Date();
      const end = new Date(endDate);
      const diffSeconds = differenceInSeconds(end, now);

      if (diffSeconds <= 0) {
        setTimeLeft({ value: "0", label: "Scaduto", percentage: 0 });
        return;
      }

      const hours = differenceInHours(end, now);
      const days = differenceInDays(end, now);
      const minutes = differenceInMinutes(end, now) % 60;

      // Calculate percentage (assuming max 7 days = 100%)
      const maxSeconds = 7 * 24 * 60 * 60;
      const percentage = Math.min(100, (diffSeconds / maxSeconds) * 100);

      // Set urgency (less than 24 hours)
      setIsUrgent(hours < 24);

      if (days > 0) {
        setTimeLeft({ value: `${days}g`, label: `${hours % 24}h`, percentage });
      } else if (hours > 0) {
        setTimeLeft({ value: `${hours}h`, label: `${minutes}m`, percentage });
      } else {
        setTimeLeft({ value: `${minutes}`, label: "min", percentage });
      }
    };

    calculateTimeLeft();
    const interval = setInterval(calculateTimeLeft, 60000);
    return () => clearInterval(interval);
  }, [endDate]);

  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (timeLeft.percentage / 100) * circumference;

  return (
    <div className={cn("relative flex items-center justify-center", className)} style={{ width: size, height: size }}>
      {/* Background circle */}
      <svg width={size} height={size} className="absolute -rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          className="text-muted/20"
        />
        {/* Progress circle */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          strokeLinecap="round"
          className={cn(
            "transition-all duration-500",
            isUrgent ? "text-destructive" : "text-primary"
          )}
        />
      </svg>

      {/* Center content */}
      <div className="flex flex-col items-center justify-center z-10">
        <span className={cn(
          "text-sm font-bold leading-none",
          isUrgent ? "text-destructive" : "text-foreground"
        )}>
          {timeLeft.value}
        </span>
        <span className="text-[9px] text-muted-foreground leading-none mt-0.5">
          {timeLeft.label}
        </span>
      </div>

      {/* Pulse effect for urgent */}
      {isUrgent && (
        <div className="absolute inset-0 rounded-full animate-ping bg-destructive/20" style={{ animationDuration: '2s' }} />
      )}
    </div>
  );
};

export default CircularCountdown;
