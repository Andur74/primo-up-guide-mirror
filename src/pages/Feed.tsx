import { useEffect, useState } from "react";
import { useSearchParams, Link } from "react-router-dom";
import { ArrowLeft, Home } from "lucide-react";
import { Button } from "@/components/ui/button";
import VideoFeed from "@/components/feed/VideoFeed";
import TopVideos from "@/components/feed/TopVideos";
import AddVideoButton from "@/components/feed/AddVideoButton";
// ContestBanner is temporarily hidden - uncomment when needed
// import ContestBanner from "@/components/feed/ContestBanner";

const Feed = () => {
  const [searchParams] = useSearchParams();
  const initialVideoId = searchParams.get("video") || undefined;
  const [showAddDialog, setShowAddDialog] = useState(false);

  // Lock body scroll when on feed page
  useEffect(() => {
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "";
    };
  }, []);

  // Contest participation handler - keep for later use
  // const handleParticipate = () => {
  //   const addButton = document.querySelector('[data-add-video-trigger]') as HTMLButtonElement;
  //   if (addButton) {
  //     addButton.click();
  //   }
  // };

  return (
    <div className="min-h-screen bg-black">
      {/* Header */}
      <header className="fixed top-0 left-0 right-0 z-30 px-4 pt-12 pb-3 flex items-center justify-between bg-gradient-to-b from-black/90 via-black/60 to-transparent safe-area-top">
        <Link to="/">
          <Button variant="ghost" size="sm" className="text-white hover:bg-white/20">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Indietro
          </Button>
        </Link>
        <h1 className="text-white font-bold text-lg">Video Community</h1>
        <Link to="/">
          <Button variant="ghost" size="icon" className="text-white hover:bg-white/20">
            <Home className="w-5 h-5" />
          </Button>
        </Link>
      </header>

      {/* Contest Banner - Mobile (temporarily hidden)
      <div className="lg:hidden fixed top-24 left-0 right-0 z-20 safe-area-top">
        <ContestBanner variant="mobile" onParticipate={handleParticipate} />
      </div>
      */}

      {/* Main Feed */}
      <div className="flex h-screen">
        {/* Video feed - full width on mobile, left side on desktop */}
        <div className="flex-1 lg:pt-0 pt-20">
          <VideoFeed initialVideoId={initialVideoId} />
        </div>

        {/* Sidebar with top videos - hidden on mobile */}
        <div className="hidden lg:block w-80 bg-background p-4 overflow-y-auto">
          <div className="pt-16">
            {/* ContestBanner temporarily hidden
            <ContestBanner variant="sidebar" onParticipate={handleParticipate} />
            */}
            <TopVideos />
          </div>
        </div>
      </div>

      {/* Floating Add Video Button */}
      <AddVideoButton />
    </div>
  );
};

export default Feed;
