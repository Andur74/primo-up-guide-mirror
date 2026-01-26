import { useMemo, useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  CommandDialog,
  CommandList,
} from "@/components/ui/command";
import { 
  Play, 
  Stethoscope, 
  GraduationCap, 
  HelpCircle, 
  Newspaper, 
  Search, 
  Sparkles,
  Loader2,
  ExternalLink,
  FileText
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { DialogTitle } from "@/components/ui/dialog";
import { VisuallyHidden } from "@radix-ui/react-visually-hidden";
import { PdfViewer } from "@/components/pdf/PdfViewer";
import TutorialPlayer from "@/components/tutorials/TutorialPlayer";
import type { Tutorial } from "@/hooks/useTutorials";

interface SearchLink {
  type: "tutorial" | "medico_tutorial" | "course" | "faq" | "post" | "pdf" | "coursepdf";
  id: string;
  title: string;
  page?: number;
  url?: string;
  video_url?: string;
  category?: string | null;
}

interface GlobalSearchProps {
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

const typeIcons = {
  tutorial: Play,
  medico_tutorial: Stethoscope,
  course: GraduationCap,
  faq: HelpCircle,
  post: Newspaper,
  pdf: FileText,
  coursepdf: FileText,
};

const typeLabels = {
  tutorial: "Tutorial",
  medico_tutorial: "Tutorial Medici",
  course: "Corsi",
  faq: "FAQ",
  post: "News",
  pdf: "Materiale PDF",
  coursepdf: "PDF Corso",
};

const typeColors = {
  tutorial: "text-blue-500",
  medico_tutorial: "text-purple-500",
  course: "text-green-500",
  faq: "text-amber-500",
  post: "text-pink-500",
  pdf: "text-red-500",
  coursepdf: "text-red-500",
};

export const GlobalSearch = ({ open, onOpenChange }: GlobalSearchProps) => {
  const [internalOpen, setInternalOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [aiResponse, setAiResponse] = useState<string | null>(null);
  const [links, setLinks] = useState<SearchLink[]>([]);
  const navigate = useNavigate();

  // Video player state (for tutorial links)
  const [tutorialPlayerOpen, setTutorialPlayerOpen] = useState(false);
  const [tutorialToPlay, setTutorialToPlay] = useState<Tutorial | null>(null);
  
  // PDF Viewer state
  const [pdfViewerOpen, setPdfViewerOpen] = useState(false);
  const [pdfViewerUrl, setPdfViewerUrl] = useState("");
  const [pdfViewerPage, setPdfViewerPage] = useState(1);
  const [pdfViewerTitle, setPdfViewerTitle] = useState("");
  
  const isOpen = open ?? internalOpen;
  const setIsOpen = onOpenChange ?? setInternalOpen;

  // Keyboard shortcut (Cmd/Ctrl + K)
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setIsOpen(!isOpen);
      }
    };
    document.addEventListener("keydown", down);
    return () => document.removeEventListener("keydown", down);
  }, [isOpen, setIsOpen]);

  // Reset state when dialog closes
  useEffect(() => {
    if (!isOpen) {
      setQuery("");
      setAiResponse(null);
      setLinks([]);
    }
  }, [isOpen]);

  const filteredLinks = useMemo(() => {
    const q = query.toLowerCase().trim();
    const tokens = q.split(/\s+/).filter((t) => t.length >= 4);

    return links.filter((l) => {
      // Always keep the Manuale Egoless link if it shows up
      if (l.type === "course" && l.title.toLowerCase().includes("manuale egoless")) return true;

      // Hide generic/unrelated courses when they don't match any query token
      if (l.type === "course" && tokens.length > 0) {
        const title = l.title.toLowerCase();
        const matches = tokens.some((t) => title.includes(t));
        return matches;
      }

      return true;
    });
  }, [links, query]);

  const handleSearch = async () => {
    if (query.trim().length < 2) return;
    
    setIsLoading(true);
    setAiResponse(null);
    setLinks([]);

    try {
      const { data, error } = await supabase.functions.invoke("ai-search", {
        body: { query: query.trim() },
      });

      if (error) throw error;

      setAiResponse(data.response);
      setLinks(data.links || []);
    } catch (err) {
      console.error("AI search error:", err);
      toast.error("Errore nella ricerca AI");
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !isLoading) {
      e.preventDefault();
      handleSearch();
    }
  };

  const handleLinkClick = async (link: SearchLink) => {
    if (link.type === "pdf") {
      // Fetch theme to get PDF path
      try {
        const { data: theme } = await supabase
          .from("egoless_monthly_themes")
          .select("pdf_path, title")
          .eq("id", link.id)
          .single();
        
        if (theme?.pdf_path) {
          const { data: urlData } = supabase.storage
            .from("theme-materials")
            .getPublicUrl(theme.pdf_path);
          
          setPdfViewerUrl(urlData.publicUrl);
          setPdfViewerPage(link.page || 1);
          setPdfViewerTitle(link.title);
          setPdfViewerOpen(true);
          setIsOpen(false);
        } else {
          toast.error("PDF non collegato/indicizzato. In Admin → Egoless → Temi carica il PDF e salva (indicizzazione).", {
            duration: 6000,
          });
        }
      } catch (err) {
        console.error("Error fetching PDF:", err);
        toast.error("Errore nel caricamento del PDF");
      }
      return;
    }
    
    if (link.type === "coursepdf") {
      // Fetch course to get PDF URL
      try {
        const { data: course } = await supabase
          .from("courses")
          .select("url, title")
          .eq("id", link.id)
          .single();
        
        if (course?.url && course.url.toLowerCase().includes('.pdf')) {
          setPdfViewerUrl(course.url);
          setPdfViewerPage(link.page || 1);
          setPdfViewerTitle(link.title);
          setPdfViewerOpen(true);
          setIsOpen(false);
        } else {
          toast.error("PDF del corso non trovato.");
        }
      } catch (err) {
        console.error("Error fetching course PDF:", err);
        toast.error("Errore nel caricamento del PDF del corso");
      }
      return;
    }

    if (link.type === "tutorial" || link.type === "medico_tutorial") {
      // Prefer opening the tutorial player directly (works even if user is already on /materials)
      try {
        let videoUrl = link.video_url;
        let category = link.category ?? null;

        if (!videoUrl) {
          const { data, error } = await supabase
            .from("videos")
            .select("id, title, category, video_url")
            .eq("id", link.id)
            .maybeSingle();

          if (error) throw error;
          videoUrl = data?.video_url || undefined;
          category = data?.category ?? null;
        }

        if (!videoUrl) {
          toast.error("Video non disponibile");
          return;
        }

        // TutorialPlayer expects the full Tutorial shape; we provide safe defaults.
        const tutorial: Tutorial = {
          id: link.id,
          title: link.title,
          video_url: videoUrl,
          category,
          thumbnail_url: null,
          author: null,
          order_index: 0,
          duration: null,
          views_count: 0,
          created_at: new Date().toISOString(),
        };

        setTutorialToPlay(tutorial);
        setTutorialPlayerOpen(true);
        setIsOpen(false);
      } catch (err) {
        console.error("Error opening tutorial:", err);
        toast.error("Errore nell'apertura del tutorial");
      }
      return;
    }

    if (link.type === "course") {
      // Open external course directly (no-op navigation to /materials would look like "nothing happens")
      const openUrl = (url: string) => {
        if (url.toLowerCase().includes(".pdf")) {
          setPdfViewerUrl(url);
          setPdfViewerPage(1);
          setPdfViewerTitle(link.title);
          setPdfViewerOpen(true);
          return;
        }
        window.open(url, "_blank", "noopener,noreferrer");
      };

      try {
        if (link.url) {
          openUrl(link.url);
          setIsOpen(false);
          return;
        }

        const { data, error } = await supabase
          .from("courses")
          .select("url")
          .eq("id", link.id)
          .maybeSingle();

        if (error) throw error;
        if (!data?.url) {
          toast.error("Corso non trovato");
          return;
        }

        openUrl(data.url);
        setIsOpen(false);
      } catch (err) {
        console.error("Error opening course:", err);
        toast.error("Errore nell'apertura del corso");
      }
      return;
    }
    
    setIsOpen(false);
    
    // At this point only non-media links remain (tutorial/course are handled above)
    switch (link.type) {
      case "faq":
        navigate("/materials");
        break;
      case "post":
        navigate(`/?post=${link.id}`);
        break;
    }
  };

  return (
    <>
      <CommandDialog open={isOpen} onOpenChange={setIsOpen}>
        <VisuallyHidden>
          <DialogTitle>Cerca nell'app con AI</DialogTitle>
        </VisuallyHidden>
        <div className="flex items-center border-b px-3 pr-12">
          <Sparkles className="mr-2 h-4 w-4 shrink-0 text-primary" />
          <input
            className="flex h-11 w-full rounded-md bg-transparent py-3 text-sm outline-none placeholder:text-muted-foreground disabled:cursor-not-allowed disabled:opacity-50"
            placeholder="Chiedi all'AI... (es: come creo un appuntamento?)"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
          />
          <Button 
            size="sm" 
            onClick={handleSearch} 
            disabled={isLoading || query.trim().length < 2}
            className="ml-2 shrink-0"
          >
            {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
          </Button>
        </div>
        <CommandList className="max-h-[400px]">
          {!aiResponse && !isLoading && (
            <div className="py-8 text-center text-sm text-muted-foreground">
              <Sparkles className="h-10 w-10 mx-auto mb-3 text-primary/30" />
              <p className="font-medium">Assistente AI di Primo Up</p>
              <p className="mt-1">Scrivi la tua domanda e premi Invio</p>
              <p className="text-xs mt-2 text-muted-foreground/70">
                Posso aiutarti a trovare tutorial, corsi, FAQ, PDF formativi e informazioni sulla migrazione
              </p>
            </div>
          )}

          {isLoading && (
            <div className="py-12 text-center">
              <Loader2 className="h-8 w-8 mx-auto mb-3 animate-spin text-primary" />
              <p className="text-sm text-muted-foreground">Sto cercando...</p>
            </div>
          )}

          {aiResponse && (
            <div className="p-4 space-y-4">
              {/* AI Response */}
              <div className="bg-primary/5 rounded-lg p-4 border border-primary/10">
                <div className="flex items-start gap-3">
                  <div className="p-2 bg-primary/10 rounded-full shrink-0">
                    <Sparkles className="h-4 w-4 text-primary" />
                  </div>
                  <p className="text-sm leading-relaxed text-foreground">{aiResponse}</p>
                </div>
              </div>

              {/* Related Links */}
              {filteredLinks.length > 0 && (
                <div className="space-y-2">
                  <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide px-1">
                    Contenuti correlati
                  </p>
                  <div className="space-y-1">
                    {filteredLinks.map((link, index) => {
                      const Icon = typeIcons[link.type];
                      const colorClass = typeColors[link.type];
                      const label = typeLabels[link.type];
                      
                      return (
                        <button
                          key={`${link.type}-${link.id}-${index}`}
                          onClick={() => handleLinkClick(link)}
                          className="w-full flex items-center gap-3 p-3 rounded-lg hover:bg-muted transition-colors text-left group"
                        >
                          <Icon className={`h-4 w-4 ${colorClass} shrink-0`} />
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium truncate">{link.title}</p>
                            <p className="text-xs text-muted-foreground">{label}</p>
                          </div>
                          <ExternalLink className="h-3 w-3 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}
        </CommandList>
      </CommandDialog>

      {/* Tutorial Player Overlay */}
      {tutorialPlayerOpen && tutorialToPlay && (
        <TutorialPlayer
          tutorial={tutorialToPlay}
          onClose={() => {
            setTutorialPlayerOpen(false);
            setTutorialToPlay(null);
          }}
        />
      )}

      {/* PDF Viewer Modal */}
      <PdfViewer
        open={pdfViewerOpen}
        onOpenChange={setPdfViewerOpen}
        pdfUrl={pdfViewerUrl}
        initialPage={pdfViewerPage}
        title={pdfViewerTitle}
      />
    </>
  );
};

// Trigger button component
export const GlobalSearchTrigger = ({ showLabel = false }: { showLabel?: boolean }) => {
  const [open, setOpen] = useState(false);

  return (
    <>
      {showLabel ? (
        <Button
          variant="ghost"
          className="h-11 px-4 rounded-full bg-white hover:bg-white/90 shadow-md gap-2"
          onClick={() => setOpen(true)}
        >
          <Search className="h-5 w-5 text-primary" />
          <span className="text-primary font-medium">Cerca con AI</span>
        </Button>
      ) : (
        <Button
          variant="ghost"
          size="icon"
          className="w-11 h-11 rounded-full bg-white hover:bg-white/90 shadow-md"
          onClick={() => setOpen(true)}
        >
          <Search className="h-7 w-7 text-primary" />
        </Button>
      )}
      <GlobalSearch open={open} onOpenChange={setOpen} />
    </>
  );
};

export default GlobalSearch;
