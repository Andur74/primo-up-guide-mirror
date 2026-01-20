import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { notifyNewTraining, sendPushNotification } from "./useSendNotification";

export interface ParticipantData {
  user_id?: string;
  name: string;
  email: string;
  isRegistered: boolean;
}

export interface TrainingEvent {
  id: string;
  event_date: string;
  event_type: "aula" | "clinica";
  start_time: string;
  end_time: string;
  location: string;
  trainer: string;
  participants: string[];
  participants_data: ParticipantData[] | null;
  clinic_name: string | null;
  notes: string | null;
  created_at: string;
}

export interface TrainingEventInsert {
  event_date: string;
  event_type: "aula" | "clinica";
  start_time: string;
  end_time: string;
  location: string;
  trainer: string;
  participants: string[];
  participants_data?: ParticipantData[];
  clinic_name?: string | null;
  notes?: string | null;
  sendNotification?: boolean;
}

interface TrainingDataForEmail {
  event_date: string;
  start_time: string;
  end_time: string;
  location: string;
  trainer: string;
  event_type: string;
  clinic_name?: string | null;
}

// Helper to send notifications to new participants
const notifyNewParticipants = async (
  newParticipants: ParticipantData[],
  trainingData: TrainingDataForEmail
) => {
  for (const participant of newParticipants) {
    try {
      // Send email to all new participants
      await supabase.functions.invoke("send-email", {
        body: {
          action: "send-training-invitation",
          training_data: trainingData,
          participant,
        },
      });
      console.log(`Training invitation email sent to ${participant.email}`);

      // Send push notification only to registered users
      if (participant.isRegistered && participant.user_id) {
        const dateFormatted = new Date(trainingData.event_date).toLocaleDateString("it-IT", {
          day: "numeric",
          month: "long",
        });

        await sendPushNotification({
          event_type: "training_assignment",
          title: "📅 Sei stato inserito in formazione!",
          body: `${dateFormatted} - ${trainingData.location}`,
          url: "/my-clinic",
          user_ids: [participant.user_id],
        });
        console.log(`Push notification sent to user ${participant.user_id}`);
      }
    } catch (error) {
      console.error(`Error notifying participant ${participant.email}:`, error);
    }
  }
};

// Helper to notify all participants about event cancellation
const notifyEventCancellation = async (
  participants: ParticipantData[],
  trainingData: TrainingDataForEmail
) => {
  if (participants.length === 0) return;

  try {
    await supabase.functions.invoke("send-email", {
      body: {
        action: "send-training-cancellation",
        training_data: trainingData,
        participants,
      },
    });
    console.log(`Cancellation email sent to ${participants.length} participants`);

    // Send push notifications to registered users
    const registeredUserIds = participants
      .filter(p => p.isRegistered && p.user_id)
      .map(p => p.user_id as string);

    if (registeredUserIds.length > 0) {
      const dateFormatted = new Date(trainingData.event_date).toLocaleDateString("it-IT", {
        day: "numeric",
        month: "long",
      });

      await sendPushNotification({
        event_type: "training_cancelled",
        title: "❌ Formazione Annullata",
        body: `La formazione del ${dateFormatted} è stata annullata`,
        url: "/my-clinic",
        user_ids: registeredUserIds,
      });
    }
  } catch (error) {
    console.error("Error sending cancellation notifications:", error);
  }
};

// Helper to notify all participants about date change
const notifyDateChange = async (
  participants: ParticipantData[],
  trainingData: TrainingDataForEmail,
  oldDate: string,
  newDate: string
) => {
  if (participants.length === 0) return;

  try {
    await supabase.functions.invoke("send-email", {
      body: {
        action: "send-training-date-changed",
        training_data: trainingData,
        participants,
        old_date: oldDate,
        new_date: newDate,
      },
    });
    console.log(`Date change email sent to ${participants.length} participants`);

    // Send push notifications to registered users
    const registeredUserIds = participants
      .filter(p => p.isRegistered && p.user_id)
      .map(p => p.user_id as string);

    if (registeredUserIds.length > 0) {
      const newDateFormatted = new Date(newDate).toLocaleDateString("it-IT", {
        day: "numeric",
        month: "long",
      });

      await sendPushNotification({
        event_type: "training_date_changed",
        title: "📅 Data Formazione Modificata",
        body: `La formazione è stata spostata al ${newDateFormatted}`,
        url: "/my-clinic",
        user_ids: registeredUserIds,
      });
    }
  } catch (error) {
    console.error("Error sending date change notifications:", error);
  }
};

// Helper to notify a participant about removal from training
const notifyParticipantRemoval = async (
  participant: ParticipantData,
  trainingData: TrainingDataForEmail
) => {
  try {
    await supabase.functions.invoke("send-email", {
      body: {
        action: "send-training-removal",
        training_data: trainingData,
        participant,
      },
    });
    console.log(`Removal email sent to ${participant.email}`);

    // Send push notification if registered
    if (participant.isRegistered && participant.user_id) {
      const dateFormatted = new Date(trainingData.event_date).toLocaleDateString("it-IT", {
        day: "numeric",
        month: "long",
      });

      await sendPushNotification({
        event_type: "training_removal",
        title: "ℹ️ Aggiornamento Formazione",
        body: `Sei stato rimosso dalla formazione del ${dateFormatted}`,
        url: "/my-clinic",
        user_ids: [participant.user_id],
      });
    }
  } catch (error) {
    console.error(`Error sending removal notification to ${participant.email}:`, error);
  }
};

