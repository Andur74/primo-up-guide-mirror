import { supabase } from "@/integrations/supabase/client";

interface SendNotificationParams {
  event_type: string;
  title?: string;
  body?: string;
  url?: string;
  user_ids?: string[];
  log_notification?: boolean;
}

export const sendPushNotification = async (params: SendNotificationParams) => {
  try {
    const { data, error } = await supabase.functions.invoke("send-push-notification", {
      body: params,
    });

    if (error) {
      console.error("Error sending push notification:", error);
      return { success: false, error };
    }

    console.log("Push notification result:", data);
    return { success: true, data };
  } catch (error) {
    console.error("Exception sending push notification:", error);
    return { success: false, error };
  }
};

// Helper functions for specific notification types
export const notifyNewPost = async (postTitle: string) => {
  return sendPushNotification({
    event_type: "new_post",
    title: "📢 Nuovo annuncio",
    body: postTitle,
    url: "/home",
  });
};

export const notifyNewTraining = async (eventDate: string, location: string) => {
  const dateFormatted = new Date(eventDate).toLocaleDateString("it-IT", {
    day: "numeric",
    month: "long",
  });
  
  return sendPushNotification({
    event_type: "new_training",
    title: "📅 Nuova formazione programmata",
    body: `${dateFormatted} - ${location}`,
    url: "/my-clinic",
  });
};

export const notifyNewCourse = async (courseTitle: string) => {
  return sendPushNotification({
    event_type: "new_course",
    title: "🎓 Nuovo corso disponibile",
    body: courseTitle,
    url: "/materials",
  });
};
