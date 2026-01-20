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

// FAQ items from Guide.tsx - exported for search
export const faqItems = [
  {
    id: "faq-1",
    question: "Cosa devo fare entro le 17:00 del giorno prima?",
    answer:
      "Entro le ore 17:00 del giorno precedente alla migrazione, assicurati di completare tutti gli inserimenti su Dentalware. L'estrazione dei dati avviene proprio in quel momento.",
  },
  {
    id: "faq-2",
    question: "Cosa succede se ho urgenze dopo le 17:00?",
    answer:
      "Se per necessità urgenti devi inserire qualcosa dopo le 17:00, potrai reinserirlo il giorno successivo direttamente su Primo Up.",
  },
  {
    id: "faq-3",
    question: "Quando troverò Primo Up attivo?",
    answer:
      "La mattina della data di migrazione indicata, Primo Up sarà già attivo e funzionante. Il passaggio è immediato.",
  },
  {
    id: "faq-4",
    question: "Potrò ancora consultare Dentalware?",
    answer:
      "Sì, Dentalware resterà disponibile in modalità consultazione per un periodo di tempo.",
  },
  {
    id: "faq-5",
    question: "Quando riceverò la formazione?",
    answer:
      "Le date della formazione verranno comunicate entro 2 settimane dalla data prevista di migrazione.",
  },
  {
    id: "faq-6",
    question: "A chi mi rivolgo se ho dubbi?",
    answer:
      "Per qualsiasi dubbio, puoi rivolgerti al tuo referente di zona o contattare il team di supporto Primo Caredent.",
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
