import { useState } from "react";
import { motion } from "framer-motion";
import { BadgeCheck, Pin, Heart, Sparkles, MessageCircle, Trash2 } from "lucide-react";
import { formatDistanceToNow, differenceInHours } from "date-fns";
import { it } from "date-fns/locale";
import logoPCA from "@/assets/logo-pca.png";
import type { Tables } from "@/integrations/supabase/types";
import { usePostLikes } from "@/hooks/usePostLikes";
import { useAuth } from "@/contexts/AuthContext";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import PostComments from "./PostComments";

interface PostAuthor {
  first_name: string | null;
  last_name: string | null;
}

interface DynamicPostProps {
  post: Tables<"posts"> & { 
    likes_count?: number;
    comments_count?: number;
    author?: PostAuthor | null;
    author_role?: string | null;
    author_clinic?: string | null;
  };
  onDelete?: (id: string) => void;
}

const DynamicPost = ({ post, onDelete }: DynamicPostProps) => {
  const { hasLiked, toggleLike, isLoading } = usePostLikes(post.id);
  const { user, isAdmin } = useAuth();
  const [showComments, setShowComments] = useState(false);
  
  const timestamp = post.created_at
    ? formatDistanceToNow(new Date(post.created_at), { addSuffix: true, locale: it })
    : "Recente";

  // Check if post is new (within last 48 hours)
  const isNew = post.created_at 
    ? differenceInHours(new Date(), new Date(post.created_at)) <= 48
    : false;

  const likesCount = (post as any).likes_count ?? 0;
  const commentsCount = (post as any).comments_count ?? 0;

  // Determine if post is from admin/tutor (show PCA branding) or from user
  const isOfficialPost = post.author_role === 'admin' || post.author_role === 'tutor' || !post.author_id;
  const authorName = post.author 
    ? `${post.author.first_name || ''} ${post.author.last_name || ''}`.trim() || 'Utente'
    : 'Primo Caredent Academy';
  const displayName = isOfficialPost ? 'Primo Caredent Academy' : authorName;
  
  // Check if current user can delete this post
  const canDelete = user?.id === post.author_id || isAdmin;

  return (
    <motion.article
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-50px" }}
      transition={{ duration: 0.4 }}
      className="bg-card rounded-xl border border-border shadow-md mx-2 md:mx-0 mb-3 overflow-hidden"
    >
      {/* Post Header */}
      <div className="flex items-center gap-2 px-3 py-2">
        <div className="w-8 h-8 rounded-full bg-white p-0.5 flex-shrink-0 shadow-sm border border-border/30">
          <div className="w-full h-full rounded-full bg-white flex items-center justify-center overflow-hidden">
            {isOfficialPost ? (
              <img
                src={logoPCA}
                alt="Primo Caredent Academy"
                className="w-6 h-6 object-contain"
              />
            ) : (
              <div className="w-full h-full bg-primary/10 flex items-center justify-center text-primary font-semibold text-xs">
                {(post.author?.first_name?.[0] || 'U').toUpperCase()}
              </div>
            )}
          </div>
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1">
            <span className="font-semibold text-xs text-foreground truncate">
              {displayName}
            </span>
            {isOfficialPost && (
              <BadgeCheck className="h-3.5 w-3.5 text-primary flex-shrink-0" />
            )}
            {post.is_pinned && (
              <Pin className="h-3 w-3 text-amber-500 flex-shrink-0" />
            )}
            {isNew && (
              <Badge 
                variant="secondary" 
                className="text-[9px] px-1.5 py-0 h-4 bg-accent text-accent-foreground ml-1"
              >
                <Sparkles className="h-2.5 w-2.5 mr-0.5" />
                Nuovo
              </Badge>
            )}
          </div>
          <div className="flex items-center gap-1.5">
            <span className="text-[10px] text-muted-foreground">{timestamp}</span>
            {!isOfficialPost && (post as any).author_clinic && (
              <Badge variant="outline" className="text-[9px] px-1 py-0 h-3.5">
                {(post as any).author_clinic}
              </Badge>
            )}
          </div>
        </div>
        {canDelete && onDelete && (
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7 text-muted-foreground hover:text-destructive"
            onClick={() => onDelete(post.id)}
          >
            <Trash2 className="h-3.5 w-3.5" />
          </Button>
        )}
      </div>

      {/* Media Content */}
      {post.image_url && (
        <div className="w-full bg-muted">
          <img
            src={post.image_url}
            alt={post.title}
            className="w-full h-auto max-h-[500px] object-contain"
          />
        </div>
      )}

      {post.video_url && (
        <div className="w-full aspect-video bg-black">
          {post.video_url.includes("youtube") || post.video_url.includes("youtu.be") ? (
            <iframe
              src={post.video_url.replace("watch?v=", "embed/").replace("youtu.be/", "youtube.com/embed/")}
              className="w-full h-full"
              allowFullScreen
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            />
          ) : (
            <video
              src={post.video_url}
              className="w-full h-full object-contain"
              controls
              playsInline
            />
          )}
        </div>
      )}

      {/* Like & Comment Actions */}
      <div className="flex items-center gap-4 px-3 py-2 border-b border-border/50">
        <button
          onClick={toggleLike}
          disabled={isLoading}
          className={cn(
            "flex items-center gap-1.5 transition-all active:scale-90",
            hasLiked ? "text-destructive" : "text-muted-foreground hover:text-foreground"
          )}
        >
          <Heart 
            className={cn(
              "h-5 w-5 transition-all",
              hasLiked && "fill-current animate-pulse"
            )} 
          />
          {likesCount > 0 && (
            <span className="text-xs font-medium">{likesCount}</span>
          )}
        </button>
        
        <button
          onClick={() => setShowComments(true)}
          className="flex items-center gap-1.5 text-muted-foreground hover:text-foreground transition-all active:scale-90"
        >
          <MessageCircle className="h-5 w-5" />
          {commentsCount > 0 && (
            <span className="text-xs font-medium">{commentsCount}</span>
          )}
        </button>
      </div>

      {/* Comments Sheet */}
      <PostComments 
        postId={post.id} 
        isOpen={showComments} 
        onClose={() => setShowComments(false)}
        postTitle={post.title}
      />

      {/* Text Content */}
      <div className="px-3 py-2 space-y-1">
        <h3 className="font-semibold text-sm text-foreground">{post.title}</h3>
        {post.content && (
          <p className="text-xs text-muted-foreground whitespace-pre-wrap line-clamp-3">
            {post.content}
          </p>
        )}
      </div>
    </motion.article>
  );
};

export default DynamicPost;
