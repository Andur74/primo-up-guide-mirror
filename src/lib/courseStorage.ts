import { supabase } from "@/integrations/supabase/client";

interface UploadResult {
  url: string;
  path: string;
}

export const uploadCourseFile = async (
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
      simulatedProgress = Math.min(simulatedProgress + 10, 90);
      onProgress(simulatedProgress);
    }, 150);
  }

  try {
    const { data, error } = await supabase.storage
      .from("courses")
      .upload(filePath, file, {
        cacheControl: "3600",
        upsert: false,
      });

    if (progressInterval) {
      clearInterval(progressInterval);
    }

    if (error) {
      console.error("Course file upload error:", error);
      throw error;
    }

    if (onProgress) {
      onProgress(100);
    }

    const { data: urlData } = supabase.storage
      .from("courses")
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

export const deleteCourseFile = async (path: string): Promise<void> => {
  const { error } = await supabase.storage.from("courses").remove([path]);
  if (error) throw error;
};
