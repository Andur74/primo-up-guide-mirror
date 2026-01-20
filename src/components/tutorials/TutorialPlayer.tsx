import { X, ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { motion, AnimatePresence } from "framer-motion";
import type { Tutorial } from "@/hooks/useTutorials";
import { detectVideoSource, getEmbedUrl, isDirectVideo } from "@/lib/videoUtils";

interface TutorialPlayerProps {
  tutorial: Tutorial;
  onClose: () => void;
  onNext?: () => void;
  onPrevious?: () => void;
  hasNext?: boolean;
  hasPrevious?: boolean;
}

const TutorialPlayer = ({
  tutorial,
  onClose,
  onNext,
  onPrevious,
  hasNext,
  hasPrevious,
}: TutorialPlayerProps) => {
  const videoSource = detectVideoSource(tutorial.video_url);
  const embedUrl = getEmbedUrl(tutorial.video_url, { autoplay: true, muted: false });

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 bg-black flex flex-col"
      >
        {/* Header */}
        <div className="flex items-center justify-between pt-12 pb-4 px-4 bg-black/80">
          <div className="flex-1 min-w-0">
            <h3 className="text-white font-medium truncate">{tutorial.title}</h3>
            {tutorial.category && (
              <p className="text-white/60 text-sm">{tutorial.category}</p>
            )}
          </div>
          <Button
            variant="ghost"
            size="icon"
            onClick={onClose}
            className="text-white hover:bg-white/20"
          >
            <X className="h-6 w-6" />
          </Button>
        </div>

        {/* Video */}
        <div className="flex-1 relative">
          {isDirectVideo(tutorial.video_url) ? (
            <video
              src={tutorial.video_url}
              className="absolute inset-0 w-full h-full object-contain"
              controls
              autoPlay
              playsInline
            />
          ) : (
            <iframe
              src={embedUrl}
              className="absolute inset-0 w-full h-full"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
              allowFullScreen
            />
          )}
        </div>

        {/* Navigation */}
        <div className="flex items-center justify-between p-4 bg-black/80">
          <Button
            variant="ghost"
            onClick={onPrevious}
            disabled={!hasPrevious}
            className="text-white hover:bg-white/20 disabled:opacity-30"
          >
            <ChevronLeft className="h-5 w-5 mr-2" />
            Precedente
          </Button>
          <Button
            variant="ghost"
            onClick={onNext}
            disabled={!hasNext}
            className="text-white hover:bg-white/20 disabled:opacity-30"
          >
            Successivo
            <ChevronRight className="h-5 w-5 ml-2" />
          </Button>
        </div>
      </motion.div>
    </AnimatePresence>
  );
};

export default TutorialPlayer;
