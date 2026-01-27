import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

// Types
export interface Quiz {
  id: string;
  week_number: number;
  month_number: number;
  year: number;
  title: string;
  description: string | null;
  theme_id: string | null;
  is_ai_generated: boolean;
  starts_at: string;
  ends_at: string;
  time_limit_minutes: number;
  status: 'draft' | 'active' | 'completed';
  notification_sent: boolean;
  results_published: boolean;
  created_by: string | null;
  created_at: string;
}

export interface QuizQuestion {
  id: string;
  quiz_id: string;
  question_order: number;
  question_text: string;
  points: number;
}

export interface QuizAnswer {
  id: string;
  question_id: string;
  answer_text: string;
  answer_order: number;
  is_correct: boolean;
}

export interface QuizAttempt {
  id: string;
  quiz_id: string;
  user_id: string;
  score: number;
  max_score: number;
  time_taken_seconds: number | null;
  started_at: string;
  completed_at: string | null;
}

export interface UserQuizStats {
  id: string;
  user_id: string;
  month_number: number;
  year: number;
  total_points: number;
  quizzes_completed: number;
  current_status: 'Egoless Junior' | 'Egoless Rising' | 'Egoless Pro' | 'Egoless Master';
  is_monthly_winner: boolean;
  prize_awarded: boolean;
}

export interface QuestionWithAnswers extends QuizQuestion {
  answers: QuizAnswer[];
}

// Status badge config - Updated thresholds for balanced progression
export const STATUS_CONFIG = {
  'Egoless Junior': { emoji: '🌱', color: 'bg-green-100 text-green-800', minPoints: 0 },
  'Egoless Rising': { emoji: '🚀', color: 'bg-blue-100 text-blue-800', minPoints: 150 },
  'Egoless Pro': { emoji: '⭐', color: 'bg-purple-100 text-purple-800', minPoints: 400 },
  'Egoless Master': { emoji: '👑', color: 'bg-amber-100 text-amber-800', minPoints: 700 },
};

// Hook: Get active quiz
export const useActiveQuiz = () => {
  return useQuery({
    queryKey: ['active-quiz'],
    queryFn: async () => {
      const now = new Date().toISOString();
      const { data, error } = await supabase
        .from('egoless_quizzes')
        .select('*')
        .eq('status', 'active')
        .lte('starts_at', now)
        .gte('ends_at', now)
        .order('starts_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (error) throw error;
      return data as Quiz | null;
    },
  });
};

// Hook: Get all quizzes (admin)
export const useAllQuizzes = () => {
  return useQuery({
    queryKey: ['all-quizzes'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('egoless_quizzes')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      return data as Quiz[];
    },
  });
};

// Hook: Get quiz questions with answers
export const useQuizQuestions = (quizId: string | undefined) => {
  return useQuery({
    queryKey: ['quiz-questions', quizId],
    queryFn: async () => {
      if (!quizId) return [];

      const { data: questions, error: qError } = await supabase
        .from('egoless_quiz_questions')
        .select('*')
        .eq('quiz_id', quizId)
        .order('question_order');

      if (qError) throw qError;

      const { data: answers, error: aError } = await supabase
        .from('egoless_quiz_answers')
        .select('*')
        .in('question_id', questions.map(q => q.id))
        .order('answer_order');

      if (aError) throw aError;

      return questions.map(q => ({
        ...q,
        answers: answers.filter(a => a.question_id === q.id)
      })) as QuestionWithAnswers[];
    },
    enabled: !!quizId,
  });
};

// Hook: Get user's attempt for a quiz
export const useUserQuizAttempt = (quizId: string | undefined) => {
  const { user } = useAuth();
  
  return useQuery({
    queryKey: ['quiz-attempt', quizId, user?.id],
    queryFn: async () => {
      if (!quizId || !user?.id) return null;

      const { data, error } = await supabase
        .from('egoless_quiz_attempts')
        .select('*')
        .eq('quiz_id', quizId)
        .eq('user_id', user.id)
        .maybeSingle();

      if (error) throw error;
      return data as QuizAttempt | null;
    },
    enabled: !!quizId && !!user?.id,
  });
};

// Hook: Get user's current month stats
export const useUserQuizStats = () => {
  const { user } = useAuth();
  const currentMonth = new Date().getMonth() + 1;
  // Use 2026 as default year for Egoless program
  const currentYear = 2026;

  return useQuery({
    queryKey: ['user-quiz-stats', user?.id, currentMonth, currentYear],
    queryFn: async () => {
      if (!user?.id) return null;

      const { data, error } = await supabase
        .from('egoless_user_quiz_stats')
        .select('*')
        .eq('user_id', user.id)
        .eq('month_number', currentMonth)
        .eq('year', currentYear)
        .maybeSingle();

      if (error) throw error;
      return data as UserQuizStats | null;
    },
    enabled: !!user?.id,
  });
};

// Hook: Get quiz leaderboard
export const useQuizLeaderboard = (monthNumber?: number, year?: number) => {
  const month = monthNumber || new Date().getMonth() + 1;
  // Use 2026 as default year for Egoless program
  const y = year || 2026;

  return useQuery({
    queryKey: ['quiz-leaderboard', month, y],
    queryFn: async () => {
      // First get the stats
      const { data: stats, error: statsError } = await supabase
        .from('egoless_user_quiz_stats')
        .select('*')
        .eq('month_number', month)
        .eq('year', y)
        .order('total_points', { ascending: false });

      if (statsError) throw statsError;
      if (!stats || stats.length === 0) return [];

      // Then get profiles for these users
      const userIds = stats.map(s => s.user_id);
      const { data: profiles, error: profilesError } = await supabase
        .from('profiles')
        .select('id, first_name, last_name, email')
        .in('id', userIds);

      if (profilesError) throw profilesError;

      // Merge the data
      const profilesMap = new Map(profiles?.map(p => [p.id, p]) || []);
      return stats.map(stat => ({
        ...stat,
        profiles: profilesMap.get(stat.user_id) || null
      }));
    },
  });
};

// Hook: Get all attempts for a quiz (admin)
export const useQuizAttempts = (quizId: string | undefined) => {
  return useQuery({
    queryKey: ['quiz-attempts', quizId],
    queryFn: async () => {
      if (!quizId) return [];

      // First get the attempts
      const { data: attempts, error: attemptsError } = await supabase
        .from('egoless_quiz_attempts')
        .select('*')
        .eq('quiz_id', quizId)
        .order('score', { ascending: false });

      if (attemptsError) throw attemptsError;
      if (!attempts || attempts.length === 0) return [];

      // Then get profiles for these users
      const userIds = attempts.map(a => a.user_id);
      const { data: profiles, error: profilesError } = await supabase
        .from('profiles')
        .select('id, first_name, last_name, email')
        .in('id', userIds);

      if (profilesError) throw profilesError;

      // Merge the data
      const profilesMap = new Map(profiles?.map(p => [p.id, p]) || []);
      return attempts.map(attempt => ({
        ...attempt,
        profiles: profilesMap.get(attempt.user_id) || null
      }));
    },
    enabled: !!quizId,
  });
};

// Mutation: Create quiz
export const useCreateQuiz = () => {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async (quiz: Partial<Quiz>) => {
      const { created_by, ...quizData } = quiz as any;
      const { data, error } = await supabase
        .from('egoless_quizzes')
        .insert(quizData)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['all-quizzes'] });
    },
  });
};

