import { Link } from "react-router-dom";
import { 
  MessageCircle, BarChart3, BookOpen, Users, 
  Award, Video, ArrowRight, Smartphone,
  CheckCircle2, Sparkles
} from "lucide-react";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import CarouselPost from "./CarouselPost";
import PostCarouselSlide from "./PostCarouselSlide";

// Colori Egoless: Primary Dark Blue hsl(228 50% 31%) - #3a4a7a
// Colori PCA: Teal hsl(180 100% 35%) - #00b3b3

const AppFeaturesCarousel = () => {
  // Slide 1: Intro App
  const introSlide = (
    <PostCarouselSlide
      icon={Smartphone}
      iconBgClass="bg-[#3a4a7a]"
      iconColorClass="text-white"
      title="La tua App Egoless 📱"
      bgGradient="from-[#3a4a7a]/40 via-[#00b3b3]/20 to-slate-900"
      decorativeVariant="primary"
      darkTheme={true}
    >
      <p className="text-sm md:text-base text-slate-300 mb-3">
        Tutto ciò che ti serve per la <span className="text-[#00b3b3] font-medium">formazione commerciale</span>, 
        sempre a portata di mano.
      </p>
      <motion.div 
        className="flex items-center gap-2 px-3 py-2 bg-[#00b3b3]/25 rounded-full w-fit border border-[#00b3b3]/40"
        animate={{ scale: [1, 1.02, 1] }}
        transition={{ duration: 2, repeat: Infinity }}
      >
        <Sparkles className="h-4 w-4 text-[#00b3b3]" />
        <span className="text-sm font-medium text-[#00b3b3]">Scorri per scoprire</span>
      </motion.div>
    </PostCarouselSlide>
  );

  // Slide 2: Chat di Gruppo
  const chatSlide = (
    <PostCarouselSlide
      icon={MessageCircle}
      iconBgClass="bg-[#00b3b3]"
      iconColorClass="text-white"
      title="Chat di Gruppo 💬"
      bgGradient="from-[#00b3b3]/40 via-[#3a4a7a]/30 to-slate-900"
      decorativeVariant="cyan"
      darkTheme={true}
    >
      <div className="space-y-2.5 stagger-animation">
        <div className="flex items-center gap-3">
          <div className="w-7 h-7 rounded-lg bg-[#00b3b3]/25 flex items-center justify-center border border-[#00b3b3]/40">
            <Users className="h-3.5 w-3.5 text-[#00b3b3]" />
          </div>
          <span className="text-sm text-white">Confrontati con il tuo gruppo</span>
        </div>
        <div className="flex items-center gap-3">
          <div className="w-7 h-7 rounded-lg bg-[#00b3b3]/25 flex items-center justify-center border border-[#00b3b3]/40">
            <MessageCircle className="h-3.5 w-3.5 text-[#00b3b3]" />
          </div>
          <span className="text-sm text-white">Chatta con il tutor</span>
        </div>
        <div className="flex items-center gap-3">
          <div className="w-7 h-7 rounded-lg bg-[#00b3b3]/25 flex items-center justify-center border border-[#00b3b3]/40">
            <CheckCircle2 className="h-3.5 w-3.5 text-[#00b3b3]" />
          </div>
          <span className="text-sm text-white">Messaggi pinned importanti</span>
        </div>
      </div>
      <Button asChild variant="secondary" size="sm" className="mt-4 w-full bg-[#00b3b3]/20 hover:bg-[#00b3b3]/30 text-white border-[#00b3b3]/40">
        <Link to="/group" className="flex items-center justify-center gap-2">
          Vai alla chat
          <ArrowRight className="h-4 w-4" />
        </Link>
      </Button>
    </PostCarouselSlide>
  );

  // Slide 3: Classifica
  const leaderboardSlide = (
    <PostCarouselSlide
      icon={BarChart3}
      iconBgClass="bg-[#3a4a7a]"
      iconColorClass="text-white"
      title="Classifica KPI 📊"
      bgGradient="from-[#3a4a7a]/40 via-emerald-600/20 to-slate-900"
      decorativeVariant="green"
      darkTheme={true}
    >
      <div className="space-y-2.5 stagger-animation">
        <div className="flex items-center gap-3">
          <div className="w-7 h-7 rounded-lg bg-emerald-500/25 flex items-center justify-center border border-emerald-400/40">
            <Award className="h-3.5 w-3.5 text-emerald-400" />
          </div>
          <span className="text-sm text-white">Monitora i tuoi progressi</span>
        </div>
        <div className="flex items-center gap-3">
          <div className="w-7 h-7 rounded-lg bg-emerald-500/25 flex items-center justify-center border border-emerald-400/40">
            <BarChart3 className="h-3.5 w-3.5 text-emerald-400" />
          </div>
          <span className="text-sm text-white">Confronta i KPI con altre cliniche</span>
        </div>
        <div className="flex items-center gap-3">
          <div className="w-7 h-7 rounded-lg bg-emerald-500/25 flex items-center justify-center border border-emerald-400/40">
            <Users className="h-3.5 w-3.5 text-emerald-400" />
          </div>
          <span className="text-sm text-white">Ranking del tuo gruppo</span>
        </div>
      </div>
      <Button asChild variant="secondary" size="sm" className="mt-4 w-full bg-emerald-500/20 hover:bg-emerald-500/30 text-white border-emerald-400/40">
        <Link to="/leaderboard" className="flex items-center justify-center gap-2">
          Vedi classifica
          <ArrowRight className="h-4 w-4" />
        </Link>
      </Button>
    </PostCarouselSlide>
  );

  // Slide 4: Materiali
  const materialsSlide = (
    <PostCarouselSlide
      icon={BookOpen}
      iconBgClass="bg-violet-600"
      iconColorClass="text-white"
      title="Materiali Formativi 📚"
      bgGradient="from-violet-600/40 via-[#3a4a7a]/30 to-slate-900"
      decorativeVariant="violet"
      darkTheme={true}
    >
      <div className="space-y-2.5 stagger-animation">
        <div className="flex items-center gap-3">
          <div className="w-7 h-7 rounded-lg bg-violet-500/25 flex items-center justify-center border border-violet-400/40">
            <BookOpen className="h-3.5 w-3.5 text-violet-400" />
          </div>
          <span className="text-sm text-white">Tema del mese sempre aggiornato</span>
        </div>
        <div className="flex items-center gap-3">
          <div className="w-7 h-7 rounded-lg bg-violet-500/25 flex items-center justify-center border border-violet-400/40">
            <Video className="h-3.5 w-3.5 text-violet-400" />
          </div>
          <span className="text-sm text-white">Video corsi disponibili</span>
        </div>
        <div className="flex items-center gap-3">
          <div className="w-7 h-7 rounded-lg bg-violet-500/25 flex items-center justify-center border border-violet-400/40">
            <CheckCircle2 className="h-3.5 w-3.5 text-violet-400" />
          </div>
          <span className="text-sm text-white">PDF e risorse scaricabili</span>
        </div>
      </div>
      <Button asChild variant="secondary" size="sm" className="mt-4 w-full bg-violet-500/20 hover:bg-violet-500/30 text-white border-violet-400/40">
        <Link to="/materials" className="flex items-center justify-center gap-2">
          Vai ai materiali
          <ArrowRight className="h-4 w-4" />
        </Link>
      </Button>
    </PostCarouselSlide>
  );

  // Slide 5: Role Play
  const roleplaySlide = (
    <PostCarouselSlide
      icon={Video}
      iconBgClass="bg-orange-500"
      iconColorClass="text-white"
      title="Role Play 🎭"
      bgGradient="from-orange-500/40 via-[#00b3b3]/20 to-slate-900"
      decorativeVariant="orange"
      darkTheme={true}
    >
      <div className="space-y-2.5 stagger-animation">
        <div className="flex items-center gap-3">
          <div className="w-7 h-7 rounded-lg bg-orange-500/25 flex items-center justify-center border border-orange-400/40">
            <Video className="h-3.5 w-3.5 text-orange-400" />
          </div>
          <span className="text-sm text-white">Sessioni mensili via Teams</span>
        </div>
        <div className="flex items-center gap-3">
          <div className="w-7 h-7 rounded-lg bg-orange-500/25 flex items-center justify-center border border-orange-400/40">
            <Users className="h-3.5 w-3.5 text-orange-400" />
          </div>
          <span className="text-sm text-white">Pratica con il tutor</span>
        </div>
        <div className="flex items-center gap-3">
          <div className="w-7 h-7 rounded-lg bg-orange-500/25 flex items-center justify-center border border-orange-400/40">
            <CheckCircle2 className="h-3.5 w-3.5 text-orange-400" />
          </div>
          <span className="text-sm text-white">Feedback personalizzati</span>
        </div>
      </div>
      <Button asChild variant="secondary" size="sm" className="mt-4 w-full bg-orange-500/20 hover:bg-orange-500/30 text-white border-orange-400/40">
        <Link to="/roleplay" className="flex items-center justify-center gap-2">
          Vedi sessioni
          <ArrowRight className="h-4 w-4" />
        </Link>
      </Button>
    </PostCarouselSlide>
  );

  return (
    <CarouselPost
      slides={[introSlide, chatSlide, leaderboardSlide, materialsSlide, roleplaySlide]}
      timestamp="Scopri l'App"
      caption={
        <p className="text-sm text-foreground">
          <span className="font-semibold">Egoless App</span>{" "}
          <span className="text-muted-foreground">Tutte le funzionalità a portata di mano 🚀</span>
        </p>
      }
    />
  );
};

export default AppFeaturesCarousel;
