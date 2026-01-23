import { Link } from "react-router-dom";
import { 
  Calendar, BookOpen, Target, Lightbulb,
  ArrowRight, Sparkles, TrendingUp, CheckCircle2
} from "lucide-react";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import CarouselPost from "./CarouselPost";
import PostCarouselSlide from "./PostCarouselSlide";
import { useCurrentTheme } from "@/hooks/useEgolessProgram";
import { Skeleton } from "@/components/ui/skeleton";

// Colori Egoless: Primary Dark Blue hsl(228 50% 31%) - #3a4a7a
// Colori PCA: Teal hsl(180 100% 35%) - #00b3b3

const MONTH_NAMES: Record<number, string> = {
  1: "Gennaio", 2: "Febbraio", 3: "Marzo", 4: "Aprile",
  5: "Maggio", 6: "Giugno", 7: "Luglio", 8: "Agosto",
  9: "Settembre", 10: "Ottobre", 11: "Novembre", 12: "Dicembre"
};

const MonthlyThemeCarousel = () => {
  const { data: currentTheme, isLoading } = useCurrentTheme();

  if (isLoading) {
    return (
      <div className="p-4 space-y-3">
        <Skeleton className="h-6 w-32" />
        <Skeleton className="h-[280px] w-full rounded-xl" />
      </div>
    );
  }

  if (!currentTheme) {
    return null;
  }

  const monthName = MONTH_NAMES[currentTheme.month_number] || "";

  // Slide 1: Tema del Mese
  const themeIntroSlide = (
    <PostCarouselSlide
      icon={Calendar}
      iconBgClass="bg-[#00b3b3]"
      iconColorClass="text-white"
      title={`Tema di ${monthName} 📅`}
      bgGradient="from-[#00b3b3]/40 via-[#3a4a7a]/30 to-slate-900"
      decorativeVariant="cyan"
      darkTheme={true}
    >
      <motion.div 
        className="px-3 py-2 bg-[#3a4a7a]/40 rounded-xl border border-[#3a4a7a]/60 mb-3"
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
      >
        <h4 className="text-lg font-bold text-white mb-1">{currentTheme.title}</h4>
        {currentTheme.description && (
          <p className="text-sm text-slate-300 line-clamp-2">{currentTheme.description}</p>
        )}
      </motion.div>
      <motion.div 
        className="flex items-center gap-2 px-3 py-2 bg-[#00b3b3]/25 rounded-full w-fit border border-[#00b3b3]/40"
        animate={{ scale: [1, 1.02, 1] }}
        transition={{ duration: 2, repeat: Infinity }}
      >
        <Sparkles className="h-4 w-4 text-[#00b3b3]" />
        <span className="text-sm font-medium text-[#00b3b3]">Scorri per approfondire</span>
      </motion.div>
    </PostCarouselSlide>
  );

  // Slide 2: Cosa imparerai
  const learningSlide = (
    <PostCarouselSlide
      icon={Lightbulb}
      iconBgClass="bg-amber-500"
      iconColorClass="text-white"
      title="Cosa Imparerai 💡"
      bgGradient="from-amber-500/40 via-[#3a4a7a]/30 to-slate-900"
      decorativeVariant="amber"
      darkTheme={true}
    >
      <div className="space-y-2.5 stagger-animation">
        <div className="flex items-center gap-3">
          <div className="w-7 h-7 rounded-lg bg-amber-500/25 flex items-center justify-center border border-amber-400/40">
            <Target className="h-3.5 w-3.5 text-amber-400" />
          </div>
          <span className="text-sm text-white">Tecniche di comunicazione efficace</span>
        </div>
        <div className="flex items-center gap-3">
          <div className="w-7 h-7 rounded-lg bg-amber-500/25 flex items-center justify-center border border-amber-400/40">
            <TrendingUp className="h-3.5 w-3.5 text-amber-400" />
          </div>
          <span className="text-sm text-white">Strategie per aumentare l'accettazione</span>
        </div>
        <div className="flex items-center gap-3">
          <div className="w-7 h-7 rounded-lg bg-amber-500/25 flex items-center justify-center border border-amber-400/40">
            <CheckCircle2 className="h-3.5 w-3.5 text-amber-400" />
          </div>
          <span className="text-sm text-white">Best practice dai top performer</span>
        </div>
      </div>
    </PostCarouselSlide>
  );

  // Slide 3: Obiettivi del mese
  const objectivesSlide = (
    <PostCarouselSlide
      icon={Target}
      iconBgClass="bg-[#3a4a7a]"
      iconColorClass="text-white"
      title="Obiettivi del Mese 🎯"
      bgGradient="from-[#3a4a7a]/40 via-emerald-600/20 to-slate-900"
      decorativeVariant="green"
      darkTheme={true}
    >
      <div className="space-y-2.5 stagger-animation">
        <motion.div 
          className="px-3 py-2.5 bg-emerald-500/15 rounded-lg border border-emerald-400/30"
          whileHover={{ scale: 1.02 }}
        >
          <div className="flex items-center gap-2 mb-1">
            <TrendingUp className="h-4 w-4 text-emerald-400" />
            <span className="text-sm font-medium text-emerald-300">Ticket Medio</span>
          </div>
          <p className="text-xs text-slate-400">Aumentare il valore medio degli ordini accettati</p>
        </motion.div>
        <motion.div 
          className="px-3 py-2.5 bg-[#00b3b3]/15 rounded-lg border border-[#00b3b3]/30"
          whileHover={{ scale: 1.02 }}
        >
          <div className="flex items-center gap-2 mb-1">
            <Target className="h-4 w-4 text-[#00b3b3]" />
            <span className="text-sm font-medium text-[#00b3b3]">Tasso Accettazione</span>
          </div>
          <p className="text-xs text-slate-400">Migliorare la % di preventivi accettati</p>
        </motion.div>
      </div>
    </PostCarouselSlide>
  );

  // Slide 4: Anticipazioni
  const previewSlide = (
    <PostCarouselSlide
      icon={Sparkles}
      iconBgClass="bg-violet-600"
      iconColorClass="text-white"
      title="Prossimamente... ✨"
      bgGradient="from-violet-600/40 via-[#00b3b3]/20 to-slate-900"
      decorativeVariant="violet"
      darkTheme={true}
    >
      <div className="space-y-2.5 stagger-animation">
        <motion.div 
          className="flex items-center gap-3"
          initial={{ opacity: 0, x: -10 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.1 }}
        >
          <div className="w-7 h-7 rounded-lg bg-violet-500/25 flex items-center justify-center border border-violet-400/40">
            <BookOpen className="h-3.5 w-3.5 text-violet-400" />
          </div>
          <span className="text-sm text-white">Nuovi video formativi in arrivo</span>
        </motion.div>
        <motion.div 
          className="flex items-center gap-3"
          initial={{ opacity: 0, x: -10 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.2 }}
        >
          <div className="w-7 h-7 rounded-lg bg-violet-500/25 flex items-center justify-center border border-violet-400/40">
            <Calendar className="h-3.5 w-3.5 text-violet-400" />
          </div>
          <span className="text-sm text-white">Role Play con casi pratici</span>
        </motion.div>
        <motion.div 
          className="flex items-center gap-3"
          initial={{ opacity: 0, x: -10 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.3 }}
        >
          <div className="w-7 h-7 rounded-lg bg-violet-500/25 flex items-center justify-center border border-violet-400/40">
            <Target className="h-3.5 w-3.5 text-violet-400" />
          </div>
          <span className="text-sm text-white">Sfide di gruppo con premi</span>
        </motion.div>
      </div>
      <Button asChild variant="secondary" size="sm" className="mt-4 w-full bg-violet-500/20 hover:bg-violet-500/30 text-white border-violet-400/40">
        <Link to="/materials" className="flex items-center justify-center gap-2">
          Scopri i materiali
          <ArrowRight className="h-4 w-4" />
        </Link>
      </Button>
    </PostCarouselSlide>
  );

  return (
    <CarouselPost
      slides={[themeIntroSlide, learningSlide, objectivesSlide, previewSlide]}
      timestamp={`Tema di ${monthName}`}
      caption={
        <p className="text-sm text-foreground">
          <span className="font-semibold">{currentTheme.title}</span>{" "}
          <span className="text-muted-foreground">Scopri il percorso formativo di questo mese 🎓</span>
        </p>
      }
    />
  );
};

export default MonthlyThemeCarousel;
