import { supabase } from "@/integrations/supabase/client";
import { useDeviceId } from "./useDeviceId";
import { useCallback } from "react";

export const useViews = () => {
  const deviceId = useDeviceId();

  const recordView = useCallback(async (videoId: string) => {
    if (!deviceId) return;

    try {
      // Use upsert to avoid duplicate key errors
      const { error } = await supabase
        .from("views")
        .upsert(
          { video_id: videoId, device_id: deviceId },
          { onConflict: "video_id,device_id", ignoreDuplicates: true }
        );

      if (error && error.code !== "23505") {
        // Ignore unique constraint violations
        console.error("Error recording view:", error);
      }
    } catch (err) {
      console.error("Error recording view:", err);
    }
  }, [deviceId]);

  return { recordView };
};

// Utility function to format view counts
export const formatViewCount = (count: number): string => {
  if (count >= 1000000) {
    return `${(count / 1000000).toFixed(1).replace(/\.0$/, "")}M`;
  }
  if (count >= 1000) {
    return `${(count / 1000).toFixed(1).replace(/\.0$/, "")}K`;
  }
  return count.toString();
};
