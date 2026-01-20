import { useState } from "react";
import { motion } from "framer-motion";
import { ChevronRight } from "lucide-react";
import { Link } from "react-router-dom";
import StoryCircle from "./StoryCircle";
import StoryViewer from "./StoryViewer";
import AddStoryButton from "./AddStoryButton";
import { useActiveStories } from "@/hooks/useVideos";

const StoriesPreview = () => {
  const { stories, isLoading } = useActiveStories();
  const [viewerOpen, setViewerOpen] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(0);

  const handleStoryClick = (index: number) => {
    setSelectedIndex(index);
    setViewerOpen(true);
  };

  if (isLoading) {
    return (
      <div className="py-4">
        <div className="container mx-auto px-4">
          <div className="flex gap-4 overflow-x-auto pb-2">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="flex flex-col items-center gap-2 min-w-[80px]">
                <div className="w-[72px] h-[72px] rounded-full bg-muted animate-pulse" />
                <div className="w-12 h-3 rounded bg-muted animate-pulse" />
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // Mostra sempre la sezione, anche senza stories, per permettere l'upload

  return (
    <>
      <motion.section
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="py-4 border-b bg-card"
      >
        <div className="container mx-auto px-4">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <span className="text-lg">🎬</span>
              <h3 className="font-semibold text-foreground">Live dalla Migrazione</h3>
            </div>
            <Link
              to="/feed"
              className="text-sm text-primary hover:text-primary/80 flex items-center gap-1"
            >
              Tutti i video
              <ChevronRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="flex gap-4 overflow-x-auto pb-2 scrollbar-hide">
            {/* Pulsante aggiungi storia sempre visibile */}
            <AddStoryButton />
            
            {stories.map((story, index) => {
              const isVideo = !(/\.(jpg|jpeg|png|gif|webp|svg)$/i.test(story.video_url) || 
                              story.video_url.includes("unsplash.com") ||
                              story.video_url.includes("images."));
              return (
                <StoryCircle
                  key={story.id}
                  thumbnailUrl={story.thumbnail_url}
                  title={story.title}
                  isVideo={isVideo}
                  onClick={() => handleStoryClick(index)}
                />
              );
            })}
          </div>
        </div>
      </motion.section>

      <StoryViewer
        stories={stories}
        initialIndex={selectedIndex}
        isOpen={viewerOpen}
        onClose={() => setViewerOpen(false)}
      />
    </>
  );
};

export default StoriesPreview;
