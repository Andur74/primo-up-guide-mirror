import { usePosts } from "@/hooks/usePosts";
import DynamicPost from "./DynamicPost";
import { Skeleton } from "@/components/ui/skeleton";
import { Megaphone } from "lucide-react";
import AppFeaturesCarousel from "./AppFeaturesCarousel";
import MonthlyThemeCarousel from "./MonthlyThemeCarousel";

const EgolessAnnouncements = () => {
  const { posts, isLoading } = usePosts();

  return (
    <div className="space-y-4">
      {/* Carousel 1: Funzionalità App */}
      <AppFeaturesCarousel />

      {/* Carousel 2: Tema del Mese */}
      <MonthlyThemeCarousel />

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
