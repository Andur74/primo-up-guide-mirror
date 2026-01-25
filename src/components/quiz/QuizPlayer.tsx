import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  useQuizQuestions,
  useStartQuizAttempt,
  useSubmitQuizResponse,
  useCompleteQuizAttempt,
  useUserQuizAttempt,
  Quiz,
  QuestionWithAnswers,
} from "@/hooks/useQuiz";
import { Timer, ChevronRight, AlertCircle, CheckCircle, XCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";

interface QuizPlayerProps {
  quiz: Quiz;
}

const QuizPlayer = ({ quiz }: QuizPlayerProps) => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { data: questions, isLoading: questionsLoading } = useQuizQuestions(quiz.id);
  const { data: existingAttempt } = useUserQuizAttempt(quiz.id);
  const startAttempt = useStartQuizAttempt();
  const submitResponse = useSubmitQuizResponse();
  const completeAttempt = useCompleteQuizAttempt();

  const [attemptId, setAttemptId] = useState<string | null>(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null);
  const [answers, setAnswers] = useState<Record<string, { answerId: string; isCorrect: boolean }>>({});
  const [timeRemaining, setTimeRemaining] = useState(quiz.time_limit_minutes * 60);
  const [startTime] = useState(Date.now());
  const [showResult, setShowResult] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Shuffle answers for current question
  const [shuffledQuestions, setShuffledQuestions] = useState<QuestionWithAnswers[]>([]);

  useEffect(() => {
    if (questions && questions.length > 0) {
      // Shuffle question order and answer order
      const shuffled = [...questions]
        .sort(() => Math.random() - 0.5)
        .map(q => ({
          ...q,
          answers: [...q.answers].sort(() => Math.random() - 0.5)
        }));
      setShuffledQuestions(shuffled);
    }
  }, [questions]);

  // Check if already completed
  useEffect(() => {
    if (existingAttempt?.completed_at) {
      navigate(`/quiz/${quiz.id}/results`, { replace: true });
    } else if (existingAttempt) {
      setAttemptId(existingAttempt.id);
    }
  }, [existingAttempt, navigate, quiz.id]);

  // Start attempt on mount
  useEffect(() => {
    const initAttempt = async () => {
      if (!attemptId && !existingAttempt) {
        try {
          const attempt = await startAttempt.mutateAsync(quiz.id);
          setAttemptId(attempt.id);
        } catch (error) {
          console.error('Failed to start attempt:', error);
          toast({
            title: "Errore",
            description: "Impossibile avviare il quiz. Riprova.",
            variant: "destructive"
          });
        }
      }
    };
    initAttempt();
  }, [quiz.id, attemptId, existingAttempt]);

  // Timer
  useEffect(() => {
    if (timeRemaining <= 0 || showResult) return;

    const timer = setInterval(() => {
      setTimeRemaining(prev => {
        if (prev <= 1) {
          handleTimeUp();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [timeRemaining, showResult]);

  const handleTimeUp = useCallback(async () => {
    toast({
      title: "Tempo scaduto!",
      description: "Il quiz verrà completato con le risposte date.",
      variant: "destructive"
    });
    await finishQuiz();
  }, [answers]);

  const finishQuiz = async () => {
    if (!attemptId || isSubmitting) return;
    setIsSubmitting(true);

    try {
      const score = Object.values(answers).filter(a => a.isCorrect).length * 10;
      const timeTaken = Math.floor((Date.now() - startTime) / 1000);

      await completeAttempt.mutateAsync({
        attemptId,
        score,
        timeTaken
      });

      navigate(`/quiz/${quiz.id}/results`, { replace: true });
    } catch (error) {
      console.error('Failed to complete quiz:', error);
      toast({
        title: "Errore",
        description: "Errore nel salvataggio. Riprova.",
        variant: "destructive"
      });
      setIsSubmitting(false);
    }
  };

  const handleAnswerSelect = async (answerId: string) => {
    if (selectedAnswer || !attemptId) return;

    const currentQuestion = shuffledQuestions[currentIndex];
    const answer = currentQuestion.answers.find(a => a.id === answerId);
    const isCorrect = answer?.is_correct || false;

    setSelectedAnswer(answerId);
    setAnswers(prev => ({
      ...prev,
      [currentQuestion.id]: { answerId, isCorrect }
    }));

    // Submit to backend
    try {
      await submitResponse.mutateAsync({
        attemptId,
        questionId: currentQuestion.id,
        answerId,
        isCorrect
      });
    } catch (error) {
      console.error('Failed to submit response:', error);
    }

    // Show result briefly
    setShowResult(true);
    setTimeout(() => {
      setShowResult(false);
      setSelectedAnswer(null);

      if (currentIndex < shuffledQuestions.length - 1) {
        setCurrentIndex(prev => prev + 1);
      } else {
        finishQuiz();
      }
    }, 1500);
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  if (questionsLoading) {
    return (
      <div className="p-4 space-y-4">
        <Skeleton className="h-8 w-full" />
        <Skeleton className="h-32 w-full" />
        <div className="grid grid-cols-1 gap-3">
          {[1, 2, 3, 4].map(i => (
            <Skeleton key={i} className="h-16 w-full" />
          ))}
        </div>
      </div>
    );
  }

  // Show message when no questions exist (quiz not ready yet)
  if (!questions || questions.length === 0 || shuffledQuestions.length === 0) {
    return (
      <div className="p-4 text-center">
        <Card className="p-6">
          <div className="flex flex-col items-center gap-4">
            <AlertCircle className="w-12 h-12 text-muted-foreground" />
            <div>
              <h3 className="font-semibold text-lg mb-1">Quiz in preparazione</h3>
              <p className="text-muted-foreground text-sm">
                Le domande per questo quiz non sono ancora disponibili.
              </p>
              <p className="text-muted-foreground text-sm mt-1">
                Riprova più tardi.
              </p>
            </div>
            <Button onClick={() => navigate(-1)} variant="outline">
              Torna indietro
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  const currentQuestion = shuffledQuestions[currentIndex];
  const progress = ((currentIndex + 1) / shuffledQuestions.length) * 100;
  const isTimeLow = timeRemaining < 60;

  return (
    <div className="min-h-screen bg-background p-4">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <Badge variant="outline">
          {currentIndex + 1} / {shuffledQuestions.length}
        </Badge>
        <Badge 
          variant={isTimeLow ? "destructive" : "secondary"}
          className={cn("font-mono", isTimeLow && "animate-pulse")}
        >
          <Timer className="w-3 h-3 mr-1" />
          {formatTime(timeRemaining)}
        </Badge>
      </div>

      {/* Progress */}
      <Progress value={progress} className="h-2 mb-6" />

      {/* Question */}
      <Card className="mb-6">
        <CardHeader className="pb-3">
          <CardTitle className="text-lg font-medium leading-relaxed">
            {currentQuestion.question_text}
          </CardTitle>
        </CardHeader>
      </Card>

      {/* Answers */}
      <div className="space-y-3">
        {currentQuestion.answers.map((answer, idx) => {
          const isSelected = selectedAnswer === answer.id;
          // Only show colors if selectedAnswer belongs to THIS question's answers
          const currentQuestionAnswerIds = currentQuestion.answers.map(a => a.id);
          const hasAnsweredCurrentQuestion = selectedAnswer !== null && currentQuestionAnswerIds.includes(selectedAnswer);
          // Show green for correct answer only after user answered current question
          const showCorrect = hasAnsweredCurrentQuestion && showResult && answer.is_correct;
          // Show red for wrong answer only if user selected it
          const showWrong = hasAnsweredCurrentQuestion && showResult && isSelected && !answer.is_correct;

          return (
            <Button
              key={answer.id}
              variant="outline"
              className={cn(
                "w-full h-auto p-4 justify-start text-left whitespace-normal",
                 // Override default outline hover (often uses `accent`, which appears green and can get stuck on mobile)
                 "transition-all duration-200 hover:bg-background hover:text-foreground active:bg-background",
                isSelected && !showResult && "ring-2 ring-primary",
                showCorrect && "bg-accent/20 border-accent text-accent-foreground",
                showWrong && "bg-destructive/20 border-destructive text-destructive"
              )}
              onClick={() => handleAnswerSelect(answer.id)}
              disabled={!!selectedAnswer}
            >
              <div className="flex items-start gap-3 w-full">
                <span className="flex-shrink-0 w-6 h-6 rounded-full bg-muted flex items-center justify-center text-sm font-medium">
                  {String.fromCharCode(65 + idx)}
                </span>
                <span className="flex-1">{answer.answer_text}</span>
                {showCorrect && <CheckCircle className="w-5 h-5 text-accent flex-shrink-0" />}
                {showWrong && <XCircle className="w-5 h-5 text-destructive flex-shrink-0" />}
              </div>
            </Button>
          );
        })}
      </div>

      {/* Points indicator */}
      <div className="mt-6 text-center text-sm text-muted-foreground">
        <AlertCircle className="w-4 h-4 inline mr-1" />
        {currentQuestion.points} punti per risposta corretta
      </div>
    </div>
  );
};

export default QuizPlayer;
