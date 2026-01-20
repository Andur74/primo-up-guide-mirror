import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { getDeviceId } from "./useDeviceId";
import { useEffect } from "react";

export const useLikes = (videoId?: string) => {
  const queryClient = useQueryClient();
  const deviceId = getDeviceId();

  // Check if current device has liked a specific video
  const { data: hasLiked = false } = useQuery({
    queryKey: ["likes", "check", videoId, deviceId],
    queryFn: async () => {
      if (!videoId) return false;
      const { data, error } = await supabase
        .from("likes")
        .select("id")
        .eq("video_id", videoId)
        .eq("device_id", deviceId)
        .maybeSingle();
      
      if (error) throw error;
      return !!data;
    },
    enabled: !!videoId,
  });

  // Get all likes for current device (to know which videos are liked)
  const { data: likedVideoIds = [] } = useQuery({
    queryKey: ["likes", "device", deviceId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("likes")
        .select("video_id")
        .eq("device_id", deviceId);
      
      if (error) throw error;
      return data.map(l => l.video_id);
    },
  });

  const toggleLike = useMutation({
    mutationFn: async (targetVideoId: string) => {
      const { data: existingLike } = await supabase
        .from("likes")
        .select("id")
        .eq("video_id", targetVideoId)
        .eq("device_id", deviceId)
        .maybeSingle();

      if (existingLike) {
        // Remove like
        const { error } = await supabase
          .from("likes")
          .delete()
          .eq("id", existingLike.id);
        if (error) throw error;
        return { action: "unliked" };
      } else {
        // Add like
        const { error } = await supabase
          .from("likes")
          .insert({ video_id: targetVideoId, device_id: deviceId });
        if (error) throw error;
        return { action: "liked" };
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["likes"] });
      queryClient.invalidateQueries({ queryKey: ["videos"] });
    },
  });

  return {
    hasLiked,
    likedVideoIds,
    toggleLike,
  };
};

// Hook per realtime updates sui like
export const useRealtimeLikes = () => {
  const queryClient = useQueryClient();

  useEffect(() => {
    const channel = supabase
      .channel("likes-changes")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "likes",
        },
        () => {
          queryClient.invalidateQueries({ queryKey: ["videos"] });
          queryClient.invalidateQueries({ queryKey: ["likes"] });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [queryClient]);
};
