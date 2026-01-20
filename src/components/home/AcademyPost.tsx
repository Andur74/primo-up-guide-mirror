import { ReactNode, useState } from "react";
import { motion } from "framer-motion";
import { Heart, BadgeCheck } from "lucide-react";
import logoPCA from "@/assets/logo-pca.png";

interface AcademyPostProps {
  children: ReactNode;
  timestamp?: string;
  showActions?: boolean;
  className?: string;
}

const PostLikeButton = () => {
  const [liked, setLiked] = useState(false);
  const [likeCount, setLikeCount] = useState(0);

  const handleLike = () => {
    if (liked) {
      setLiked(false);
      setLikeCount(prev => Math.max(0, prev - 1));
    } else {
      setLiked(true);
      setLikeCount(prev => prev + 1);
    }
  };

  return (
    <div className="px-3 py-2">
      <button 
        onClick={handleLike}
        className="flex items-center gap-2 transition-colors"
      >
        <Heart 
          className={`h-5 w-5 transition-all ${liked ? 'fill-red-500 text-red-500 scale-110' : 'text-foreground hover:text-muted-foreground'}`} 
        />
        {likeCount > 0 && (
          <span className="text-xs text-muted-foreground">{likeCount}</span>
        )}
      </button>
    </div>
  );
};

const AcademyPost = ({ 
  children, 
  timestamp = "2 giorni fa", 
  showActions = true,
  className = "" 
}: AcademyPostProps) => {
  return (
    <motion.article
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-50px" }}
      transition={{ duration: 0.4 }}
      className={`bg-card rounded-xl border border-border shadow-md mx-2 md:mx-0 mb-3 overflow-hidden ${className}`}
    >
      {/* Post Header */}
      <div className="flex items-center gap-2 px-3 py-2">
        <div className="w-8 h-8 rounded-full bg-white p-0.5 flex-shrink-0 shadow-sm border border-border/30">
          <div className="w-full h-full rounded-full bg-white flex items-center justify-center overflow-hidden">
            <img 
              src={logoPCA} 
              alt="Primo Caredent Academy" 
              className="w-6 h-6 object-contain"
            />
          </div>
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1">
            <span className="font-semibold text-xs text-foreground truncate">
              Primo Caredent Academy
            </span>
            <BadgeCheck className="h-3.5 w-3.5 text-primary flex-shrink-0" />
          </div>
          <span className="text-[10px] text-muted-foreground">{timestamp}</span>
        </div>
      </div>

      {/* Post Content */}
      <div className="w-full">
        {children}
      </div>

      {/* Post Actions - Solo Like */}
      {showActions && (
        <PostLikeButton />
      )}
    </motion.article>
  );
};

export default AcademyPost;
