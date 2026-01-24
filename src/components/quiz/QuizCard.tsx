import { Link } from "react-router-dom";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useActiveQuiz, useUserQuizAttempt } from "@/hooks/useQuiz";
import { Brain, Clock, CheckCircle, Timer, ArrowRight } from "lucide-react";
import { format, differenceInSeconds, differenceInMinutes, differenceInHours } from "date-fns";
import { it } from "date-fns/locale";
import { useState, useEffect } from "react";

const QuizCard = () => {
  const { data: quiz, isLoading } = useActiveQuiz();
  const { data: attempt } = useUserQuizAttempt(quiz?.id);
  const [timeRemaining, setTimeRemaining] = useState<string>("");

  // Countdown timer
  useEffect(() => {
    if (!quiz) return;

    const updateTimer = () => {
      const now = new Date();
      const end = new Date(quiz.ends_at);
      const diffSeconds = differenceInSeconds(end, now);

      if (diffSeconds <= 0) {
        setTimeRemaining("Scaduto");
        return;
      }

      const hours = differenceInHours(end, now);
      const minutes = differenceInMinutes(end, now) % 60;

      if (hours > 24) {
        const days = Math.floor(hours / 24);
        setTimeRemaining(`${days}g ${hours % 24}h`);
      } else if (hours > 0) {
        setTimeRemaining(`${hours}h ${minutes}m`);
      } else {
        setTimeRemaining(`${minutes}m`);
      }
    };

    updateTimer();
    const interval = setInterval(updateTimer, 60000); // Update every minute

    return () => clearInterval(interval);
  }, [quiz]);

  if (isLoading) {
    return <Skeleton className="h-36 w-full rounded-xl" />;
  }

  if (!quiz) {
    return null; // No active quiz
  }

  const hasCompleted = !!attempt?.completed_at;
  const hasStarted = !!attempt && !attempt.completed_at;

  return (
    <Card className="overflow-hidden border-primary/20 bg-gradient-to-br from-primary/5 to-secondary/5">
      <CardContent className="pt-4">
        <div className="flex items-start justify-between mb-3">
          <div className="flex items-center gap-2">
            <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
              <Brain className="w-5 h-5 text-primary" />
            </div>
            <div>
              <h3 className="font-semibold text-foreground">Quiz Settimanale</h3>
              <p className="text-xs text-muted-foreground">Settimana {quiz.week_number}</p>
            </div>
          </div>
          {hasCompleted ? (
            <Badge variant="secondary" className="bg-accent/20 text-accent">
              <CheckCircle className="w-3 h-3 mr-1" />
              Completato
            </Badge>
          ) : (
            <Badge variant="outline" className="text-muted-foreground">
              <Timer className="w-3 h-3 mr-1" />
              {timeRemaining}
            </Badge>
          )}
        </div>

        <p className="text-sm text-foreground font-medium mb-2">{quiz.title}</p>
        
        {quiz.description && (
          <p className="text-xs text-muted-foreground mb-3 line-clamp-2">
            {quiz.description}
          </p>
        )}

        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3 text-xs text-muted-foreground">
            <span className="flex items-center gap-1">
              <Clock className="w-3 h-3" />
              {quiz.time_limit_minutes} min
            </span>
            <span>10 domande</span>
          </div>

          {hasCompleted ? (
            <div className="text-right">
              <p className="text-lg font-bold text-primary">{attempt?.score || 0}</p>
              <p className="text-xs text-muted-foreground">punti</p>
            </div>
          ) : (
            <Button asChild size="sm" className="gap-1">
              <Link to={`/quiz/${quiz.id}`}>
                {hasStarted ? "Continua" : "Inizia"}
                <ArrowRight className="w-4 h-4" />
              </Link>
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
};

export default QuizCard;
