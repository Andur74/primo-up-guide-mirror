import { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export interface SearchResult {
  id: string;
  title: string;
  description?: string;
  type: "tutorial" | "medico_tutorial" | "course" | "faq" | "post";
  url?: string;
}

// FAQ items for Egoless 2026 program
export const faqItems = [
  {
    id: "faq-1",
    question: "Cos'è Egoless 2026?",
    answer:
      "Egoless 2026 è un programma di formazione commerciale di 5 mesi (Feb-Giu) per Clinic Manager, focalizzato su tecniche di vendita efficaci.",
  },
  {
    id: "faq-2",
    question: "Come funzionano i KPI?",
    answer:
      "I KPI misurano Ticket Fatturato e Accept PV. Il punteggio è calcolato con media mobile a 5 mesi: 70% Ticket + 30% Accept.",
  },
  {
    id: "faq-3",
    question: "Cosa sono i Role Play?",
    answer:
      "Sessioni pratiche di simulazione vendita con tutor, per applicare le tecniche apprese nei materiali formativi.",
  },
  {
    id: "faq-4",
    question: "Come accedo ai materiali?",
    answer:
      "I materiali formativi sono disponibili nella sezione 'Materiali' dell'app, organizzati per tema mensile.",
  },
  {
    id: "faq-5",
    question: "Chi è il mio tutor?",
    answer:
      "Ogni gruppo Egoless ha un tutor assegnato che coordina i role play e fornisce supporto durante il programma.",
  },
  {
    id: "faq-6",
    question: "A chi mi rivolgo per supporto?",
    answer:
      "Per qualsiasi dubbio puoi contattare il tuo tutor o l'Area Manager. Usa la sezione Messaggi per comunicazioni dirette.",
  },
];

export const useGlobalSearch = (searchQuery: string) => {
  const [debouncedQuery, setDebouncedQuery] = useState(searchQuery);

  // Debounce the search query
  useMemo(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(searchQuery);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const normalizedQuery = debouncedQuery.toLowerCase().trim();

  // Fetch tutorials
  const { data: tutorials = [] } = useQuery({
    queryKey: ["search-tutorials", normalizedQuery],
    queryFn: async () => {
      if (!normalizedQuery) return [];
      const { data, error } = await supabase
        .from("videos")
        .select("id, title, category")
        .eq("type", "tutorial")
        .ilike("title", `%${normalizedQuery}%`)
        .limit(5);
      if (error) throw error;
      return data || [];
    },
    enabled: normalizedQuery.length >= 2,
  });

  // Fetch medico tutorials
  const { data: medicoTutorials = [] } = useQuery({
    queryKey: ["search-medico-tutorials", normalizedQuery],
    queryFn: async () => {
      if (!normalizedQuery) return [];
      const { data, error } = await supabase
        .from("videos")
        .select("id, title, category")
        .eq("type", "medico_tutorial")
        .ilike("title", `%${normalizedQuery}%`)
        .limit(5);
      if (error) throw error;
      return data || [];
    },
    enabled: normalizedQuery.length >= 2,
  });

  // Fetch courses
  const { data: courses = [] } = useQuery({
    queryKey: ["search-courses", normalizedQuery],
    queryFn: async () => {
      if (!normalizedQuery) return [];
      const { data, error } = await supabase
        .from("courses")
        .select("id, title, description, url")
        .eq("is_published", true)
        .ilike("title", `%${normalizedQuery}%`)
        .limit(5);
      if (error) throw error;
      return data || [];
    },
    enabled: normalizedQuery.length >= 2,
  });

  // Fetch posts
  const { data: posts = [] } = useQuery({
    queryKey: ["search-posts", normalizedQuery],
    queryFn: async () => {
      if (!normalizedQuery) return [];
      const { data, error } = await supabase
        .from("posts")
        .select("id, title, content")
        .eq("is_published", true)
        .ilike("title", `%${normalizedQuery}%`)
        .limit(5);
      if (error) throw error;
      return data || [];
    },
    enabled: normalizedQuery.length >= 2,
  });

  // Search in FAQ (client-side)
  const faqResults = useMemo(() => {
    if (normalizedQuery.length < 2) return [];
    return faqItems
      .filter(
        (faq) =>
          faq.question.toLowerCase().includes(normalizedQuery) ||
          faq.answer.toLowerCase().includes(normalizedQuery)
      )
      .slice(0, 5);
  }, [normalizedQuery]);

  // Combine all results
  const results: SearchResult[] = useMemo(() => {
    const combined: SearchResult[] = [];

    // Add tutorials
    tutorials.forEach((t) => {
      combined.push({
        id: t.id,
        title: t.title,
        description: t.category || undefined,
        type: "tutorial",
      });
    });

    // Add medico tutorials
    medicoTutorials.forEach((t) => {
      combined.push({
        id: t.id,
        title: t.title,
        description: t.category || undefined,
        type: "medico_tutorial",
      });
    });

    // Add courses
    courses.forEach((c) => {
      combined.push({
        id: c.id,
        title: c.title,
        description: c.description || undefined,
        type: "course",
        url: c.url,
      });
    });

    // Add FAQs
    faqResults.forEach((f) => {
      combined.push({
        id: f.id,
        title: f.question,
        description: f.answer.substring(0, 80) + "...",
        type: "faq",
      });
    });

    // Add posts
    posts.forEach((p) => {
      combined.push({
        id: p.id,
        title: p.title,
        description: p.content?.substring(0, 80) || undefined,
        type: "post",
      });
    });

    return combined;
  }, [tutorials, medicoTutorials, courses, faqResults, posts]);

  const hasResults = results.length > 0;
  const isSearching = normalizedQuery.length >= 2;

  return {
    results,
    hasResults,
    isSearching,
    query: normalizedQuery,
  };
};
