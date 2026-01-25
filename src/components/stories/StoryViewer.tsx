import { useState, useEffect, useCallback, useRef } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "framer-motion";
import { X, ChevronLeft, ChevronRight, Volume2, VolumeX, Eye, Heart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useViews, formatViewCount } from "@/hooks/useViews";
import { useLikes } from "@/hooks/useLikes";
import type { Database } from "@/integrations/supabase/types";
import { detectVideoSource, getEmbedUrl, isDirectVideo, isImageUrl } from "@/lib/videoUtils";

type Video = Database["public"]["Tables"]["videos"]["Row"];

interface StoryViewerProps {
  stories: Video[];
  initialIndex: number;
  isOpen: boolean;
  onClose: () => void;
}

const StoryViewer = ({ stories, initialIndex, isOpen, onClose }: StoryViewerProps) => {
  const [currentIndex, setCurrentIndex] = useState(initialIndex);
  const [progress, setProgress] = useState(0);
  const [isMuted, setIsMuted] = useState(true);
  const [isPaused, setIsPaused] = useState(false);
  const { recordView } = useViews();
  const { likedVideoIds, toggleLike } = useLikes();
  const viewRecordedRef = useRef<Set<string>>(new Set());

  const currentStory = stories[currentIndex];
  const isCurrentLiked = currentStory ? likedVideoIds.includes(currentStory.id) : false;

  // Record view when story changes
  useEffect(() => {
    if (isOpen && currentStory && !viewRecordedRef.current.has(currentStory.id)) {
      recordView(currentStory.id);
      viewRecordedRef.current.add(currentStory.id);
    }
  }, [isOpen, currentStory, recordView]);

  const goToNext = useCallback(() => {
    if (currentIndex < stories.length - 1) {
      setCurrentIndex(currentIndex + 1);
      setProgress(0);
    } else {
      onClose();
    }
  }, [currentIndex, stories.length, onClose]);

  const goToPrevious = useCallback(() => {
    if (currentIndex > 0) {
      setCurrentIndex(currentIndex - 1);
      setProgress(0);
    }
  }, [currentIndex]);

  // Reset index when opening
  useEffect(() => {
    if (isOpen) {
      setCurrentIndex(initialIndex);
      setProgress(0);
      viewRecordedRef.current.clear();
    }
  }, [isOpen, initialIndex]);

  // Progress bar timer (for non-video stories or as fallback)
  useEffect(() => {
    if (!isOpen || isPaused) return;

    const interval = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 100) {
          goToNext();
          return 0;
        }
        return prev + 0.5; // ~20 seconds per story
      });
    }, 100);

    return () => clearInterval(interval);
  }, [isOpen, isPaused, goToNext]);

  // Keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!isOpen) return;
      if (e.key === "ArrowRight") goToNext();
      if (e.key === "ArrowLeft") goToPrevious();
      if (e.key === "Escape") onClose();
      if (e.key === " ") {
        e.preventDefault();
        setIsPaused(!isPaused);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, goToNext, goToPrevious, onClose, isPaused]);

  const isImage = currentStory?.video_url && isImageUrl(currentStory.video_url);
  const requiresEmbed = currentStory?.video_url && !isDirectVideo(currentStory.video_url) && !isImage;

  if (typeof document === "undefined") return null;

  return createPortal(
    <AnimatePresence>
      {isOpen && currentStory && (
        <motion.div
          key="story-viewer"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[1000] bg-black"
          onClick={(e) => {
            // Tap left = prev, tap right = next
            const rect = e.currentTarget.getBoundingClientRect();
            const x = e.clientX - rect.left;
            if (x < rect.width / 3) {
              goToPrevious();
            } else if (x > (rect.width * 2) / 3) {
              goToNext();
            }
          }}
        >
          {/* Progress bars - con safe area per status bar */}
          <div className="absolute top-0 left-0 right-0 pt-[env(safe-area-inset-top,44px)] px-4 pb-2 bg-gradient-to-b from-black/60 to-transparent z-10">
            <div className="flex gap-1 mt-2">
              {stories.map((_, index) => (
                <div
                  key={index}
                  className="flex-1 h-1 bg-white/30 rounded-full overflow-hidden"
                >
                  <div
                    className="h-full bg-white transition-all duration-100"
                    style={{
                      width:
                        index < currentIndex
                          ? "100%"
                          : index === currentIndex
                          ? `${progress}%`
                          : "0%",
                    }}
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Header - posizionato sotto la safe area */}
          <div className="absolute left-4 right-4 flex items-center justify-between z-10" style={{ top: 'calc(env(safe-area-inset-top, 44px) + 24px)' }}>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-primary flex items-center justify-center">
                <span className="text-primary-foreground font-bold text-sm">
                  {currentStory.author?.[0] || "P"}
                </span>
              </div>
              <div>
                <p className="text-white font-medium text-sm">{currentStory.author || "Egoless"}</p>
                <div className="flex items-center gap-2 text-white/70 text-xs">
                  {currentStory.clinic && <span>{currentStory.clinic}</span>}
                  <span className="flex items-center gap-1">
                    <Eye className="w-3 h-3" />
                    {formatViewCount((currentStory as any).views_count || 0)}
                  </span>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="ghost"
                size="icon"
                className="text-white hover:bg-white/20"
                onClick={(e) => {
                  e.stopPropagation();
                  setIsMuted(!isMuted);
                }}
              >
                {isMuted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="text-white hover:bg-white/20"
                onClick={(e) => {
                  e.stopPropagation();
                  onClose();
                }}
              >
                <X className="w-5 h-5" />
              </Button>
            </div>
          </div>

          {/* Content */}
          <div className="absolute inset-0 flex items-center justify-center">
            {isImage ? (
              <img
                src={currentStory.video_url}
                alt={currentStory.title}
                className="w-full h-full max-w-[400px] max-h-[90vh] object-contain"
              />
            ) : requiresEmbed ? (
              <iframe
                src={getEmbedUrl(currentStory.video_url, { autoplay: true, muted: isMuted })}
                className="w-full h-full max-w-[400px] max-h-[90vh] aspect-[9/16]"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
                allowFullScreen
              />
            ) : (
              <video
                key={currentStory.id}
                src={currentStory.video_url}
                autoPlay
                loop
                muted={isMuted}
                playsInline
                className="w-full h-full max-w-[400px] max-h-[90vh] object-contain"
                onEnded={goToNext}
              />
            )}
          </div>

          {/* Navigation buttons (desktop) */}
          <Button
            variant="ghost"
            size="icon"
            className="absolute left-4 top-1/2 -translate-y-1/2 text-white hover:bg-white/20 hidden md:flex"
            onClick={(e) => {
              e.stopPropagation();
              goToPrevious();
            }}
            disabled={currentIndex === 0}
          >
            <ChevronLeft className="w-8 h-8" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="absolute right-4 top-1/2 -translate-y-1/2 text-white hover:bg-white/20 hidden md:flex"
            onClick={(e) => {
              e.stopPropagation();
              goToNext();
            }}
          >
            <ChevronRight className="w-8 h-8" />
          </Button>

          {/* Story title and like button */}
          <div className="absolute bottom-8 left-4 right-4 z-10">
            <p className="text-white text-center font-medium mb-4">
              {currentStory.title}
            </p>
            <div className="flex items-center justify-center gap-4">
              <Button
                variant="ghost"
                size="sm"
                className="text-white hover:bg-white/20 gap-2"
                onClick={(e) => {
                  e.stopPropagation();
                  if (currentStory) {
                    toggleLike.mutate(currentStory.id);
                  }
                }}
              >
                <Heart 
                  className={`w-6 h-6 transition-all ${
                    isCurrentLiked 
                      ? 'fill-red-500 text-red-500 scale-110' 
                      : 'text-white'
                  }`} 
                />
                <span className="text-sm">
                  {currentStory.likes_count || 0}
                </span>
              </Button>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
};

export default StoryViewer;
