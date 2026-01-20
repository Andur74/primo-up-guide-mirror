import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { notifyNewCourse } from "./useSendNotification";

export interface Course {
  id: string;
  title: string;
  description: string | null;
  url: string;
  thumbnail_url: string | null;
  category: string;
  sort_order: number;
  is_published: boolean;
  created_at: string;
  updated_at: string;
}

export interface CourseInsert extends Omit<Course, "id" | "created_at" | "updated_at"> {
  sendNotification?: boolean;
}

export const useCourses = () => {
  return useQuery({
    queryKey: ["courses"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("courses")
        .select("*")
        .order("sort_order", { ascending: true });

      if (error) throw error;
      return data as Course[];
    },
  });
};

export const useAllCourses = () => {
  return useQuery({
    queryKey: ["courses", "all"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("courses")
        .select("*")
        .order("sort_order", { ascending: true });

      if (error) throw error;
      return data as Course[];
    },
  });
};

export const useAddCourse = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (course: CourseInsert) => {
      const { sendNotification, ...courseData } = course;
      
      const { data, error } = await supabase
        .from("courses")
        .insert(courseData)
        .select()
        .single();

      if (error) throw error;
      
      // Send push notification if requested and course is published
      if (sendNotification && data && data.is_published) {
        notifyNewCourse(data.title).catch(console.error);
      }
      
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["courses"] });
      toast.success("Corso aggiunto con successo");
    },
    onError: (error) => {
      toast.error("Errore nell'aggiunta del corso: " + error.message);
    },
  });
};

export const useUpdateCourse = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, ...updates }: Partial<Course> & { id: string }) => {
      const { data, error } = await supabase
        .from("courses")
        .update({ ...updates, updated_at: new Date().toISOString() })
        .eq("id", id)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["courses"] });
      toast.success("Corso aggiornato con successo");
    },
    onError: (error) => {
      toast.error("Errore nell'aggiornamento del corso: " + error.message);
    },
  });
};

export const useDeleteCourse = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from("courses")
        .delete()
        .eq("id", id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["courses"] });
      toast.success("Corso eliminato con successo");
    },
    onError: (error) => {
      toast.error("Errore nell'eliminazione del corso: " + error.message);
    },
  });
};
