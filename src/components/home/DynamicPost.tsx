import { motion } from "framer-motion";
import { BadgeCheck, Pin } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { it } from "date-fns/locale";
import logoPCA from "@/assets/logo-pca.png";
import type { Tables } from "@/integrations/supabase/types";

interface DynamicPostProps {
  post: Tables<"posts">;
}

const DynamicPost = ({ post }: DynamicPostProps) => {
  const timestamp = post.created_at
    ? formatDistanceToNow(new Date(post.created_at), { addSuffix: true, locale: it })
    : "Recente";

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
            {post.is_pinned && (
              <Pin className="h-3 w-3 text-amber-500 flex-shrink-0" />
            )}
          </div>
          <span className="text-[10px] text-muted-foreground">{timestamp}</span>
        </div>
      </div>

      {/* Media Content */}
      {post.image_url && (
        <div className="w-full aspect-[16/9] bg-muted">
          <img
            src={post.image_url}
            alt={post.title}
            className="w-full h-full object-cover"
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
