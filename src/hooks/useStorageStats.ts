import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";

interface StorageStats {
  videosCount: number;
  thumbnailsCount: number;
  videosSizeMB: number;
  thumbnailsSizeMB: number;
  totalSizeMB: number;
  limitMB: number;
  usagePercent: number;
  isNearLimit: boolean;
  isCritical: boolean;
}

const STORAGE_LIMIT_MB = 1024; // 1GB limit - adjust based on your plan
const WARNING_THRESHOLD = 80; // Show warning at 80%
const CRITICAL_THRESHOLD = 95; // Critical at 95%

export const useStorageStats = () => {
  const [stats, setStats] = useState<StorageStats | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const fetchStorageStats = async () => {
    setIsLoading(true);
    setError(null);

    try {
      // Get videos bucket contents
      const { data: videosData, error: videosError } = await supabase.storage
        .from("videos")
        .list("uploads", { limit: 1000 });

      if (videosError) throw videosError;

      // Get thumbnails bucket contents
      const { data: thumbnailsData, error: thumbnailsError } = await supabase.storage
        .from("thumbnails")
        .list("uploads", { limit: 1000 });

      if (thumbnailsError) throw thumbnailsError;

      // Calculate sizes
      const videosSizeBytes = videosData?.reduce((sum, file) => sum + (file.metadata?.size || 0), 0) || 0;
      const thumbnailsSizeBytes = thumbnailsData?.reduce((sum, file) => sum + (file.metadata?.size || 0), 0) || 0;
      
      const videosSizeMB = videosSizeBytes / (1024 * 1024);
      const thumbnailsSizeMB = thumbnailsSizeBytes / (1024 * 1024);
      const totalSizeMB = videosSizeMB + thumbnailsSizeMB;
      const usagePercent = (totalSizeMB / STORAGE_LIMIT_MB) * 100;

      setStats({
        videosCount: videosData?.length || 0,
        thumbnailsCount: thumbnailsData?.length || 0,
        videosSizeMB,
        thumbnailsSizeMB,
        totalSizeMB,
        limitMB: STORAGE_LIMIT_MB,
        usagePercent,
        isNearLimit: usagePercent >= WARNING_THRESHOLD,
        isCritical: usagePercent >= CRITICAL_THRESHOLD,
      });
    } catch (err) {
      console.error("Error fetching storage stats:", err);
      setError(err as Error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchStorageStats();
  }, []);

  return {
    stats,
    isLoading,
    error,
    refetch: fetchStorageStats,
  };
};
