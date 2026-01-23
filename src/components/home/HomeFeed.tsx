import { Link } from "react-router-dom";
import { 
  Target, TrendingUp, GraduationCap, 
  ArrowRight, CheckCircle2, MessageCircle,
  Sparkles, BookOpen, Bell, Calendar, Users
} from "lucide-react";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import CarouselPost from "./CarouselPost";
import AcademyPost from "./AcademyPost";
import PostCarouselSlide from "./PostCarouselSlide";
import DynamicPost from "./DynamicPost";
import { usePosts } from "@/hooks/usePosts";
import {
  LightbulbIllustration,
  GraduationIllustration,
  BellIllustration,
  RocketIllustration,
  WelcomeIllustration,
  BenefitsIllustration,
} from "./PostIllustrations";

const HomeFeed = () => {
  const { posts } = usePosts();

  // ===== Slide Egoless 2026 =====
  
  // Slide 1: Benvenuto Egoless
  const welcomeSlide = (
    <PostCarouselSlide
      illustration={<WelcomeIllustration />}
      title="Benvenuto in Egoless! 🎯"
      bgGradient="from-primary/40 via-violet-600/30 to-slate-900"
      decorativeVariant="primary"
      darkTheme={true}
    >
      <p className="text-sm md:text-base text-slate-300 mb-3">
        <span className="text-white font-medium">Egoless for Sales</span> è il programma di formazione commerciale 
        pensato per migliorare le tue performance.
      </p>
      <motion.div 
        className="flex items-center gap-2 px-3 py-2 bg-primary/30 rounded-full w-fit border border-primary/40"
        animate={{ scale: [1, 1.02, 1] }}
        transition={{ duration: 2, repeat: Infinity }}
      >
        <Target className="h-4 w-4 md:h-5 md:w-5 text-primary-foreground" />
        <span className="text-sm md:text-base font-medium text-primary-foreground">
          Programma Feb-Giu 2026
        </span>
      </motion.div>
    </PostCarouselSlide>
  );

  // Slide 2: Obiettivi KPI
  const kpiSlide = (
    <PostCarouselSlide
      illustration={<BenefitsIllustration />}
      title="I tuoi obiettivi"
      bgGradient="from-green-600/40 via-emerald-700/30 to-slate-900"
      decorativeVariant="green"
      darkTheme={true}
    >
      <div className="space-y-2.5 md:space-y-3 stagger-animation">
        <div className="flex items-center gap-3">
          <div className="w-7 h-7 md:w-8 md:h-8 rounded-lg bg-emerald-500/25 flex items-center justify-center flex-shrink-0 border border-emerald-400/40">
            <Target className="h-3.5 w-3.5 md:h-4 md:w-4 text-emerald-400" />
          </div>
          <span className="text-sm md:text-base text-white">Aumentare il Ticket Medio Accettato</span>
        </div>
        <div className="flex items-center gap-3">
          <div className="w-7 h-7 md:w-8 md:h-8 rounded-lg bg-teal-500/25 flex items-center justify-center flex-shrink-0 border border-teal-400/40">
            <TrendingUp className="h-3.5 w-3.5 md:h-4 md:w-4 text-teal-400" />
          </div>
          <span className="text-sm md:text-base text-white">Migliorare il tasso di Accettazione PV</span>
        </div>
        <div className="flex items-center gap-3">
          <div className="w-7 h-7 md:w-8 md:h-8 rounded-lg bg-cyan-500/25 flex items-center justify-center flex-shrink-0 border border-cyan-400/40">
            <Users className="h-3.5 w-3.5 md:h-4 md:w-4 text-cyan-400" />
          </div>
          <span className="text-sm md:text-base text-white">Formazione pratica con il tuo tutor</span>
        </div>
      </div>
    </PostCarouselSlide>
  );

  // Slide 3: Formazione e Corsi
  const coursesSlide = (
    <PostCarouselSlide
      illustration={<GraduationIllustration />}
      title="Formazione Mensile"
      bgGradient="from-violet-600/40 via-purple-700/30 to-slate-900"
      decorativeVariant="violet"
      darkTheme={true}
    >
      <div className="space-y-2.5 md:space-y-3 stagger-animation">
        <motion.div 
          className="flex items-center gap-3"
          whileHover={{ x: 5 }}
          transition={{ type: "spring", stiffness: 300 }}
        >
          <div className="w-7 h-7 md:w-8 md:h-8 rounded-lg bg-violet-500/25 flex items-center justify-center flex-shrink-0 border border-violet-400/40">
            <BookOpen className="h-3.5 w-3.5 md:h-4 md:w-4 text-violet-400" />
          </div>
          <span className="text-sm md:text-base text-white">Tema formativo ogni mese</span>
        </motion.div>
        <motion.div 
          className="flex items-center gap-3"
          whileHover={{ x: 5 }}
          transition={{ type: "spring", stiffness: 300 }}
        >
          <div className="w-7 h-7 md:w-8 md:h-8 rounded-lg bg-violet-500/25 flex items-center justify-center flex-shrink-0 border border-violet-400/40">
            <GraduationCap className="h-3.5 w-3.5 md:h-4 md:w-4 text-violet-400" />
          </div>
          <span className="text-sm md:text-base text-white">Role Play con il tutor</span>
        </motion.div>
        <motion.div 
          className="flex items-center gap-3"
          whileHover={{ x: 5 }}
          transition={{ type: "spring", stiffness: 300 }}
        >
          <div className="w-7 h-7 md:w-8 md:h-8 rounded-lg bg-violet-500/25 flex items-center justify-center flex-shrink-0 border border-violet-400/40">
            <CheckCircle2 className="h-3.5 w-3.5 md:h-4 md:w-4 text-violet-400" />
          </div>
          <span className="text-sm md:text-base text-white">Materiali sempre accessibili</span>
        </motion.div>
      </div>
      <Button asChild variant="secondary" size="sm" className="mt-4 w-full group bg-white/10 hover:bg-white/20 text-white border-white/20">
        <Link to="/materials" className="flex items-center justify-center gap-2">
          Vai ai materiali
          <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
        </Link>
      </Button>
    </PostCarouselSlide>
  );

  // Slide 4: Notifiche
  const notificationsSlide = (
    <PostCarouselSlide
      illustration={<BellIllustration />}
      title="Resta Aggiornato"
      bgGradient="from-orange-600/40 via-amber-700/30 to-slate-900"
      decorativeVariant="orange"
      darkTheme={true}
    >
      <p className="text-sm md:text-base text-slate-300 mb-3">
        Non perdere mai una sessione di Role Play!
      </p>
      <div className="space-y-2.5 md:space-y-3 stagger-animation">
        <motion.div 
          className="flex items-center gap-3"
          whileHover={{ x: 5 }}
          transition={{ type: "spring", stiffness: 300 }}
        >
          <div className="w-7 h-7 md:w-8 md:h-8 rounded-lg bg-orange-500/25 flex items-center justify-center flex-shrink-0 border border-orange-400/40">
            <Calendar className="h-3.5 w-3.5 md:h-4 md:w-4 text-orange-400" />
          </div>
          <span className="text-sm md:text-base text-white">Reminder sessioni formative</span>
        </motion.div>
        <motion.div 
          className="flex items-center gap-3"
          whileHover={{ x: 5 }}
          transition={{ type: "spring", stiffness: 300 }}
        >
          <div className="w-7 h-7 md:w-8 md:h-8 rounded-lg bg-orange-500/25 flex items-center justify-center flex-shrink-0 border border-orange-400/40">
            <Bell className="h-3.5 w-3.5 md:h-4 md:w-4 text-orange-400" />
          </div>
          <span className="text-sm md:text-base text-white">Nuovi contenuti disponibili</span>
        </motion.div>
      </div>
    </PostCarouselSlide>
  );

  // Slide 5: CTA
  const ctaSlide = (
    <PostCarouselSlide
      illustration={<RocketIllustration />}
      title="Inizia Subito! 🚀"
      bgGradient="from-emerald-600/40 via-green-700/30 to-slate-900"
      decorativeVariant="emerald"
      darkTheme={true}
    >
      <p className="text-sm md:text-base text-slate-300 mb-3">
        Esplora i materiali formativi, partecipa alle sessioni di Role Play e monitora i tuoi progressi.
      </p>
      <motion.div
        whileHover={{ scale: 1.02 }}
        whileTap={{ scale: 0.98 }}
      >
        <Button asChild className="w-full bg-emerald-500 hover:bg-emerald-400 text-white">
          <Link to="/leaderboard" className="flex items-center justify-center gap-2">
            Vedi la Classifica
            <ArrowRight className="h-4 w-4" />
          </Link>
        </Button>
      </motion.div>
    </PostCarouselSlide>
  );

  // Slide App Features
  const appFeaturesSlide = (
    <PostCarouselSlide
      illustration={<LightbulbIllustration />}
      title="Cosa puoi fare 💡"
      bgGradient="from-yellow-600/40 via-amber-700/30 to-slate-900"
      decorativeVariant="yellow"
      darkTheme={true}
    >
      <p className="text-sm md:text-base text-slate-300 mb-3">
        <span className="font-medium text-white">Egoless App</span> è il tuo hub completo per la formazione commerciale.
      </p>
      <motion.div 
        className="flex items-center gap-2 px-3 py-2 bg-yellow-500/25 rounded-full w-fit border border-yellow-400/40"
        animate={{ scale: [1, 1.02, 1] }}
        transition={{ duration: 2, repeat: Infinity }}
      >
        <Sparkles className="h-4 w-4 md:h-5 md:w-5 text-yellow-400" />
        <span className="text-sm md:text-base font-medium text-yellow-300">Scorri per scoprire</span>
      </motion.div>
    </PostCarouselSlide>
  );

  return (
    <div className="flex flex-col">
      {/* Post Egoless 2026 - Carousel principale */}
      <CarouselPost
        slides={[appFeaturesSlide, welcomeSlide, kpiSlide, coursesSlide, notificationsSlide, ctaSlide]}
        timestamp="In evidenza"
        caption={
          <p className="text-sm text-foreground">
            <span className="font-semibold">Egoless Academy</span>{" "}
            <span className="text-muted-foreground">Il tuo percorso formativo inizia qui! ✨</span>
          </p>
        }
      />

      {/* Dynamic Posts from Database */}
      {posts.map((post) => (
        <DynamicPost key={post.id} post={post} />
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
