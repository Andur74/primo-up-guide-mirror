import { useParams, Navigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Skeleton } from "@/components/ui/skeleton";
import QuizPlayer from "@/components/quiz/QuizPlayer";
import QuizResults from "@/components/quiz/QuizResults";
import { useUserQuizAttempt, Quiz } from "@/hooks/useQuiz";

const QuizPage = () => {
  const { quizId, mode } = useParams<{ quizId: string; mode?: string }>();

  const { data: quiz, isLoading: quizLoading } = useQuery({
    queryKey: ['quiz', quizId],
    queryFn: async () => {
      if (!quizId) return null;
      const { data, error } = await supabase
        .from('egoless_quizzes')
        .select('*')
        .eq('id', quizId)
        .single();

      if (error) throw error;
      return data as Quiz;
    },
    enabled: !!quizId,
  });

  const { data: attempt, isLoading: attemptLoading } = useUserQuizAttempt(quizId);

  if (quizLoading || attemptLoading) {
    return (
      <div className="p-4 space-y-4">
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-40 w-full" />
        <div className="space-y-3">
          {[1, 2, 3, 4].map(i => (
            <Skeleton key={i} className="h-16 w-full" />
          ))}
        </div>
      </div>
    );
  }

  if (!quiz) {
    return <Navigate to="/" replace />;
  }

  // Check if quiz is still active
  const now = new Date();
  const startsAt = new Date(quiz.starts_at);
  const endsAt = new Date(quiz.ends_at);
  
  if (now < startsAt) {
    return (
      <div className="p-4 text-center">
        <p className="text-muted-foreground">Questo quiz non è ancora iniziato.</p>
      </div>
    );
  }

  if (now > endsAt && !attempt?.completed_at) {
    return (
      <div className="p-4 text-center">
        <p className="text-muted-foreground">Questo quiz è scaduto.</p>
      </div>
    );
  }

  // Show results if completed or in results mode
  if (mode === 'results' || attempt?.completed_at) {
    return <QuizResults quiz={quiz} />;
  }

  // Show player
  return <QuizPlayer quiz={quiz} />;
};

export default QuizPage;
