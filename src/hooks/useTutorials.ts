import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export interface Tutorial {
  id: string;
  title: string;
  video_url: string;
  thumbnail_url: string | null;
  author: string | null;
  category: string | null;
  order_index: number;
  duration: string | null;
  views_count: number;
  created_at: string;
}

export const useTutorials = () => {
  return useQuery({
    queryKey: ["tutorials"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("videos")
        .select("*")
        .eq("type", "tutorial")
        .order("category", { ascending: true })
        .order("order_index", { ascending: true });

      if (error) throw error;
      return data as Tutorial[];
    },
  });
};

export const useTutorialCategories = () => {
  const { data: tutorials, ...rest } = useTutorials();

  const categories = tutorials
    ? [...new Set(tutorials.map((t) => t.category).filter(Boolean))]
    : [];

  const tutorialsByCategory = categories.reduce((acc, category) => {
    acc[category!] = tutorials?.filter((t) => t.category === category) || [];
    return acc;
  }, {} as Record<string, Tutorial[]>);

  // Add uncategorized
  const uncategorized = tutorials?.filter((t) => !t.category) || [];
  if (uncategorized.length > 0) {
    tutorialsByCategory["Altro"] = uncategorized;
    categories.push("Altro");
  }

  return {
    categories,
    tutorialsByCategory,
    tutorials,
    ...rest,
  };
};
