import { Play, Clock, Check } from "lucide-react";
import { motion } from "framer-motion";
import type { Tutorial } from "@/hooks/useTutorials";
import { cn } from "@/lib/utils";

interface TutorialCardProps {
  tutorial: Tutorial;
  onClick: () => void;
  isWatched?: boolean;
}

const TutorialCard = ({ tutorial, onClick, isWatched }: TutorialCardProps) => {
  return (
    <motion.div
      whileTap={{ scale: 0.97 }}
      onClick={onClick}
      className={cn(
        "cursor-pointer p-3 rounded-xl border transition-all",
        "bg-card hover:bg-accent/50 hover:border-primary/30",
        isWatched && "border-success/30 bg-success/5"
      )}
    >
      <div className="flex items-start gap-2">
        {/* Play icon */}
        <div className={cn(
          "p-1.5 rounded-lg shrink-0 mt-0.5",
          isWatched ? "bg-success/20" : "bg-primary/10"
        )}>
          {isWatched ? (
            <Check className="h-3.5 w-3.5 text-success" />
          ) : (
            <Play className="h-3.5 w-3.5 text-primary" />
          )}
        </div>
        
        {/* Content */}
        <div className="flex-1 min-w-0">
          <h4 className="font-medium text-foreground text-xs leading-tight line-clamp-2">
            {tutorial.title}
          </h4>
          
          {/* Duration */}
          {tutorial.duration && (
            <div className="flex items-center gap-1 mt-1.5 text-xs text-muted-foreground">
              <Clock className="h-3 w-3" />
              <span>{tutorial.duration}</span>
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
};

export default TutorialCard;
