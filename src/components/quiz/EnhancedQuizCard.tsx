import { Link } from "react-router-dom";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { useActiveQuiz, useUserQuizAttempt, useCurrentMonthQuizPrizes } from "@/hooks/useQuiz";
import CircularCountdown from "./CircularCountdown";
import { triggerCelebration } from "@/components/ui/Celebration";
import { Brain, CheckCircle, ArrowRight, Sparkles, Trophy, Gift } from "lucide-react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { useEffect, useState } from "react";

const EnhancedQuizCard = () => {
  const { data: quiz, isLoading } = useActiveQuiz();
  const { data: attempt } = useUserQuizAttempt(quiz?.id);
  const { data: monthlyPrizes } = useCurrentMonthQuizPrizes();
  const [showCelebration, setShowCelebration] = useState(false);

  const hasPrizes = !!(monthlyPrizes?.prize_1st || monthlyPrizes?.prize_2nd || monthlyPrizes?.prize_3rd);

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
      "overflow-hidden border transition-all duration-300",
      hasCompleted 
        ? "border-accent/30 bg-gradient-to-br from-accent/5 to-accent/10" 
        : "border-primary/20 bg-card"
    )}>
      <CardContent className="p-3">
        {/* Compact Header Row */}
        <div className="flex items-center gap-3">
          {/* Circular Countdown or Completion Badge - smaller */}
          {hasCompleted ? (
            <motion.div 
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              className="w-10 h-10 rounded-full bg-accent/20 flex items-center justify-center flex-shrink-0"
            >
              <CheckCircle className="w-5 h-5 text-accent" />
            </motion.div>
          ) : (
            <CircularCountdown endDate={quiz.ends_at} size={40} />
          )}

          {/* Title and info */}
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-1.5 mb-0.5">
              <Brain className="w-3.5 h-3.5 text-primary" />
              <h3 className="text-sm font-semibold text-foreground truncate">{quiz.title}</h3>
            </div>
            <p className="text-xs text-muted-foreground">
              Sett. {quiz.week_number} • {quiz.time_limit_minutes} min • 10 domande
            </p>
          </div>

          {/* Right side: Score or Points Badge */}
          {hasCompleted ? (
            <div className="text-right flex-shrink-0">
              <p className="text-lg font-bold text-accent">{score}</p>
              <p className="text-[10px] text-muted-foreground">punti</p>
            </div>
          ) : hasPrizes ? (
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <motion.div
                    animate={{ scale: [1, 1.08, 1] }}
                    transition={{ repeat: Infinity, duration: 1.5 }}
                    className="flex-shrink-0 cursor-pointer"
                  >
                    <Badge className="bg-gradient-to-r from-amber-400 to-orange-500 text-white border-0 text-[10px] px-2">
                      <Gift className="w-2.5 h-2.5 mr-0.5" />
                      Premi!
                    </Badge>
                  </motion.div>
                </TooltipTrigger>
                <TooltipContent side="left" className="p-3 max-w-[200px]">
                  <div className="space-y-1.5">
                    <p className="font-semibold text-xs flex items-center gap-1">
                      <Trophy className="w-3 h-3 text-amber-500" />
                      Premi del mese
                    </p>
                    {monthlyPrizes.prize_1st && (
                      <div className="flex items-center gap-1.5 text-xs">
                        <span>🥇</span>
                        <span>{monthlyPrizes.prize_1st}</span>
                      </div>
                    )}
                    {monthlyPrizes.prize_2nd && (
                      <div className="flex items-center gap-1.5 text-xs">
                        <span>🥈</span>
                        <span>{monthlyPrizes.prize_2nd}</span>
                      </div>
                    )}
                    {monthlyPrizes.prize_3rd && (
                      <div className="flex items-center gap-1.5 text-xs">
                        <span>🥉</span>
                        <span>{monthlyPrizes.prize_3rd}</span>
                      </div>
                    )}
                  </div>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          ) : (
            <motion.div
              animate={{ scale: [1, 1.05, 1] }}
              transition={{ repeat: Infinity, duration: 2 }}
              className="flex-shrink-0"
            >
              <Badge className="bg-gradient-to-r from-amber-400 to-orange-500 text-white border-0 text-[10px] px-2">
                <Sparkles className="w-2.5 h-2.5 mr-0.5" />
                100 pt
              </Badge>
            </motion.div>
          )}
        </div>

        {/* Compact CTA */}
        {!hasCompleted && (
          <motion.div
            className="mt-3"
            animate={hasStarted ? {} : { scale: [1, 1.01, 1] }}
            transition={{ repeat: Infinity, duration: 1.5 }}
          >
            <Button 
              asChild 
              size="sm"
              className={cn(
                "w-full font-semibold gap-1.5",
                hasStarted 
                  ? "bg-secondary hover:bg-secondary/90" 
                  : "bg-primary hover:bg-primary/90"
              )}
            >
              <Link to={`/quiz/${quiz.id}`}>
                {hasStarted ? "Continua Quiz" : "Inizia Quiz"}
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </Button>
          </motion.div>
        )}

        {/* Completed footer */}
        {hasCompleted && scorePercentage >= 80 && (
          <div className="mt-2 flex items-center justify-center">
            <Badge variant="secondary" className="bg-amber-100 text-amber-800 text-[10px]">
              <Trophy className="w-3 h-3 mr-1" />
              Ottimo risultato!
            </Badge>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default EnhancedQuizCard;
