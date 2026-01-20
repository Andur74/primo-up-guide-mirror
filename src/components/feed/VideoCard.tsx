import { useState, useRef, useEffect } from "react";
import { motion } from "framer-motion";
import { Play, Pause, Volume2, VolumeX, Eye } from "lucide-react";
import LikeButton from "./LikeButton";
import { useViews, formatViewCount } from "@/hooks/useViews";
import type { Database } from "@/integrations/supabase/types";
import { detectVideoSource, getEmbedUrl, isDirectVideo, extractYouTubeId } from "@/lib/videoUtils";

type Video = Database["public"]["Tables"]["videos"]["Row"];

interface VideoCardProps {
  video: Video;
  isActive: boolean;
  onVideoEnd?: () => void;
  isPreview?: boolean;
}

const VideoCard = ({ video, isActive, onVideoEnd, isPreview = false }: VideoCardProps) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(true);
  const [showControls, setShowControls] = useState(true);
  const [viewRecorded, setViewRecorded] = useState(false);
  const { recordView } = useViews();

  const videoSource = detectVideoSource(video.video_url);
  const requiresEmbed = !isDirectVideo(video.video_url);

  // Record view when video becomes active (not in preview mode)
  useEffect(() => {
    if (isActive && !viewRecorded && !isPreview) {
      recordView(video.id);
      setViewRecorded(true);
    }
  }, [isActive, video.id, viewRecorded, recordView, isPreview]);

  useEffect(() => {
    if (videoRef.current) {
      if (isActive) {
        videoRef.current.play().catch(console.error);
        setIsPlaying(true);
      } else {
        videoRef.current.pause();
        videoRef.current.currentTime = 0;
        setIsPlaying(false);
      }
    }
  }, [isActive]);

  const togglePlay = () => {
    if (videoRef.current) {
      if (isPlaying) {
        videoRef.current.pause();
      } else {
        videoRef.current.play();
      }
      setIsPlaying(!isPlaying);
    }
  };

  const toggleMute = (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsMuted(!isMuted);
  };

  // Hide controls after 3 seconds
  useEffect(() => {
    if (showControls) {
      const timer = setTimeout(() => setShowControls(false), 3000);
      return () => clearTimeout(timer);
    }
  }, [showControls]);

  return (
    <motion.div
      className="relative w-full h-full bg-black flex items-center justify-center"
      onClick={() => setShowControls(true)}
      onDoubleClick={togglePlay}
    >
      {/* Video or Thumbnail */}
      {isPreview ? (
        // Show thumbnail in preview mode
        <div className="w-full h-full relative">
          {video.thumbnail_url ? (
            <img 
              src={video.thumbnail_url} 
              alt={video.title}
              className="w-full h-full object-cover"
            />
          ) : (
            <video
              src={video.video_url}
              className="w-full h-full object-cover"
              muted
              playsInline
            />
          )}
        </div>
      ) : requiresEmbed ? (
        <iframe
          src={getEmbedUrl(video.video_url, { autoplay: isActive, muted: isMuted })}
          className="w-full h-full max-w-[400px] aspect-[9/16]"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
          allowFullScreen
        />
      ) : (
        <video
          ref={videoRef}
          src={video.video_url}
          loop
          muted={isMuted}
          playsInline
          className="w-full h-full object-contain max-w-[400px]"
          onEnded={onVideoEnd}
          onClick={togglePlay}
        />
      )}

      {/* Play/Pause overlay */}
      {showControls && !requiresEmbed && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="absolute inset-0 flex items-center justify-center pointer-events-none"
        >
          <div className="w-16 h-16 rounded-full bg-black/30 backdrop-blur-sm flex items-center justify-center">
            {isPlaying ? (
              <Pause className="w-8 h-8 text-white" />
            ) : (
              <Play className="w-8 h-8 text-white ml-1" />
            )}
          </div>
        </motion.div>
      )}

      {/* Right side actions */}
      <div className="absolute right-4 bottom-32 flex flex-col items-center gap-6 z-10">
        <LikeButton videoId={video.id} likesCount={video.likes_count} size="lg" />

        <div className="flex flex-col items-center gap-1">
          <div className="w-12 h-12 rounded-full bg-background/20 backdrop-blur-sm flex items-center justify-center text-white">
            <Eye className="w-6 h-6" />
          </div>
          <span className="text-white text-xs font-medium drop-shadow-md">
            {formatViewCount((video as any).views_count || 0)}
          </span>
        </div>
        
        <button
          onClick={toggleMute}
          className="w-12 h-12 rounded-full bg-background/20 backdrop-blur-sm flex items-center justify-center text-white"
        >
          {isMuted ? <VolumeX className="w-6 h-6" /> : <Volume2 className="w-6 h-6" />}
        </button>
      </div>

      {/* Video info */}
      <div className="absolute left-4 right-20 bottom-8 z-10">
        <div className="flex items-center gap-2 mb-2">
          <div className="w-10 h-10 rounded-full bg-primary flex items-center justify-center">
            <span className="text-primary-foreground font-bold text-sm">
              {video.author?.[0] || "P"}
            </span>
          </div>
          <div>
            <p className="text-white font-semibold text-sm drop-shadow-md">
              {video.author || "PrimoUp Team"}
            </p>
            {video.clinic && (
              <p className="text-white/80 text-xs drop-shadow-md">{video.clinic}</p>
            )}
          </div>
        </div>
        <p className="text-white font-medium drop-shadow-md line-clamp-2">
          {video.title}
        </p>
      </div>

      {/* Gradient overlay */}
      <div className="absolute inset-x-0 bottom-0 h-48 bg-gradient-to-t from-black/80 to-transparent pointer-events-none" />
    </motion.div>
  );
};

export default VideoCard;
