import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "@/hooks/use-toast";

export interface RoleplaySurveyResponse {
  id: string;
  session_id: string;
  user_id: string;
  theme_understanding: number | null;
  practical_application: number | null;
  main_difficulties: string | null;
  topic_to_deepen: string | null;
  roleplay_scenario: string | null;
  question_for_tutor: string | null;
  motivation_level: number | null;
  submitted_at: string;
}

export interface SurveyFormData {
  theme_understanding: number;
  practical_application: number;
  main_difficulties: string;
  topic_to_deepen: string;
  roleplay_scenario: string;
  question_for_tutor: string;
  motivation_level: number;
}

// Check if user has already submitted for a session
export const useHasSubmittedSurvey = (sessionId: string | null) => {
  const { user } = useAuth();
  
  return useQuery({
    queryKey: ['roleplay-survey-submitted', sessionId, user?.id],
    queryFn: async () => {
      if (!sessionId || !user?.id) return false;
      
      const { data, error } = await supabase
        .from('roleplay_pre_surveys')
        .select('id')
        .eq('session_id', sessionId)
        .eq('user_id', user.id)
        .maybeSingle();
      
      if (error) throw error;
      return !!data;
    },
    enabled: !!sessionId && !!user?.id,
  });
};

// Get session details for survey
export const useSessionForSurvey = (sessionId: string | null) => {
  return useQuery({
    queryKey: ['session-for-survey', sessionId],
    queryFn: async () => {
      if (!sessionId) return null;
      
      const { data, error } = await supabase
        .from('egoless_roleplay_sessions')
        .select(`
          id,
          scheduled_date,
          month_number,
          year,
          survey_deadline,
          group_id,
          egoless_groups (
            id,
            name
          )
        `)
        .eq('id', sessionId)
        .single();
      
      if (error) throw error;
      return data;
    },
    enabled: !!sessionId,
  });
};

// Get theme for the session
export const useThemeForSession = (monthNumber: number | null, year: number | null) => {
  return useQuery({
    queryKey: ['theme-for-session', monthNumber, year],
    queryFn: async () => {
      if (!monthNumber || !year) return null;
      
      const { data, error } = await supabase
        .from('egoless_monthly_themes')
        .select('id, title, description')
        .eq('month_number', monthNumber)
        .eq('year', year)
        .single();
      
      if (error && error.code !== 'PGRST116') throw error;
      return data;
    },
    enabled: !!monthNumber && !!year,
  });
};

// Submit survey response
export const useSubmitSurvey = () => {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async ({ sessionId, data }: { sessionId: string; data: SurveyFormData }) => {
      if (!user?.id) throw new Error("User not authenticated");
      
      const { error } = await supabase
        .from('roleplay_pre_surveys')
        .insert({
          session_id: sessionId,
          user_id: user.id,
          theme_understanding: data.theme_understanding,
          practical_application: data.practical_application,
          main_difficulties: data.main_difficulties || null,
          topic_to_deepen: data.topic_to_deepen || null,
          roleplay_scenario: data.roleplay_scenario || null,
          question_for_tutor: data.question_for_tutor || null,
          motivation_level: data.motivation_level,
        });
      
      if (error) throw error;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['roleplay-survey-submitted', variables.sessionId] });
      queryClient.invalidateQueries({ queryKey: ['session-survey-responses'] });
      toast({
        title: "Survey inviata!",
        description: "Grazie per aver compilato la pre-survey.",
      });
    },
    onError: (error) => {
      console.error('Survey submit error:', error);
      toast({
        title: "Errore",
        description: "Impossibile inviare la survey. Riprova.",
        variant: "destructive",
      });
    },
  });
};

// Get all survey responses for a session (tutor view)
export const useSessionSurveyResponses = (sessionId: string | null) => {
  return useQuery({
    queryKey: ['session-survey-responses', sessionId],
    queryFn: async () => {
      if (!sessionId) return [];
      
      const { data, error } = await supabase
        .from('roleplay_pre_surveys')
        .select('*')
        .eq('session_id', sessionId);
      
      if (error) throw error;
      return data as RoleplaySurveyResponse[];
    },
    enabled: !!sessionId,
  });
};

// Send survey to group members
export const useSendRoleplaySurvey = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (sessionId: string) => {
      const { data, error } = await supabase.functions.invoke('send-roleplay-survey', {
        body: { session_id: sessionId }
      });
      
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tutor-roleplay-sessions'] });
      toast({
        title: "Survey inviata!",
        description: "La pre-survey è stata inviata ai membri del gruppo.",
      });
    },
    onError: (error) => {
      console.error('Send survey error:', error);
      toast({
        title: "Errore",
        description: "Impossibile inviare la survey. Riprova.",
        variant: "destructive",
      });
    },
  });
};

// Trigger AI analysis
export const useAnalyzeSurveys = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (sessionId: string) => {
      const { data, error } = await supabase.functions.invoke('analyze-roleplay-surveys', {
        body: { session_id: sessionId }
      });
      
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tutor-roleplay-sessions'] });
      toast({
        title: "Analisi completata!",
        description: "L'analisi IA è pronta.",
      });
    },
    onError: (error) => {
      console.error('Analyze error:', error);
      toast({
        title: "Errore",
        description: "Impossibile generare l'analisi. Riprova.",
        variant: "destructive",
      });
    },
  });
};
