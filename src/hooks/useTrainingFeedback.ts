import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

export interface TrainingFeedback {
  id: string;
  user_id: string;
  training_event_id: string;
  training_completed_at: string | null;
  feedback_completed_at: string | null;
  overall_satisfaction: number | null;
  trainer_rating: number | null;
  content_clarity: number | null;
  knowledge_before: number | null;
  knowledge_after: number | null;
  would_recommend: number | null;
  comments: string | null;
  topics_to_deepen: string | null;
  notification_sent_at: string | null;
  email_sent_at: string | null;
  created_at: string;
}

export interface FeedbackInsert {
  user_id: string;
  training_event_id: string;
  training_completed_at?: string;
}

export interface FeedbackUpdate {
  training_completed_at?: string;
  feedback_completed_at?: string;
  overall_satisfaction?: number;
  trainer_rating?: number;
  content_clarity?: number;
  knowledge_before?: number;
  knowledge_after?: number;
  would_recommend?: number;
  comments?: string;
  topics_to_deepen?: string;
}

export const useTrainingFeedback = () => {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  // Fetch all feedback for current user
  const { data: feedbacks = [], isLoading } = useQuery({
    queryKey: ["training-feedback", user?.id],
    queryFn: async () => {
      if (!user?.id) return [];

      const { data, error } = await supabase
        .from("training_feedback")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });

      if (error) throw error;
      return data as TrainingFeedback[];
    },
    enabled: !!user?.id,
  });

  // Confirm training completion
  const confirmTraining = useMutation({
    mutationFn: async ({ feedbackId }: { feedbackId: string }) => {
      const { error } = await supabase
        .from("training_feedback")
        .update({
          training_completed_at: new Date().toISOString(),
        })
        .eq("id", feedbackId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["training-feedback"] });
    },
  });

  // Submit feedback
  const submitFeedback = useMutation({
    mutationFn: async ({
      feedbackId,
      data,
    }: {
      feedbackId: string;
      data: FeedbackUpdate;
    }) => {
      const { error } = await supabase
        .from("training_feedback")
        .update({
          ...data,
          feedback_completed_at: new Date().toISOString(),
        })
        .eq("id", feedbackId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["training-feedback"] });
    },
  });

  // Create feedback record (for manual creation)
  const createFeedback = useMutation({
    mutationFn: async (data: FeedbackInsert) => {
      const { data: result, error } = await supabase
        .from("training_feedback")
        .insert(data)
        .select()
        .single();

      if (error) throw error;
      return result;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["training-feedback"] });
    },
  });

  return {
    feedbacks,
    isLoading,
    confirmTraining,
    submitFeedback,
    createFeedback,
  };
};

// Hook to get single feedback by ID
export const useFeedbackById = (feedbackId: string | undefined) => {
  return useQuery({
    queryKey: ["training-feedback", feedbackId],
    queryFn: async () => {
      if (!feedbackId) return null;

      const { data, error } = await supabase
        .from("training_feedback")
        .select(`
          *,
          training_events (
            id,
            event_date,
            start_time,
            end_time,
            location,
            trainer,
            event_type,
            clinic_name
          )
        `)
        .eq("id", feedbackId)
        .single();

      if (error) throw error;
      return data;
    },
    enabled: !!feedbackId,
  });
};

// Hook to get pending feedback (waiting for confirmation)
export const usePendingFeedback = () => {
  const { user } = useAuth();

  return useQuery({
    queryKey: ["pending-feedback", user?.id],
    queryFn: async () => {
      if (!user?.id) return [];

      const { data, error } = await supabase
        .from("training_feedback")
        .select(`
          *,
          training_events (
            id,
            event_date,
            start_time,
            end_time,
            location,
            trainer,
            event_type,
            clinic_name
          )
        `)
        .eq("user_id", user.id)
        .is("training_completed_at", null)
        .order("created_at", { ascending: false });

      if (error) throw error;
      return data;
    },
    enabled: !!user?.id,
  });
};

// Hook to get feedback awaiting form submission
export const useAwaitingFeedbackForm = () => {
  const { user } = useAuth();

  return useQuery({
    queryKey: ["awaiting-feedback-form", user?.id],
    queryFn: async () => {
      if (!user?.id) return [];

      const { data, error } = await supabase
        .from("training_feedback")
        .select(`
          *,
          training_events (
            id,
            event_date,
            start_time,
            end_time,
            location,
            trainer,
            event_type,
            clinic_name
          )
        `)
        .eq("user_id", user.id)
        .not("training_completed_at", "is", null)
        .is("feedback_completed_at", null)
        .order("training_completed_at", { ascending: false });

      if (error) throw error;
      return data;
    },
    enabled: !!user?.id,
  });
};

// Admin hook to get all feedback for a user
export const useUserFeedbacks = (userId: string | undefined) => {
  return useQuery({
    queryKey: ["user-feedbacks", userId],
    queryFn: async () => {
      if (!userId) return [];

      const { data, error } = await supabase
        .from("training_feedback")
        .select(`
          *,
          training_events (
            id,
            event_date,
            start_time,
            end_time,
            location,
            trainer,
            event_type,
            clinic_name
          )
        `)
        .eq("user_id", userId)
        .order("created_at", { ascending: false });

      if (error) throw error;
      return data;
    },
    enabled: !!userId,
  });
};
