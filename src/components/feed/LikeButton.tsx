import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Heart } from "lucide-react";
import { useLikes } from "@/hooks/useLikes";

interface LikeButtonProps {
  videoId: string;
  likesCount: number;
  size?: "sm" | "md" | "lg";
}

const LikeButton = ({ videoId, likesCount, size = "md" }: LikeButtonProps) => {
  const { hasLiked, toggleLike } = useLikes(videoId);
  const [isAnimating, setIsAnimating] = useState(false);

  const handleClick = async (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsAnimating(true);
    
    try {
      await toggleLike.mutateAsync(videoId);
    } catch (error) {
      console.error("Error toggling like:", error);
    }

    setTimeout(() => setIsAnimating(false), 300);
  };

  const sizes = {
    sm: { button: "w-10 h-10", icon: "w-5 h-5", text: "text-xs" },
    md: { button: "w-12 h-12", icon: "w-6 h-6", text: "text-sm" },
    lg: { button: "w-14 h-14", icon: "w-8 h-8", text: "text-base" },
  };

  const { button, icon, text } = sizes[size];

  return (
    <div className="flex flex-col items-center gap-1">
      <motion.button
        whileTap={{ scale: 0.8 }}
        onClick={handleClick}
        disabled={toggleLike.isPending}
        className={`${button} rounded-full flex items-center justify-center transition-colors ${
          hasLiked
            ? "bg-destructive/20 text-destructive"
            : "bg-background/20 backdrop-blur-sm text-white hover:bg-background/30"
        }`}
      >
        <AnimatePresence mode="wait">
          {isAnimating && hasLiked && (
            <motion.div
              key="burst"
              initial={{ scale: 0 }}
              animate={{ scale: 2, opacity: 0 }}
              exit={{ opacity: 0 }}
              className="absolute"
            >
              <Heart className={`${icon} fill-destructive text-destructive`} />
            </motion.div>
          )}
        </AnimatePresence>
        <motion.div
          animate={isAnimating ? { scale: [1, 1.3, 1] } : {}}
          transition={{ duration: 0.3 }}
        >
          <Heart
            className={`${icon} ${hasLiked ? "fill-current" : ""}`}
          />
        </motion.div>
      </motion.button>
      <span className={`${text} font-semibold text-white drop-shadow-md`}>
        {likesCount}
      </span>
    </div>
  );
};

export default LikeButton;
