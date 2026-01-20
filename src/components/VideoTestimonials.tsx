import { useState, useCallback } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { ChevronRight, ChevronLeft, Play, Video } from "lucide-react";
import { useTopReels } from "@/hooks/useVideos";
import useEmblaCarousel from "embla-carousel-react";
import { Button } from "@/components/ui/button";
import AddVideoButton from "@/components/feed/AddVideoButton";
const VideoTestimonials = () => {
  const { reels, isLoading } = useTopReels(6);
  const [emblaRef, emblaApi] = useEmblaCarousel({ 
    loop: true, 
    align: "center",
    skipSnaps: false,
  });

  const scrollPrev = useCallback(() => emblaApi?.scrollPrev(), [emblaApi]);
  const scrollNext = useCallback(() => emblaApi?.scrollNext(), [emblaApi]);

  if (isLoading) {
    return (
      <section className="py-20 bg-gradient-to-b from-muted/30 to-background relative overflow-hidden">
        <div className="container mx-auto px-4">
          <div className="flex justify-center gap-4">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="w-56 h-96 bg-muted rounded-2xl animate-pulse" />
            ))}
          </div>
        </div>
      </section>
    );
  }

  if (reels.length === 0) {
    return null;
  }

  return (
    <section className="py-20 bg-gradient-to-b from-muted/30 to-background relative overflow-hidden">
      {/* Decorative elements */}
      <div className="absolute top-0 left-0 w-64 h-64 bg-primary/5 rounded-full blur-3xl" />
      <div className="absolute bottom-0 right-0 w-96 h-96 bg-secondary/5 rounded-full blur-3xl" />
      
      <div className="container mx-auto px-4 relative z-10">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-10"
        >
          <span className="inline-block text-4xl mb-4">📱</span>
          <h2 className="text-3xl md:text-4xl font-display text-foreground mb-4">
            Video dalla Community
          </h2>
          <p className="text-muted-foreground max-w-2xl mx-auto">
            Guarda cosa dicono le cliniche che hanno già fatto il passaggio. 
            Vota il tuo preferito!
          </p>
        </motion.div>

        {/* Carousel */}
        <div className="relative max-w-5xl mx-auto">
          {/* Navigation buttons */}
          <button
            onClick={scrollPrev}
            className="absolute left-0 top-1/2 -translate-y-1/2 -translate-x-4 z-20 w-12 h-12 rounded-full bg-card shadow-lg border flex items-center justify-center hover:bg-muted transition-colors hidden md:flex"
          >
            <ChevronLeft className="w-6 h-6 text-foreground" />
          </button>
          <button
            onClick={scrollNext}
            className="absolute right-0 top-1/2 -translate-y-1/2 translate-x-4 z-20 w-12 h-12 rounded-full bg-card shadow-lg border flex items-center justify-center hover:bg-muted transition-colors hidden md:flex"
          >
            <ChevronRight className="w-6 h-6 text-foreground" />
          </button>

          <div className="overflow-hidden" ref={emblaRef}>
            <div className="flex gap-4">
              {reels.map((video, index) => (
                <motion.div
                  key={video.id}
                  initial={{ opacity: 0, scale: 0.9 }}
                  whileInView={{ opacity: 1, scale: 1 }}
                  viewport={{ once: true }}
                  transition={{ delay: index * 0.1 }}
                  className="flex-[0_0_75%] md:flex-[0_0_40%] lg:flex-[0_0_30%] min-w-0 pl-4 first:pl-0"
                >
                  <Link
                    to={`/feed?video=${video.id}`}
                    className="block relative aspect-[9/16] rounded-2xl overflow-hidden bg-card border-2 border-transparent hover:border-primary/30 shadow-lg hover:shadow-2xl transition-all duration-300 group"
                  >
                    {/* Thumbnail or placeholder */}
                    {video.thumbnail_url ? (
                      <img
                        src={video.thumbnail_url}
                        alt={video.title}
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    ) : (
                      <div className="w-full h-full bg-gradient-to-br from-primary/20 to-secondary/20 flex items-center justify-center">
                        <span className="text-6xl">🎬</span>
                      </div>
                    )}

                    {/* Gradient overlay */}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />

                    {/* Play button */}
                    <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                      <motion.div 
                        className="w-16 h-16 rounded-full bg-white/95 flex items-center justify-center shadow-xl"
                        whileHover={{ scale: 1.1 }}
                      >
                        <Play className="w-7 h-7 text-primary ml-1" fill="currentColor" />
                      </motion.div>
                    </div>

                    {/* Like count */}
                    <div className="absolute top-3 right-3 flex items-center gap-1 bg-black/50 backdrop-blur-sm rounded-full px-3 py-1.5">
                      <span className="text-white text-sm">❤️</span>
                      <span className="text-white text-sm font-semibold">{video.likes_count}</span>
                    </div>

                    {/* Rank badge */}
                    {index === 0 && (
                      <motion.div 
                        className="absolute top-3 left-3 bg-gradient-to-r from-yellow-400 to-orange-500 text-white text-xs font-bold px-3 py-1.5 rounded-full shadow-lg"
                        initial={{ scale: 0 }}
                        animate={{ scale: 1 }}
                        transition={{ type: "spring", delay: 0.3 }}
                      >
                        🏆 TOP
                      </motion.div>
                    )}

                    {/* Info */}
                    <div className="absolute bottom-4 left-4 right-4">
                      <p className="text-white font-semibold text-base line-clamp-2 mb-1">
                        {video.title}
                      </p>
                      <p className="text-white/70 text-sm">
                        {video.author || "PrimoUp Team"}
                      </p>
                    </div>
                  </Link>
                </motion.div>
              ))}
            </div>
          </div>
        </div>

        {/* CTA */}
        <motion.div 
          className="flex flex-col sm:flex-row items-center justify-center gap-4 mt-10"
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ delay: 0.3 }}
        >
          <Link to="/feed">
            <Button 
              size="lg" 
              className="rounded-full px-8 bg-gradient-to-r from-primary to-secondary hover:opacity-90 transition-opacity shadow-lg"
            >
              Guarda tutti i video
              <ChevronRight className="w-5 h-5 ml-2" />
            </Button>
          </Link>
          <AddVideoButton inline />
        </motion.div>
      </div>
    </section>
  );
};

export default VideoTestimonials;
