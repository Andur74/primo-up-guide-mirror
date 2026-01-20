import { ReactNode, useState, useCallback, useEffect } from "react";
import useEmblaCarousel from "embla-carousel-react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import AcademyPost from "./AcademyPost";

interface CarouselPostProps {
  slides: ReactNode[];
  timestamp?: string;
  caption?: ReactNode;
}

const CarouselPost = ({ slides, timestamp, caption }: CarouselPostProps) => {
  const [emblaRef, emblaApi] = useEmblaCarousel({ loop: false });
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [canScrollPrev, setCanScrollPrev] = useState(false);
  const [canScrollNext, setCanScrollNext] = useState(true);

  const onSelect = useCallback(() => {
    if (!emblaApi) return;
    setSelectedIndex(emblaApi.selectedScrollSnap());
    setCanScrollPrev(emblaApi.canScrollPrev());
    setCanScrollNext(emblaApi.canScrollNext());
  }, [emblaApi]);

  const scrollPrev = useCallback(() => {
    if (emblaApi) emblaApi.scrollPrev();
  }, [emblaApi]);

  const scrollNext = useCallback(() => {
    if (emblaApi) emblaApi.scrollNext();
  }, [emblaApi]);

  // Set up the onSelect callback properly with useEffect
  useEffect(() => {
    if (!emblaApi) return;
    onSelect();
    emblaApi.on("select", onSelect);
    emblaApi.on("reInit", onSelect);
    return () => {
      emblaApi.off("select", onSelect);
      emblaApi.off("reInit", onSelect);
    };
  }, [emblaApi, onSelect]);

  return (
    <AcademyPost timestamp={timestamp} showActions={true}>
      <div className="relative">
        {/* Carousel Container */}
        <div className="overflow-hidden" ref={emblaRef}>
          <div className="flex">
            {slides.map((slide, index) => (
              <div 
                key={index} 
                className="flex-[0_0_100%] min-w-0 relative"
              >
                {slide}
                {/* Indicatore swipe su ogni slide (tranne l'ultima) */}
                {index < slides.length - 1 && (
                  <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-1 text-white/80 animate-pulse pointer-events-none">
                    <ChevronRight className="h-6 w-6 drop-shadow-lg" />
                  </div>
                )}
                {/* Indicatore swipe a sinistra (tranne la prima) */}
                {index > 0 && (
                  <div className="absolute left-3 top-1/2 -translate-y-1/2 flex items-center gap-1 text-white/80 animate-pulse pointer-events-none">
                    <ChevronLeft className="h-6 w-6 drop-shadow-lg" />
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Navigation Arrows */}
        {canScrollPrev && (
          <button
            onClick={scrollPrev}
            className="absolute left-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-background/80 backdrop-blur-sm flex items-center justify-center shadow-lg hover:bg-background transition-colors z-10"
          >
            <ChevronLeft className="h-5 w-5 text-foreground" />
          </button>
        )}
        {canScrollNext && (
          <button
            onClick={scrollNext}
            className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-background/80 backdrop-blur-sm flex items-center justify-center shadow-lg hover:bg-background transition-colors z-10"
          >
            <ChevronRight className="h-5 w-5 text-foreground" />
          </button>
        )}

        {/* Slide Counter + Dots Indicator */}
        <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-2 z-10">
          <span className="text-xs font-medium text-foreground/70 bg-background/60 backdrop-blur-sm px-2 py-0.5 rounded-full">
            {selectedIndex + 1}/{slides.length}
          </span>
          <div className="flex items-center gap-1.5">
            {slides.map((_, index) => (
              <div
                key={index}
                className={`w-1.5 h-1.5 rounded-full transition-all ${
                  index === selectedIndex 
                    ? "bg-primary w-2" 
                    : "bg-foreground/30"
                }`}
              />
            ))}
          </div>
        </div>
      </div>

      {/* Caption */}
      {caption && (
        <div className="px-4 pt-2 pb-1">
          {caption}
        </div>
      )}
    </AcademyPost>
  );
};

export default CarouselPost;
