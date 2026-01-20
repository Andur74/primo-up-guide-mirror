import Header from "@/components/Header";
import Hero from "@/components/Hero";
import WhyPrimoUp from "@/components/WhyPrimoUp";
import Identity from "@/components/Identity";
import Accompaniment from "@/components/Accompaniment";
import TrainingSupport from "@/components/TrainingSupport";
import MigrationSelector from "@/components/MigrationSelector";
import PreMigrationInstructions from "@/components/PreMigrationInstructions";
import FAQ from "@/components/FAQ";
import FinalCTA from "@/components/FinalCTA";
import Footer from "@/components/Footer";
import VideoTestimonials from "@/components/VideoTestimonials";

const Index = () => {
  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main>
        {/* HERO WITH INTEGRATED STORIES */}
        <Hero />
        
        {/* PARTE EMOZIONALE */}
        <WhyPrimoUp />
        <Identity />
        
        {/* VIDEO TESTIMONIANZE - Subito dopo Identity per social proof */}
        <VideoTestimonials />
        
        <Accompaniment />
        
        {/* PARTE PRATICA */}
        <TrainingSupport />
        <PreMigrationInstructions />
        <MigrationSelector />
        <FAQ />
        <FinalCTA />
      </main>
      <Footer />
    </div>
  );
};

export default Index;