// Mutation: Update quiz
export const useUpdateQuiz = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, ...updates }: Partial<Quiz> & { id: string }) => {
      const { data, error } = await supabase
        .from('egoless_quizzes')
        .update(updates)
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['all-quizzes'] });
      queryClient.invalidateQueries({ queryKey: ['active-quiz'] });
    },
  });
};

// Mutation: Delete quiz
export const useDeleteQuiz = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (quizId: string) => {
      const { error } = await supabase
        .from('egoless_quizzes')
        .delete()
        .eq('id', quizId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['all-quizzes'] });
    },
  });
};

// Mutation: Start quiz attempt
export const useStartQuizAttempt = () => {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async (quizId: string) => {
      if (!user?.id) throw new Error('User not authenticated');

      // Get quiz to calculate max score
      const { data: questions } = await supabase
        .from('egoless_quiz_questions')
        .select('points')
        .eq('quiz_id', quizId);

      const maxScore = questions?.reduce((sum, q) => sum + (q.points || 10), 0) || 100;

      const { data, error } = await supabase
        .from('egoless_quiz_attempts')
        .insert({
          quiz_id: quizId,
          user_id: user.id,
          max_score: maxScore,
          started_at: new Date().toISOString()
        })
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: (_, quizId) => {
      queryClient.invalidateQueries({ queryKey: ['quiz-attempt', quizId] });
    },
  });
};

// Mutation: Submit quiz response
export const useSubmitQuizResponse = () => {
  return useMutation({
    mutationFn: async ({
      attemptId,
      questionId,
      answerId,
      isCorrect
    }: {
      attemptId: string;
      questionId: string;
      answerId: string;
      isCorrect: boolean;
    }) => {
      const { data, error } = await supabase
        .from('egoless_quiz_responses')
        .upsert({
          attempt_id: attemptId,
          question_id: questionId,
          selected_answer_id: answerId,
          is_correct: isCorrect,
          answered_at: new Date().toISOString()
        }, {
          onConflict: 'attempt_id,question_id'
        })
        .select()
        .single();

      if (error) throw error;
      return data;
    },
  });
};

