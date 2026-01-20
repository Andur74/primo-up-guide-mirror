import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { ChevronDown, ChevronRight, Play } from "lucide-react";
import { useTutorialCategories, type Tutorial } from "@/hooks/useTutorials";
import { useViews } from "@/hooks/useViews";
import TutorialCard from "./TutorialCard";
import TutorialPlayer from "./TutorialPlayer";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";

const WATCHED_KEY = "primo-up-watched-tutorials";

interface TutorialListProps {
  initialSelectedId?: string | null;
}

const TutorialList = ({ initialSelectedId }: TutorialListProps) => {
  const { categories, tutorialsByCategory, isLoading, tutorials } = useTutorialCategories();
  const { recordView } = useViews();
  const [openCategories, setOpenCategories] = useState<string[]>([]);
  const [selectedTutorial, setSelectedTutorial] = useState<Tutorial | null>(null);
  const [watchedIds, setWatchedIds] = useState<string[]>([]);

  // Load watched tutorials
  useEffect(() => {
    const saved = localStorage.getItem(WATCHED_KEY);
    if (saved) setWatchedIds(JSON.parse(saved));
  }, []);

  // Handle initial selected tutorial from URL
  useEffect(() => {
    if (initialSelectedId && tutorials) {
      const tutorial = tutorials.find((t) => t.id === initialSelectedId);
      if (tutorial) {
        handleSelectTutorial(tutorial);
        // Open the category containing this tutorial
        if (tutorial.category && !openCategories.includes(tutorial.category)) {
          setOpenCategories((prev) => [...prev, tutorial.category!]);
        }
      }
    }
  }, [initialSelectedId, tutorials]);


  const toggleCategory = (category: string) => {
    setOpenCategories((prev) =>
      prev.includes(category)
        ? prev.filter((c) => c !== category)
        : [...prev, category]
    );
  };

  const markAsWatched = (id: string) => {
    if (!watchedIds.includes(id)) {
      const newWatched = [...watchedIds, id];
      setWatchedIds(newWatched);
      localStorage.setItem(WATCHED_KEY, JSON.stringify(newWatched));
    }
  };

  const handleSelectTutorial = (tutorial: Tutorial) => {
    setSelectedTutorial(tutorial);
    markAsWatched(tutorial.id);
    // Record view in database for analytics
    recordView(tutorial.id);
  };

  const handleNext = () => {
    if (!selectedTutorial || !tutorials) return;
    const currentIndex = tutorials.findIndex((t) => t.id === selectedTutorial.id);
    if (currentIndex < tutorials.length - 1) {
      handleSelectTutorial(tutorials[currentIndex + 1]);
    }
  };

  const handlePrevious = () => {
    if (!selectedTutorial || !tutorials) return;
    const currentIndex = tutorials.findIndex((t) => t.id === selectedTutorial.id);
    if (currentIndex > 0) {
      handleSelectTutorial(tutorials[currentIndex - 1]);
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        {[1, 2, 3].map((i) => (
          <div key={i} className="space-y-3">
            <Skeleton className="h-8 w-40" />
            <div className="grid grid-cols-2 gap-3">
              <Skeleton className="aspect-video rounded-lg" />
              <Skeleton className="aspect-video rounded-lg" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (categories.length === 0) {
    return (
      <div className="text-center py-12 text-muted-foreground">
        <Play className="h-12 w-12 mx-auto mb-4 opacity-30" />
        <p>Tutorial in arrivo!</p>
        <p className="text-sm mt-2">Saranno disponibili a breve.</p>
      </div>
    );
  }

  return (
    <>
      <div className="space-y-4">
        {categories.map((category, index) => {
          const categoryTutorials = tutorialsByCategory[category];
          const isOpen = openCategories.includes(category);
          const watchedCount = categoryTutorials.filter((t) =>
            watchedIds.includes(t.id)
          ).length;

          return (
            <motion.div
              key={category}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
            >
              <Collapsible open={isOpen} onOpenChange={() => toggleCategory(category)}>
                <CollapsibleTrigger className="flex items-center justify-between w-full p-4 bg-card rounded-xl hover:bg-card/80 transition-colors">
                  <div className="flex items-center gap-3">
                    {isOpen ? (
                      <ChevronDown className="h-5 w-5 text-primary" />
                    ) : (
                      <ChevronRight className="h-5 w-5 text-muted-foreground" />
                    )}
                    <span className="font-display text-foreground">{category}</span>
                  </div>
                  <span className="text-sm text-muted-foreground">
                    {watchedCount}/{categoryTutorials.length} visti
                  </span>
                </CollapsibleTrigger>
                <CollapsibleContent>
                  <div className="grid grid-cols-2 gap-3 p-4 pt-2">
                    {categoryTutorials.map((tutorial) => (
                      <TutorialCard
                        key={tutorial.id}
                        tutorial={tutorial}
                        onClick={() => handleSelectTutorial(tutorial)}
                        isWatched={watchedIds.includes(tutorial.id)}
                      />
                    ))}
                  </div>
                </CollapsibleContent>
              </Collapsible>
            </motion.div>
          );
        })}
      </div>

      {/* Tutorial Player Modal */}
      {selectedTutorial && tutorials && (
        <TutorialPlayer
          tutorial={selectedTutorial}
          onClose={() => setSelectedTutorial(null)}
          onNext={handleNext}
          onPrevious={handlePrevious}
          hasNext={
            tutorials.findIndex((t) => t.id === selectedTutorial.id) <
            tutorials.length - 1
          }
          hasPrevious={
            tutorials.findIndex((t) => t.id === selectedTutorial.id) > 0
          }
        />
      )}
    </>
  );
};

export default TutorialList;
