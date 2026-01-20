import { motion } from "framer-motion";
import { Play } from "lucide-react";

interface StoryCircleProps {
  thumbnailUrl?: string | null;
  title: string;
  isViewed?: boolean;
  isVideo?: boolean;
  onClick: () => void;
}

const StoryCircle = ({ thumbnailUrl, title, isViewed = false, isVideo = false, onClick }: StoryCircleProps) => {
  return (
    <motion.button
      whileHover={{ scale: 1.05 }}
      whileTap={{ scale: 0.95 }}
      onClick={onClick}
      className="flex flex-col items-center gap-2 min-w-[80px]"
    >
      <div
        className={`relative w-[72px] h-[72px] rounded-full p-[3px] ${
          isViewed
            ? "bg-muted"
            : "bg-gradient-to-tr from-accent via-primary to-secondary"
        }`}
      >
        <div className="w-full h-full rounded-full bg-background p-[2px]">
          <div className="w-full h-full rounded-full overflow-hidden bg-muted flex items-center justify-center">
            {thumbnailUrl ? (
              <img
                src={thumbnailUrl}
                alt={title}
                className="w-full h-full object-cover"
              />
            ) : (
              <Play className="w-6 h-6 text-muted-foreground" />
            )}
          </div>
        </div>
        {/* Play overlay - solo per video */}
        {isVideo && (
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="w-6 h-6 rounded-full bg-background/80 flex items-center justify-center">
              <Play className="w-3 h-3 text-foreground fill-current" />
            </div>
          </div>
        )}
      </div>
      <span className="text-xs text-foreground font-medium line-clamp-1 max-w-[72px] text-center">
        {title}
      </span>
    </motion.button>
  );
};

export default StoryCircle;
