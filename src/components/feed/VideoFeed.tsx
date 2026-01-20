import { useRef, useState, useEffect, useCallback } from "react";
import { motion } from "framer-motion";
import { ChevronUp, ChevronDown } from "lucide-react";
import VideoCard from "./VideoCard";
import { useVideos } from "@/hooks/useVideos";
import { useRealtimeLikes } from "@/hooks/useLikes";
import type { Database } from "@/integrations/supabase/types";

type Video = Database["public"]["Tables"]["videos"]["Row"];

interface VideoFeedProps {
  initialVideoId?: string;
}

const VideoFeed = ({ initialVideoId }: VideoFeedProps) => {
  const { videos: reels, isLoading } = useVideos("reel");
  const containerRef = useRef<HTMLDivElement>(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const isScrolling = useRef(false);
  const lastScrollTime = useRef(0);

  // Enable realtime likes updates
  useRealtimeLikes();

  // Find initial video index and scroll to it
  useEffect(() => {
    if (initialVideoId && reels.length > 0) {
      const index = reels.findIndex((v) => v.id === initialVideoId);
      if (index !== -1) {
        setCurrentIndex(index);
        // Scroll to the video after a small delay
        setTimeout(() => {
          const container = containerRef.current;
          if (container) {
            container.scrollTo({
              top: index * window.innerHeight,
              behavior: "auto"
            });
          }
        }, 100);
      }
    }
  }, [initialVideoId, reels]);

  const scrollToIndex = useCallback((index: number) => {
    if (index < 0 || index >= reels.length) return;
    const container = containerRef.current;
    if (container) {
      container.scrollTo({
        top: index * window.innerHeight,
        behavior: "smooth"
      });
    }
  }, [reels.length]);

  // Handle scroll to detect current video
  const handleScroll = useCallback(() => {
    const container = containerRef.current;
    if (!container) return;
    
    const scrollTop = container.scrollTop;
    const viewportHeight = window.innerHeight;
    const newIndex = Math.round(scrollTop / viewportHeight);
    
    if (newIndex !== currentIndex && newIndex >= 0 && newIndex < reels.length) {
      setCurrentIndex(newIndex);
    }
  }, [currentIndex, reels.length]);

  // Scroll snap after scroll ends
  const handleScrollEnd = useCallback(() => {
    const container = containerRef.current;
    if (!container) return;
    
    const scrollTop = container.scrollTop;
    const viewportHeight = window.innerHeight;
    const targetIndex = Math.round(scrollTop / viewportHeight);
    
    // Snap to nearest video
    container.scrollTo({
      top: targetIndex * viewportHeight,
      behavior: "smooth"
    });
  }, []);

  // Debounced scroll end detection
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let scrollTimeout: ReturnType<typeof setTimeout>;

    const onScroll = () => {
      handleScroll();
      clearTimeout(scrollTimeout);
      scrollTimeout = setTimeout(handleScrollEnd, 150);
    };

    container.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      container.removeEventListener("scroll", onScroll);
      clearTimeout(scrollTimeout);
    };
  }, [handleScroll, handleScrollEnd]);

  // Keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "ArrowDown") {
        e.preventDefault();
        scrollToIndex(currentIndex + 1);
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        scrollToIndex(currentIndex - 1);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [currentIndex, scrollToIndex]);

  if (isLoading) {
    return (
      <div className="h-screen bg-black flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-white"></div>
      </div>
    );
  }

  if (reels.length === 0) {
    return (
      <div className="h-screen bg-background flex flex-col items-center justify-center p-8 text-center">
        <span className="text-6xl mb-4">🎬</span>
        <h2 className="text-xl font-bold text-foreground mb-2">
          Video in arrivo!
        </h2>
        <p className="text-muted-foreground">
          Saranno disponibili a breve.
        </p>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className="h-screen bg-black overflow-y-scroll overflow-x-hidden relative scroll-smooth snap-y snap-mandatory"
      style={{ scrollSnapType: "y mandatory" }}
    >
      {/* Videos stack */}
      {reels.map((video, index) => (
        <div 
          key={video.id} 
          className="h-screen w-full snap-start snap-always"
          style={{ scrollSnapAlign: "start" }}
        >
          <VideoCard
            video={video}
            isActive={index === currentIndex}
          />
        </div>
      ))}

      {/* Navigation buttons - centered vertically */}
      <div className="fixed left-4 top-1/2 -translate-y-1/2 flex flex-col gap-3 z-20">
        {currentIndex > 0 && (
          <motion.button
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            whileTap={{ scale: 0.9 }}
            onClick={() => scrollToIndex(currentIndex - 1)}
            className="w-12 h-12 rounded-full bg-white/30 backdrop-blur-md flex items-center justify-center shadow-lg border border-white/20"
          >
            <ChevronUp className="w-7 h-7 text-white" />
          </motion.button>
        )}
        {currentIndex < reels.length - 1 && (
          <motion.button
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            whileTap={{ scale: 0.9 }}
            onClick={() => scrollToIndex(currentIndex + 1)}
            className="w-12 h-12 rounded-full bg-white/30 backdrop-blur-md flex items-center justify-center shadow-lg border border-white/20"
          >
            <ChevronDown className="w-7 h-7 text-white" />
          </motion.button>
        )}
      </div>

      {/* Video counter */}
      <div className="fixed top-16 right-4 z-20">
        <span className="text-white/70 text-sm font-medium bg-black/30 px-3 py-1 rounded-full backdrop-blur-sm">
          {currentIndex + 1} / {reels.length}
        </span>
      </div>
    </div>
  );
};

export default VideoFeed;
