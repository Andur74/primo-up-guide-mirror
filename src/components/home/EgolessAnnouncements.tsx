import { usePosts } from "@/hooks/usePosts";
import { useOnboardingComplete } from "@/hooks/useOnboardingComplete";
import DynamicPost from "./DynamicPost";
import { Skeleton } from "@/components/ui/skeleton";
import { Megaphone } from "lucide-react";
import AppFeaturesCarousel from "./AppFeaturesCarousel";

const EgolessAnnouncements = () => {
  const { posts, isLoading } = usePosts();
  const { hasSeenOnboarding, markOnboardingComplete } = useOnboardingComplete();

  // Mark onboarding as complete when user interacts with the carousel
  const handleCarouselInteraction = () => {
    if (!hasSeenOnboarding) {
      markOnboardingComplete();
    }
  };

  return (
    <div className="space-y-4">
      {/* Carousel funzionalità App - solo per nuovi utenti */}
      {!hasSeenOnboarding && (
        <div onTouchEnd={handleCarouselInteraction} onClick={handleCarouselInteraction}>
          <AppFeaturesCarousel />
        </div>
      )}

      {/* Annunci Section */}
      {isLoading ? (
        <div className="space-y-3">
          <Skeleton className="h-32 w-full rounded-xl" />
          <Skeleton className="h-32 w-full rounded-xl" />
        </div>
      ) : posts && posts.length > 0 ? (
        <div className="space-y-3">
          <div className="flex items-center gap-2 px-2">
            <Megaphone className="w-4 h-4 text-primary" />
            <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">
              Annunci
            </h2>
          </div>
          
          {posts.map((post) => (
            <DynamicPost key={post.id} post={post} />
          ))}
        </div>
      ) : null}
    </div>
  );
};

export default EgolessAnnouncements;
