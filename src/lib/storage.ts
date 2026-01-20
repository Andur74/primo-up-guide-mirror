import { supabase } from "@/integrations/supabase/client";

interface UploadResult {
  url: string;
  path: string;
}

export const uploadVideo = async (
  file: File,
  onProgress?: (progress: number) => void
): Promise<UploadResult> => {
  const fileExt = file.name.split(".").pop();
  const fileName = `${crypto.randomUUID()}.${fileExt}`;
  const filePath = `uploads/${fileName}`;

  // Simulate progress since Supabase SDK doesn't provide real progress
  let progressInterval: ReturnType<typeof setInterval> | null = null;
  if (onProgress) {
    let simulatedProgress = 0;
    progressInterval = setInterval(() => {
      simulatedProgress = Math.min(simulatedProgress + 5, 90);
      onProgress(simulatedProgress);
    }, 200);
  }

  try {
    const { data, error } = await supabase.storage
      .from("videos")
      .upload(filePath, file, {
        cacheControl: "3600",
        upsert: false,
      });

    if (progressInterval) {
      clearInterval(progressInterval);
    }

    if (error) {
      console.error("Video upload error:", error);
      throw error;
    }

    if (onProgress) {
      onProgress(100);
    }

    const { data: urlData } = supabase.storage
      .from("videos")
      .getPublicUrl(filePath);

    return {
      url: urlData.publicUrl,
      path: filePath,
    };
  } catch (err) {
    if (progressInterval) {
      clearInterval(progressInterval);
    }
    throw err;
  }
};

export const uploadThumbnail = async (file: File): Promise<UploadResult> => {
  const fileExt = file.name.split(".").pop();
  const fileName = `${crypto.randomUUID()}.${fileExt}`;
  const filePath = `uploads/${fileName}`;

  const { data, error } = await supabase.storage
    .from("thumbnails")
    .upload(filePath, file, {
      cacheControl: "3600",
      upsert: false,
    });

  if (error) {
    console.error("Thumbnail upload error:", error);
    throw error;
  }

  const { data: urlData } = supabase.storage
    .from("thumbnails")
    .getPublicUrl(filePath);

  return {
    url: urlData.publicUrl,
    path: filePath,
  };
};

export const deleteVideoFile = async (path: string): Promise<void> => {
  const { error } = await supabase.storage.from("videos").remove([path]);
  if (error) throw error;
};

export const deleteThumbnailFile = async (path: string): Promise<void> => {
  const { error } = await supabase.storage.from("thumbnails").remove([path]);
  if (error) throw error;
};

// Generate video thumbnail from video file with timeout
export const generateVideoThumbnail = (
  videoFile: File,
  timeoutMs: number = 15000
): Promise<Blob | null> => {
  return new Promise((resolve) => {
    const video = document.createElement("video");
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");
    let resolved = false;

    // Set a timeout to prevent hanging
    const timeout = setTimeout(() => {
      if (!resolved) {
        console.warn("Thumbnail generation timed out");
        cleanup();
        resolve(null);
      }
    }, timeoutMs);

    const cleanup = () => {
      resolved = true;
      clearTimeout(timeout);
      video.removeEventListener("loadedmetadata", handleMetadata);
      video.removeEventListener("seeked", handleSeeked);
      video.removeEventListener("error", handleError);
      try {
        video.pause();
        video.src = "";
        URL.revokeObjectURL(video.src);
      } catch (e) {
        // Ignore cleanup errors
      }
    };

    const captureThumbnail = () => {
      try {
        canvas.width = video.videoWidth || 640;
        canvas.height = video.videoHeight || 360;
        ctx?.drawImage(video, 0, 0, canvas.width, canvas.height);

        canvas.toBlob(
          (blob) => {
            if (!resolved) {
              cleanup();
              resolve(blob);
            }
          },
          "image/jpeg",
          0.85
        );
      } catch (e) {
        console.error("Error generating thumbnail:", e);
        if (!resolved) {
          cleanup();
          resolve(null);
        }
      }
    };

    const handleSeeked = () => {
      captureThumbnail();
    };

    const handleMetadata = () => {
      // Seek to 0.5 seconds or 10% of duration, whichever is smaller
      const seekTime = Math.min(0.5, video.duration * 0.1);
      video.currentTime = seekTime;
    };

    const handleError = (e: Event) => {
      console.error("Video load error for thumbnail:", e);
      if (!resolved) {
        cleanup();
        resolve(null);
      }
    };

    // Configure video element for thumbnail extraction
    video.preload = "auto";
    video.muted = true;
    video.playsInline = true;
    video.crossOrigin = "anonymous";
    
    // Add event listeners
    video.addEventListener("loadedmetadata", handleMetadata);
    video.addEventListener("seeked", handleSeeked);
    video.addEventListener("error", handleError);

    try {
      const objectUrl = URL.createObjectURL(videoFile);
      video.src = objectUrl;
      video.load(); // Explicitly load the video
    } catch (e) {
      console.error("Error creating video URL:", e);
      if (!resolved) {
        cleanup();
        resolve(null);
      }
    }
  });
};