// Mutation: Complete quiz attempt
export const useCompleteQuizAttempt = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      attemptId,
      score,
      timeTaken
    }: {
      attemptId: string;
      score: number;
      timeTaken: number;
    }) => {
      const { data, error } = await supabase
        .from('egoless_quiz_attempts')
        .update({
          score,
          time_taken_seconds: timeTaken,
          completed_at: new Date().toISOString()
        })
        .eq('id', attemptId)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['quiz-attempt'] });
      queryClient.invalidateQueries({ queryKey: ['user-quiz-stats'] });
      queryClient.invalidateQueries({ queryKey: ['quiz-leaderboard'] });
    },
  });
};

// Mutation: Add manual question
export const useAddQuizQuestion = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      quizId,
      questionText,
      answers
    }: {
      quizId: string;
      questionText: string;
      answers: { text: string; isCorrect: boolean }[];
    }) => {
      // Get current question count for order
      const { data: existing } = await supabase
        .from('egoless_quiz_questions')
        .select('question_order')
        .eq('quiz_id', quizId)
        .order('question_order', { ascending: false })
        .limit(1);

      const nextOrder = (existing?.[0]?.question_order || 0) + 1;

      // Insert question
      const { data: question, error: qError } = await supabase
        .from('egoless_quiz_questions')
        .insert({
          quiz_id: quizId,
          question_order: nextOrder,
          question_text: questionText,
          points: 10
        })
        .select()
        .single();

      if (qError) throw qError;

      // Insert answers
      const answersToInsert = answers.map((a, idx) => ({
        question_id: question.id,
        answer_text: a.text,
        answer_order: idx + 1,
        is_correct: a.isCorrect
      }));

      const { error: aError } = await supabase
        .from('egoless_quiz_answers')
        .insert(answersToInsert);

      if (aError) throw aError;

      return question;
    },
    onSuccess: (_, { quizId }) => {
      queryClient.invalidateQueries({ queryKey: ['quiz-questions', quizId] });
    },
  });
};

// Mutation: Delete question
export const useDeleteQuizQuestion = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ questionId, quizId }: { questionId: string; quizId: string }) => {
      const { error } = await supabase
        .from('egoless_quiz_questions')
        .delete()
        .eq('id', questionId);

      if (error) throw error;
    },
    onSuccess: (_, { quizId }) => {
      queryClient.invalidateQueries({ queryKey: ['quiz-questions', quizId] });
    },
  });
};

// =====================================================
// MONTHLY QUIZ PRIZES
// =====================================================

export interface MonthlyQuizPrizes {
  id: string;
  month_number: number;
  year: number;
  prize_1st: string | null;
  prize_2nd: string | null;
  prize_3rd: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

// Hook: Get current month prizes
export const useCurrentMonthQuizPrizes = () => {
  const currentMonth = new Date().getMonth() + 1;
  const currentYear = 2026; // Egoless program year

  return useQuery({
    queryKey: ['quiz-monthly-prizes', currentMonth, currentYear],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('egoless_quiz_monthly_prizes' as any)
        .select('*')
        .eq('month_number', currentMonth)
        .eq('year', currentYear)
        .eq('is_active', true)
        .maybeSingle();

      if (error) throw error;
      return data as unknown as MonthlyQuizPrizes | null;
    },
  });
};

// Hook: Get prizes for a specific month
export const useMonthlyQuizPrizes = (month: number, year: number) => {
  return useQuery({
    queryKey: ['quiz-monthly-prizes', month, year],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('egoless_quiz_monthly_prizes' as any)
        .select('*')
        .eq('month_number', month)
        .eq('year', year)
        .maybeSingle();

      if (error) throw error;
      return data as unknown as MonthlyQuizPrizes | null;
    },
    enabled: month >= 1 && month <= 12 && !!year,
  });
};

// Mutation: Upsert monthly quiz prizes
export const useUpsertMonthlyQuizPrizes = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: {
      month_number: number;
      year: number;
      prize_1st?: string | null;
      prize_2nd?: string | null;
      prize_3rd?: string | null;
      is_active?: boolean;
    }) => {
      const { data: result, error } = await supabase
        .from('egoless_quiz_monthly_prizes' as any)
        .upsert({
          month_number: data.month_number,
          year: data.year,
          prize_1st: data.prize_1st || null,
          prize_2nd: data.prize_2nd || null,
          prize_3rd: data.prize_3rd || null,
          is_active: data.is_active ?? true,
          updated_at: new Date().toISOString(),
        }, {
          onConflict: 'month_number,year'
        })
        .select()
        .single();

      if (error) throw error;
      return result;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['quiz-monthly-prizes', variables.month_number, variables.year] });
      queryClient.invalidateQueries({ queryKey: ['quiz-monthly-prizes'] });
    },
  });
};
