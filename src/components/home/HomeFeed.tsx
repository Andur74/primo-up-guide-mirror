import { Link } from "react-router-dom";
import { GraduationCap, ArrowRight, CheckCircle2, MessageCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import AcademyPost from "./AcademyPost";
import DynamicPost from "./DynamicPost";
import CreatePostFAB from "./CreatePostFAB";
import { usePosts } from "@/hooks/usePosts";
import { useToast } from "@/hooks/use-toast";
import AppFeaturesCarousel from "./AppFeaturesCarousel";
import MonthlyThemeCarousel from "./MonthlyThemeCarousel";

const HomeFeed = () => {
  const { posts, deletePost } = usePosts();
  const { toast } = useToast();

  const handleDeletePost = async (id: string) => {
    try {
      await deletePost.mutateAsync(id);
      toast({ title: "Post eliminato" });
    } catch (error) {
      toast({ title: "Errore eliminazione", variant: "destructive" });
    }
  };

  return (
    <div className="flex flex-col">
      {/* FAB per creare post */}
      <CreatePostFAB />

      {/* Carousel 1: Funzionalità App */}
      <AppFeaturesCarousel />

      {/* Carousel 2: Tema del Mese */}
      <MonthlyThemeCarousel />

      {/* Dynamic Posts from Database */}
      {posts.map((post) => (
        <DynamicPost key={post.id} post={post} onDelete={handleDeletePost} />
      ))}

      {/* Post Tutorial */}
      <AcademyPost timestamp="Sempre disponibile">
        <div className="min-h-[260px] max-h-[300px] bg-gradient-to-br from-violet-500/10 via-violet-500/5 to-transparent p-4 flex flex-col">
          <div className="w-10 h-10 rounded-xl bg-violet-500/10 flex items-center justify-center mb-3">
            <GraduationCap className="h-5 w-5 text-violet-500" />
          </div>
          <h3 className="text-lg font-bold text-foreground mb-1">Materiali Formativi</h3>
          <p className="text-xs text-muted-foreground mb-3">
            Video e materiali per migliorare le tue skill commerciali.
          </p>
          <div className="flex-1 flex flex-col justify-end">
            <div className="space-y-1.5 mb-3">
              <div className="flex items-center gap-2 text-xs text-foreground">
                <CheckCircle2 className="h-3.5 w-3.5 text-violet-500" />
                <span>Temi mensili</span>
              </div>
              <div className="flex items-center gap-2 text-xs text-foreground">
                <CheckCircle2 className="h-3.5 w-3.5 text-violet-500" />
                <span>Tecniche di vendita</span>
              </div>
              <div className="flex items-center gap-2 text-xs text-foreground">
                <CheckCircle2 className="h-3.5 w-3.5 text-violet-500" />
                <span>Role Play guidati</span>
              </div>
            </div>
            <Button asChild variant="outline" size="sm" className="w-full">
              <Link to="/materials" className="flex items-center justify-center gap-2">
                Vai ai materiali
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </Button>
          </div>
        </div>
      </AcademyPost>

      {/* Post Chat Gruppo */}
      <AcademyPost timestamp="Comunità">
        <div className="min-h-[220px] max-h-[260px] bg-gradient-to-br from-blue-500/10 via-blue-500/5 to-transparent p-4 flex flex-col">
          <div className="w-10 h-10 rounded-xl bg-blue-500/10 flex items-center justify-center mb-3">
            <MessageCircle className="h-5 w-5 text-blue-500" />
          </div>
          <h3 className="text-lg font-bold text-foreground mb-1">Chat di Gruppo</h3>
          <p className="text-xs text-muted-foreground mb-3">
            Confrontati con il tuo gruppo e il tutor.
          </p>
          <div className="flex-1 flex flex-col justify-end">
            <Button asChild variant="outline" size="sm" className="w-full">
              <Link to="/group" className="flex items-center justify-center gap-2">
                Vai alla chat
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </Button>
          </div>
        </div>
      </AcademyPost>
    </div>
  );
};

export default HomeFeed;
