import { Link } from "react-router-dom";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useActiveQuiz, useUserQuizAttempt } from "@/hooks/useQuiz";
import CircularCountdown from "./CircularCountdown";
import { triggerCelebration } from "@/components/ui/Celebration";
import { Brain, CheckCircle, ArrowRight, Sparkles, Trophy } from "lucide-react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { useEffect, useState } from "react";

const EnhancedQuizCard = () => {
  const { data: quiz, isLoading } = useActiveQuiz();
  const { data: attempt } = useUserQuizAttempt(quiz?.id);
  const [showCelebration, setShowCelebration] = useState(false);

  const hasCompleted = !!attempt?.completed_at;
  const hasStarted = !!attempt && !attempt.completed_at;
  const score = attempt?.score || 0;
  const maxScore = attempt?.max_score || 100;
  const scorePercentage = (score / maxScore) * 100;

  // Trigger celebration on first completion view
  useEffect(() => {
    if (hasCompleted && !showCelebration && scorePercentage >= 70) {
      setShowCelebration(true);
      triggerCelebration('quiz');
    }
  }, [hasCompleted, showCelebration, scorePercentage]);

  if (isLoading) {
    return <Skeleton className="h-44 w-full rounded-xl" />;
  }

  if (!quiz) {
    return null;
  }

  return (
    <Card className={cn(
      "overflow-hidden border-2 transition-all duration-300",
      hasCompleted 
        ? "border-accent/30 bg-gradient-to-br from-accent/5 to-accent/10" 
        : "border-primary/30 bg-gradient-to-br from-primary/5 via-background to-secondary/5"
    )}>
      <CardContent className="p-4">
        {/* Header Row */}
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            {/* Circular Countdown or Completion Badge */}
            {hasCompleted ? (
              <motion.div 
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                className="w-14 h-14 rounded-full bg-accent/20 flex items-center justify-center"
              >
                <CheckCircle className="w-7 h-7 text-accent" />
              </motion.div>
            ) : (
              <CircularCountdown endDate={quiz.ends_at} size={56} />
            )}

            <div>
              <div className="flex items-center gap-2 mb-0.5">
                <Brain className="w-4 h-4 text-primary" />
                <h3 className="text-sm font-bold text-foreground">Quiz Settimanale</h3>
              </div>
              <p className="text-xs text-muted-foreground">
                Settimana {quiz.week_number} • {quiz.time_limit_minutes} min
              </p>
            </div>
          </div>

          {/* Reward Preview Badge */}
          {!hasCompleted && (
            <motion.div
              animate={{ scale: [1, 1.05, 1] }}
              transition={{ repeat: Infinity, duration: 2 }}
            >
              <Badge className="bg-gradient-to-r from-amber-400 to-orange-500 text-white border-0 shadow-md">
                <Sparkles className="w-3 h-3 mr-1" />
                Fino a 100 pt
              </Badge>
            </motion.div>
          )}
        </div>

        {/* Quiz Title */}
        <p className="text-sm font-medium text-foreground mb-4 line-clamp-2">
          {quiz.title}
        </p>

        {/* Action Area */}
        {hasCompleted ? (
          <div className="flex items-center justify-between bg-card/50 rounded-lg p-3">
            <div className="flex items-center gap-3">
              <div className="text-center">
                <p className="text-2xl font-bold text-accent">{score}</p>
                <p className="text-[10px] text-muted-foreground">punti</p>
              </div>
              <div className="h-8 w-px bg-border" />
              <div className="text-center">
                <p className="text-lg font-semibold text-foreground">{Math.round(scorePercentage)}%</p>
                <p className="text-[10px] text-muted-foreground">corretto</p>
              </div>
            </div>

            {scorePercentage >= 80 && (
              <Badge variant="secondary" className="bg-amber-100 text-amber-800">
                <Trophy className="w-3 h-3 mr-1" />
                Ottimo!
              </Badge>
            )}
          </div>
        ) : (
          <motion.div
            animate={hasStarted ? {} : { scale: [1, 1.02, 1] }}
            transition={{ repeat: Infinity, duration: 1.5 }}
          >
            <Button 
              asChild 
              className={cn(
                "w-full h-12 text-base font-semibold gap-2",
                hasStarted 
                  ? "bg-secondary hover:bg-secondary/90" 
                  : "bg-gradient-to-r from-primary to-primary/80 hover:from-primary/90 hover:to-primary/70 shadow-lg"
              )}
            >
              <Link to={`/quiz/${quiz.id}`}>
                {hasStarted ? (
                  <>
                    Continua Quiz
                    <ArrowRight className="w-4 h-4" />
                  </>
                ) : (
                  <>
                    <Brain className="w-4 h-4" />
                    Inizia il Quiz
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </Link>
            </Button>
          </motion.div>
        )}

        {/* Quick Info Footer */}
        <div className="flex items-center justify-center gap-4 mt-3 pt-3 border-t border-border/50 text-[10px] text-muted-foreground">
          <span>10 domande</span>
          <span>•</span>
          <span>10 pt per risposta</span>
          <span>•</span>
          <span>Singolo tentativo</span>
        </div>
      </CardContent>
    </Card>
  );
};

export default EnhancedQuizCard;
