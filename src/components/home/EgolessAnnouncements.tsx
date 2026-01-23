import { usePosts } from "@/hooks/usePosts";
import DynamicPost from "./DynamicPost";
import { Skeleton } from "@/components/ui/skeleton";
import { Megaphone } from "lucide-react";

const EgolessAnnouncements = () => {
  const { posts, isLoading } = usePosts();

  if (isLoading) {
    return (
      <div className="space-y-3">
        <Skeleton className="h-32 w-full rounded-xl" />
        <Skeleton className="h-32 w-full rounded-xl" />
      </div>
    );
  }

  if (!posts || posts.length === 0) {
    return null;
  }

  return (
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
  );
};

export default EgolessAnnouncements;
