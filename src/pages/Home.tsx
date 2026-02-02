import { useEffect } from "react";
import { Link } from "react-router-dom";
import StoriesPreview from "@/components/stories/StoriesPreview";
import HomeVideoPreview from "@/components/feed/HomeVideoPreview";
import AddVideoButton from "@/components/feed/AddVideoButton";
import CreatePostFAB from "@/components/home/CreatePostFAB";
import HomeFeed from "@/components/home/HomeFeed";
import EmptyFeedContent from "@/components/home/EmptyFeedContent";
import UserDashboard from "@/components/home/UserDashboard";
import InstallAppBanner from "@/components/home/InstallAppBanner";
import PushNotificationBanner from "@/components/home/PushNotificationBanner";
import PerformanceAlertBanner from "@/components/kpi/PerformanceAlertBanner";
import { useVideos } from "@/hooks/useVideos";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Play } from "lucide-react";

const Home = () => {
  const { videos, isLoading } = useVideos('reel');
  const { profile, refreshUserData } = useAuth();

  // Refresh user data when component mounts (e.g., returning to Home)
  useEffect(() => {
    refreshUserData();
  }, [refreshUserData]);
  
  const hasVideos = !isLoading && videos && videos.length > 0;

  const handleAddVideo = () => {
    // Click the floating AddVideoButton programmatically
    const addVideoTrigger = document.querySelector('[data-add-video-trigger]') as HTMLElement;
    if (addVideoTrigger) {
      addVideoTrigger.click();
    }
  };

  return (
    <div className="flex flex-col min-h-full relative">
      {/* FAB per creare post - fuori dal container scrollabile */}
      <CreatePostFAB />

      {/* Header fisso con stories */}
      <div className="sticky top-0 z-20 bg-background border-b border-border">
        {/* Stories sempre visibili */}
        <section className="px-4 py-3 bg-card/50">
          <StoriesPreview />
        </section>
      </div>

      {/* Contenuto scrollabile */}
      <div className="flex-1 overflow-auto">
        {/* Dashboard utente con countdown migrazione */}
        <section className="px-4 py-4">
          {profile && (
            <p className="text-sm text-muted-foreground mb-3">
              Ciao, <span className="font-medium text-foreground">{profile.first_name}</span>! 👋
            </p>
          )}
          
          {/* Alert Performance KPI - priorità alta */}
          <PerformanceAlertBanner />
          
          <div className="mt-4">
            <UserDashboard />
          </div>
          
          {/* Banner notifiche push - permanente finché non attivate */}
          <div className="mt-4">
            <PushNotificationBanner />
          </div>
          
          {/* Banner installazione app */}
          <div className="mt-4">
            <InstallAppBanner />
          </div>
        </section>

        {/* Feed stile Instagram con post da Primo Caredent Academy */}
        <HomeFeed />

        {/* Video Feed o contenuto placeholder */}
        <section className="flex-1 relative border-t border-border pt-4">
          <div className="px-4 pb-3">
            <h2 className="text-lg font-semibold text-foreground">Feed della community</h2>
            <p className="text-sm text-muted-foreground">Condividi la tua esperienza con le altre cliniche</p>
          </div>
          
          {hasVideos ? (
            <>
              <HomeVideoPreview />
              {/* Pulsante vedi tutti i video */}
              <div className="px-4 py-4 pb-8">
                <Button asChild variant="outline" className="w-full">
                  <Link to="/feed" className="flex items-center justify-center gap-2">
                    <Play className="h-4 w-4" />
                    Vedi tutti i video
                  </Link>
                </Button>
              </div>
            </>
          ) : (
            <EmptyFeedContent onAddVideo={handleAddVideo} />
          )}
          <AddVideoButton />
        </section>
      </div>
    </div>
  );
};

export default Home;
