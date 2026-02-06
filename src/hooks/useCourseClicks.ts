import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useCallback } from "react";
import { useDeviceId } from "./useDeviceId";

interface CourseClickCount {
  course_id: string;
  total_clicks: number;
  unique_clicks: number;
}

export const useCourseClickCounts = () => {
  return useQuery({
    queryKey: ["course-click-counts"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("course_click_counts")
        .select("*");

      if (error) throw error;
      return data as CourseClickCount[];
    },
  });
};

export const useRecordCourseClick = () => {
  const deviceId = useDeviceId();
  const queryClient = useQueryClient();

  const recordClick = useCallback(async (courseId: string) => {
    const { data: { user } } = await supabase.auth.getUser();
    
    const { error } = await supabase
      .from("course_clicks")
      .insert({
        course_id: courseId,
        user_id: user?.id || null,
        device_id: deviceId,
      });

    if (error) {
      console.error("Error recording course click:", error);
    } else {
      // Invalidate cache to update counts
      queryClient.invalidateQueries({ queryKey: ["course-click-counts"] });
    }
  }, [deviceId, queryClient]);

  return { recordClick };
};