export const useTrainingEvents = () => {
  const queryClient = useQueryClient();

  const { data: events = [], isLoading, error } = useQuery({
    queryKey: ["training-events"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("training_events")
        .select("*")
        .order("event_date", { ascending: true });

      if (error) throw error;
      
      return (data || []).map(event => ({
        ...event,
        event_type: event.event_type as "aula" | "clinica",
        participants_data: (event.participants_data as unknown as ParticipantData[]) || [],
      })) as TrainingEvent[];
    },
  });

  const addEvent = useMutation({
    mutationFn: async (event: TrainingEventInsert) => {
      const { sendNotification, ...eventData } = event;
      
      const { data, error } = await supabase
        .from("training_events")
        .insert(eventData as any)
        .select()
        .single();

      if (error) throw error;
      
      if (sendNotification && data) {
        notifyNewTraining(data.event_date, data.location).catch(console.error);
      }

      if (eventData.participants_data && eventData.participants_data.length > 0) {
        notifyNewParticipants(eventData.participants_data, {
          event_date: data.event_date,
          start_time: data.start_time,
          end_time: data.end_time,
          location: data.location,
          trainer: data.trainer,
          event_type: data.event_type,
          clinic_name: data.clinic_name,
        }).catch(console.error);
      }
      
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["training-events"] });
    },
  });

  const updateEvent = useMutation({
    mutationFn: async ({ 
      id, 
      previousParticipantsData,
      previousEventDate,
      ...updates 
    }: Partial<TrainingEvent> & { 
      id: string;
      previousParticipantsData?: ParticipantData[];
      previousEventDate?: string;
    }) => {
      const { data, error } = await supabase
        .from("training_events")
        .update(updates as any)
        .eq("id", id)
        .select()
        .single();

      if (error) throw error;

      const trainingData: TrainingDataForEmail = {
        event_date: data.event_date,
        start_time: data.start_time,
        end_time: data.end_time,
        location: data.location,
        trainer: data.trainer,
        event_type: data.event_type,
        clinic_name: data.clinic_name,
      };

      // Check if date changed
      if (previousEventDate && updates.event_date && previousEventDate !== updates.event_date) {
        const existingParticipants = (updates.participants_data as ParticipantData[]) || 
                                      previousParticipantsData || [];
        if (existingParticipants.length > 0) {
          notifyDateChange(existingParticipants, trainingData, previousEventDate, updates.event_date).catch(console.error);
        }
      }

      if (updates.participants_data && previousParticipantsData) {
        const previousEmails = new Set(previousParticipantsData.map(p => p.email.toLowerCase()));
        const currentEmails = new Set((updates.participants_data as ParticipantData[]).map(p => p.email.toLowerCase()));
        
        // Find new participants
        const newParticipants = (updates.participants_data as ParticipantData[]).filter(
          p => !previousEmails.has(p.email.toLowerCase())
        );

        // Find removed participants (only if date didn't change - otherwise they already got the date change notification)
        const removedParticipants = previousParticipantsData.filter(
          p => p.email && !currentEmails.has(p.email.toLowerCase())
        );

        // Notify new participants
        if (newParticipants.length > 0) {
          notifyNewParticipants(newParticipants, trainingData).catch(console.error);
        }

        // Notify removed participants (only if date didn't change)
        if (removedParticipants.length > 0 && !(previousEventDate && updates.event_date && previousEventDate !== updates.event_date)) {
          for (const removedParticipant of removedParticipants) {
            notifyParticipantRemoval(removedParticipant, trainingData).catch(console.error);
          }
        }
      }

      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["training-events"] });
    },
  });

  const deleteEvent = useMutation({
    mutationFn: async ({ id, event }: { id: string; event?: TrainingEvent }) => {
      // If event data is provided, notify all participants about cancellation first
      if (event && event.participants_data && (event.participants_data as ParticipantData[]).length > 0) {
        const trainingData: TrainingDataForEmail = {
          event_date: event.event_date,
          start_time: event.start_time,
          end_time: event.end_time,
          location: event.location,
          trainer: event.trainer,
          event_type: event.event_type,
          clinic_name: event.clinic_name,
        };

        await notifyEventCancellation(event.participants_data as ParticipantData[], trainingData);
      }

      const { error } = await supabase
        .from("training_events")
        .delete()
        .eq("id", id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["training-events"] });
    },
  });

  return {
    events,
    isLoading,
    error,
    addEvent,
    updateEvent,
    deleteEvent,
  };
};

// Hook per ricerca formazione per partecipante
export const useTrainingSearch = (participantName: string) => {
  const { data: events = [], isLoading } = useQuery({
    queryKey: ["training-search", participantName],
    queryFn: async () => {
      if (!participantName.trim()) return [];

      const { data, error } = await supabase
        .from("training_events")
        .select("*")
        .order("event_date", { ascending: true });

      if (error) throw error;

      const searchTerm = participantName.toLowerCase().trim();
      const typedData = (data || []).map(event => ({
        ...event,
        event_type: event.event_type as "aula" | "clinica",
        participants_data: (event.participants_data as unknown as ParticipantData[]) || [],
      })) as TrainingEvent[];
      
      return typedData.filter((event) =>
        event.participants.some((p) =>
          p.toLowerCase().includes(searchTerm)
        )
      );
    },
    enabled: participantName.trim().length > 0,
  });

  return { events, isLoading };
};
