import { Link } from "react-router-dom";
import { Play, Heart } from "lucide-react";
import { useVideos } from "@/hooks/useVideos";
import { useRealtimeLikes } from "@/hooks/useLikes";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";

const HomeVideoPreview = () => {
  const { videos: reels, isLoading } = useVideos("reel");

  // Enable realtime likes updates
  useRealtimeLikes();

  if (isLoading) {
    return (
      <div className="px-4 flex gap-3">
        {[1, 2, 3].map((i) => (
          <div 
            key={i} 
            className="w-28 h-44 flex-shrink-0 bg-muted rounded-xl animate-pulse"
          />
        ))}
      </div>
    );
  }

  if (reels.length === 0) {
    return null;
  }

  return (
    <ScrollArea className="w-full">
      <div className="flex gap-3 px-4 pb-2">
        {reels.slice(0, 8).map((video) => (
          <Link
            key={video.id}
            to={`/feed?video=${video.id}`}
            className="group relative w-28 h-44 flex-shrink-0 rounded-xl overflow-hidden border border-border/50 shadow-md bg-black"
          >
            {/* Thumbnail */}
            {video.thumbnail_url ? (
              <img
                src={video.thumbnail_url}
                alt={video.title}
                className="absolute inset-0 w-full h-full object-cover"
              />
            ) : (
              <video
                src={video.video_url}
                className="absolute inset-0 w-full h-full object-cover"
                muted
                playsInline
                preload="metadata"
              />
            )}

            {/* Gradient overlay */}
            <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />

            {/* Play button */}
            <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
              <div className="w-10 h-10 rounded-full bg-white/30 backdrop-blur-sm flex items-center justify-center">
                <Play className="w-5 h-5 text-white fill-white" />
              </div>
            </div>

            {/* Video info */}
            <div className="absolute bottom-0 left-0 right-0 p-2">
              <p className="text-white text-xs font-medium line-clamp-2 leading-tight">
                {video.title}
              </p>
              {video.likes_count > 0 && (
                <div className="flex items-center gap-1 mt-1">
                  <Heart className="w-3 h-3 text-white/80 fill-white/80" />
                  <span className="text-white/80 text-[10px]">{video.likes_count}</span>
                </div>
              )}
            </div>
          </Link>
        ))}
      </div>
      <ScrollBar orientation="horizontal" className="invisible" />
    </ScrollArea>
  );
};

export default HomeVideoPreview;
