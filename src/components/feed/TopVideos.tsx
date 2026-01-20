import { motion } from "framer-motion";
import { Trophy, Medal, Award } from "lucide-react";
import { useTopReels } from "@/hooks/useVideos";
import { Link } from "react-router-dom";

const TopVideos = () => {
  const { reels, isLoading } = useTopReels(3);

  if (isLoading) {
    return (
      <div className="space-y-3">
        {[...Array(3)].map((_, i) => (
          <div key={i} className="h-16 bg-muted rounded-lg animate-pulse" />
        ))}
      </div>
    );
  }

  if (reels.length === 0) {
    return null;
  }

  const rankIcons = [
    <Trophy className="w-5 h-5 text-yellow-500" />,
    <Medal className="w-5 h-5 text-gray-400" />,
    <Award className="w-5 h-5 text-amber-600" />,
  ];

  return (
    <div className="bg-card rounded-xl p-4 border">
      <h3 className="font-bold text-foreground mb-4 flex items-center gap-2">
        🏆 Classifica Video
      </h3>
      <div className="space-y-3">
        {reels.map((video, index) => (
          <motion.div
            key={video.id}
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: index * 0.1 }}
          >
            <Link
              to={`/feed?video=${video.id}`}
              className="flex items-center gap-3 p-2 rounded-lg hover:bg-muted transition-colors"
            >
              <div className="flex-shrink-0 w-8 h-8 flex items-center justify-center">
                {rankIcons[index]}
              </div>
              <div className="w-12 h-16 rounded-lg overflow-hidden bg-muted flex-shrink-0">
                {video.thumbnail_url ? (
                  <img
                    src={video.thumbnail_url}
                    alt={video.title}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full bg-primary/20 flex items-center justify-center">
                    <span className="text-primary text-lg">🎬</span>
                  </div>
                )}
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-medium text-foreground text-sm line-clamp-1">
                  {video.title}
                </p>
                <p className="text-xs text-muted-foreground">
                  {video.author || "PrimoUp Team"}
                </p>
              </div>
              <div className="flex items-center gap-1 text-destructive">
                <span className="text-lg">❤️</span>
                <span className="font-bold">{video.likes_count}</span>
              </div>
            </Link>
          </motion.div>
        ))}
      </div>
    </div>
  );
};

export default TopVideos;
