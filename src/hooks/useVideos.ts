import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";

type Video = Database["public"]["Tables"]["videos"]["Row"];
type VideoInsert = Database["public"]["Tables"]["videos"]["Insert"];

export const useVideos = (type?: "story" | "reel") => {
  const queryClient = useQueryClient();

  const { data: videos = [], isLoading, error } = useQuery({
    queryKey: ["videos", type],
    queryFn: async () => {
      let query = supabase
        .from("videos")
        .select("*")
        .order("created_at", { ascending: false });

      if (type) {
        query = query.eq("type", type);
      }

      const { data, error } = await query;
      if (error) throw error;
      return data as Video[];
    },
  });

  const addVideo = useMutation({
    mutationFn: async (video: VideoInsert) => {
      const { data, error } = await supabase
        .from("videos")
        .insert(video)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["videos"] });
    },
  });

  const deleteVideo = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("videos").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["videos"] });
    },
  });

  const updateVideo = useMutation({
    mutationFn: async ({ id, ...updates }: Partial<Video> & { id: string }) => {
      const { data, error } = await supabase
        .from("videos")
        .update(updates)
        .eq("id", id)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["videos"] });
    },
  });

  return {
    videos,
    isLoading,
    error,
    addVideo,
    deleteVideo,
    updateVideo,
  };
};

// Hook per stories attive (non scadute o permanenti)
export const useActiveStories = () => {
  const { data: stories = [], isLoading, error } = useQuery({
    queryKey: ["videos", "active-stories"],
    queryFn: async () => {
      const now = new Date().toISOString();
      
      // Fetch stories that are either permanent (no expiration) or not yet expired
      const { data, error } = await supabase
        .from("videos")
        .select("*")
        .eq("type", "story")
        .or(`expires_at.is.null,expires_at.gt.${now}`)
        .order("created_at", { ascending: false });
      
      if (error) throw error;
      return data as Video[];
    },
    refetchInterval: 60000, // Refresh ogni minuto per aggiornare scadenze
  });

  return { stories, isLoading, error };
};

// Hook per reels ordinati per like
export const useTopReels = (limit = 10) => {
  const { data: reels = [], isLoading, error } = useQuery({
    queryKey: ["videos", "top-reels", limit],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("videos")
        .select("*")
        .eq("type", "reel")
        .order("likes_count", { ascending: false })
        .limit(limit);
      
      if (error) throw error;
      return data as Video[];
    },
  });

  return { reels, isLoading, error };
};
