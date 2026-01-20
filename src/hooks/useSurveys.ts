import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';

export interface Survey {
  id: string;
  title: string;
  description: string | null;
  is_active: boolean;
  created_at: string;
  created_by: string | null;
}

export interface SurveyQuestion {
  id: string;
  survey_id: string;
  question_text: string;
  question_type: 'rating' | 'text' | 'multiple_choice';
  options: string[];
  sort_order: number;
  is_required: boolean;
  category: string | null;
  created_at: string;
}

export interface SurveyResponse {
  id: string;
  survey_id: string;
  user_id: string | null;
  submitted_at: string;
}

export interface SurveyAnswer {
  id: string;
  response_id: string;
  question_id: string;
  rating_value: number | null;
  text_value: string | null;
  choice_value: string | null;
}

export interface SurveySend {
  id: string;
  survey_id: string;
  sent_at: string;
  sent_by: string | null;
  email_sent_count: number;
  push_sent_count: number;
  total_recipients: number;
}

export function useSurveys() {
  const queryClient = useQueryClient();

  // Fetch all surveys
  const { data: surveys = [], isLoading: isLoadingSurveys } = useQuery({
    queryKey: ['surveys'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('surveys')
        .select('*')
        .order('created_at', { ascending: false });
      
      if (error) throw error;
      return data as Survey[];
    },
  });

  // Fetch questions for a specific survey
  const useSurveyQuestions = (surveyId: string | null) => {
    return useQuery({
      queryKey: ['survey-questions', surveyId],
      queryFn: async () => {
        if (!surveyId) return [];
        
        const { data, error } = await supabase
          .from('survey_questions')
          .select('*')
          .eq('survey_id', surveyId)
          .order('sort_order', { ascending: true });
        
        if (error) throw error;
        return data as SurveyQuestion[];
      },
      enabled: !!surveyId,
    });
  };

  // Fetch responses for a survey (admin)
  const useSurveyResponses = (surveyId: string | null) => {
    return useQuery({
      queryKey: ['survey-responses', surveyId],
      queryFn: async () => {
        if (!surveyId) return [];
        
        const { data, error } = await supabase
          .from('survey_responses')
          .select('*')
          .eq('survey_id', surveyId)
          .order('submitted_at', { ascending: false });
        
        if (error) throw error;
        return data as SurveyResponse[];
      },
      enabled: !!surveyId,
    });
  };

  // Fetch all answers for a survey (admin)
  const useSurveyAnswers = (surveyId: string | null) => {
    return useQuery({
      queryKey: ['survey-answers', surveyId],
      queryFn: async () => {
        if (!surveyId) return [];
        
        // First get all response IDs for this survey
        const { data: responses, error: respError } = await supabase
          .from('survey_responses')
          .select('id')
          .eq('survey_id', surveyId);
        
        if (respError) throw respError;
        if (!responses || responses.length === 0) return [];
        
        const responseIds = responses.map(r => r.id);
        
        const { data, error } = await supabase
          .from('survey_answers')
          .select('*')
          .in('response_id', responseIds);
        
        if (error) throw error;
        return data as SurveyAnswer[];
      },
      enabled: !!surveyId,
    });
  };

  // Fetch survey sends history
  const useSurveySends = (surveyId: string | null) => {
    return useQuery({
      queryKey: ['survey-sends', surveyId],
      queryFn: async () => {
        if (!surveyId) return [];
        
        const { data, error } = await supabase
          .from('survey_sends')
          .select('*')
          .eq('survey_id', surveyId)
          .order('sent_at', { ascending: false });
        
        if (error) throw error;
        return data as SurveySend[];
      },
      enabled: !!surveyId,
    });
  };

  // Check if user has already responded
  const useUserHasResponded = (surveyId: string | null, userId: string | null) => {
    return useQuery({
      queryKey: ['user-survey-response', surveyId, userId],
      queryFn: async () => {
        if (!surveyId || !userId) return false;
        
        const { data, error } = await supabase
          .from('survey_responses')
          .select('id')
          .eq('survey_id', surveyId)
          .eq('user_id', userId)
          .maybeSingle();
        
        if (error) throw error;
        return !!data;
      },
      enabled: !!surveyId && !!userId,
    });
  };

  // Update survey
  const updateSurvey = useMutation({
    mutationFn: async ({ id, ...updates }: Partial<Survey> & { id: string }) => {
      const { error } = await supabase
        .from('surveys')
        .update(updates)
        .eq('id', id);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['surveys'] });
      toast({ title: 'Sondaggio aggiornato' });
    },
    onError: (error: Error) => {
      toast({ title: 'Errore', description: error.message, variant: 'destructive' });
    },
  });

  // Update question
  const updateQuestion = useMutation({
    mutationFn: async ({ id, surveyId, ...updates }: Partial<SurveyQuestion> & { id: string; surveyId: string }) => {
      const { error } = await supabase
        .from('survey_questions')
        .update(updates)
        .eq('id', id);
      
      if (error) throw error;
      return surveyId;
    },
    onSuccess: (surveyId) => {
      queryClient.invalidateQueries({ queryKey: ['survey-questions', surveyId] });
      toast({ title: 'Domanda aggiornata' });
    },
    onError: (error: Error) => {
      toast({ title: 'Errore', description: error.message, variant: 'destructive' });
    },
  });

  // Add question
  const addQuestion = useMutation({
    mutationFn: async (question: Omit<SurveyQuestion, 'id' | 'created_at'>) => {
      const { error } = await supabase
        .from('survey_questions')
        .insert(question);
      
      if (error) throw error;
      return question.survey_id;
    },
    onSuccess: (surveyId) => {
      queryClient.invalidateQueries({ queryKey: ['survey-questions', surveyId] });
      toast({ title: 'Domanda aggiunta' });
    },
    onError: (error: Error) => {
      toast({ title: 'Errore', description: error.message, variant: 'destructive' });
    },
  });

  // Delete question
  const deleteQuestion = useMutation({
    mutationFn: async ({ id, surveyId }: { id: string; surveyId: string }) => {
      const { error } = await supabase
        .from('survey_questions')
        .delete()
        .eq('id', id);
      
      if (error) throw error;
      return surveyId;
    },
    onSuccess: (surveyId) => {
      queryClient.invalidateQueries({ queryKey: ['survey-questions', surveyId] });
      toast({ title: 'Domanda eliminata' });
    },
    onError: (error: Error) => {
      toast({ title: 'Errore', description: error.message, variant: 'destructive' });
    },
  });

  // Submit survey response
  const submitSurveyResponse = useMutation({
    mutationFn: async ({ 
      surveyId, 
      userId, 
      answers 
    }: { 
      surveyId: string; 
      userId: string; 
      answers: { question_id: string; rating_value?: number; text_value?: string; choice_value?: string }[] 
    }) => {
      // Create response
      const { data: response, error: responseError } = await supabase
        .from('survey_responses')
        .insert({
          survey_id: surveyId,
          user_id: userId,
        })
        .select()
        .single();
      
      if (responseError) throw responseError;
      
      // Create answers
      const answersToInsert = answers.map(a => ({
        response_id: response.id,
        question_id: a.question_id,
        rating_value: a.rating_value ?? null,
        text_value: a.text_value ?? null,
        choice_value: a.choice_value ?? null,
      }));
      
      const { error: answersError } = await supabase
        .from('survey_answers')
        .insert(answersToInsert);
      
      if (answersError) throw answersError;
      
      return response;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['user-survey-response', variables.surveyId, variables.userId] });
      toast({ title: 'Grazie!', description: 'Le tue risposte sono state inviate.' });
    },
    onError: (error: Error) => {
      toast({ title: 'Errore', description: error.message, variant: 'destructive' });
    },
  });

  return {
    surveys,
    isLoadingSurveys,
    useSurveyQuestions,
    useSurveyResponses,
    useSurveyAnswers,
    useSurveySends,
    useUserHasResponded,
    updateSurvey,
    updateQuestion,
    addQuestion,
    deleteQuestion,
    submitSurveyResponse,
  };
}
