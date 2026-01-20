import { Link } from "react-router-dom";
import { 
  Rocket, Shield, BarChart3, Fingerprint, 
  Users, GraduationCap, HelpCircle, Download,
  ArrowRight, MapPin, CheckCircle2, Clock,
  Sparkles, BookOpen, Bell, Building, Calendar,
  MessageCircle, Lightbulb
} from "lucide-react";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import CarouselPost from "./CarouselPost";
import AcademyPost from "./AcademyPost";
import PostCarouselSlide from "./PostCarouselSlide";
import DynamicPost from "./DynamicPost";
import ActivationStatusBanner from "./ActivationStatusBanner";
import { useClinicsData } from "@/hooks/useClinicsData";
import { useIsMobile } from "@/hooks/use-mobile";
import { usePosts } from "@/hooks/usePosts";
import {
  LightbulbIllustration,
  GraduationIllustration,
  ClinicIllustration,
  BellIllustration,
  SupportIllustration,
  RocketIllustration,
  WelcomeIllustration,
  BenefitsIllustration,
  TimelineIllustration,
  IdentityIllustration,
} from "./PostIllustrations";

const HomeFeed = () => {
  const { clinics } = useClinicsData();
  const migratingCount = clinics.length;
  const isMobile = useIsMobile();
  const { posts, isLoading: postsLoading } = usePosts();

  // ===== NUOVO: Guida alle Funzionalità dell'App =====
  
  // Slide 1: Benvenuto e Intro App
  const appIntroSlide = (
    <PostCarouselSlide
      illustration={<LightbulbIllustration />}
      title="Scopri cosa puoi fare 💡"
      bgGradient="from-yellow-600/40 via-amber-700/30 to-slate-900"
      decorativeVariant="yellow"
      darkTheme={true}
    >
      <p className="text-sm md:text-base text-slate-300 mb-3">
        <span className="font-medium text-white">Questa App</span> è il tuo hub completo per la migrazione. Ecco tutte le funzionalità a tua disposizione!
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

  // Slide NUOVO: Area di Prova (evidenza importante)
  const testAreaSlide = (
    <PostCarouselSlide
      icon={Rocket}
      iconBgClass="bg-pink-500/25"
      iconColorClass="text-pink-400"
      title="Area di Prova 🎯"
      bgGradient="from-pink-600/40 via-rose-700/30 to-slate-900"
      decorativeVariant="primary"
      darkTheme={true}
    >
      <motion.div 
        className="p-4 bg-white/10 rounded-xl border border-pink-400/30 mb-3"
        animate={{ scale: [1, 1.01, 1] }}
        transition={{ duration: 3, repeat: Infinity }}
      >
        <p className="text-sm md:text-base text-white font-medium mb-2">
          🚀 L'area di prova è pronta!
        </p>
        <p className="text-sm text-slate-300">
          Controlla lo <span className="text-pink-300 font-semibold">stato di attivazione in Home</span> e inizia subito a esercitarti con l'aiuto dei <span className="text-pink-300 font-semibold">tutorial</span>!
        </p>
      </motion.div>
      <div className="space-y-2">
        <div className="flex items-center gap-2 text-sm text-slate-300">
          <CheckCircle2 className="h-4 w-4 text-pink-400" />
          <span>Testa tutte le funzionalità dei tutorial</span>
        </div>
        <div className="flex items-center gap-2 text-sm text-slate-300">
          <CheckCircle2 className="h-4 w-4 text-pink-400" />
          <span>Fai tutte le prove che vuoi</span>
        </div>
        <div className="flex items-center gap-2 text-sm text-slate-300">
          <CheckCircle2 className="h-4 w-4 text-pink-400" />
          <span>Arriva preparato al Go-Live</span>
        </div>
      </div>
    </PostCarouselSlide>
  );

  // Slide 2: Corsi e Tutorial
  const appCoursesSlide = (
    <PostCarouselSlide
      illustration={<GraduationIllustration />}
      title="Formazione Completa"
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
          <span className="text-sm md:text-base text-white">Corsi interattivi step-by-step</span>
        </motion.div>
        <motion.div 
          className="flex items-center gap-3"
          whileHover={{ x: 5 }}
          transition={{ type: "spring", stiffness: 300 }}
        >
          <div className="w-7 h-7 md:w-8 md:h-8 rounded-lg bg-violet-500/25 flex items-center justify-center flex-shrink-0 border border-violet-400/40">
            <GraduationCap className="h-3.5 w-3.5 md:h-4 md:w-4 text-violet-400" />
          </div>
          <span className="text-sm md:text-base text-white">Video tutorial pratici</span>
        </motion.div>
        <motion.div 
          className="flex items-center gap-3"
          whileHover={{ x: 5 }}
          transition={{ type: "spring", stiffness: 300 }}
        >
          <div className="w-7 h-7 md:w-8 md:h-8 rounded-lg bg-violet-500/25 flex items-center justify-center flex-shrink-0 border border-violet-400/40">
            <CheckCircle2 className="h-3.5 w-3.5 md:h-4 md:w-4 text-violet-400" />
          </div>
          <span className="text-sm md:text-base text-white">Guide sempre accessibili</span>
        </motion.div>
      </div>
      <Button asChild variant="secondary" size="sm" className="mt-4 w-full group bg-white/10 hover:bg-white/20 text-white border-white/20">
        <Link to="/guide" className="flex items-center justify-center gap-2">
          Vai ai corsi
          <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
        </Link>
      </Button>
    </PostCarouselSlide>
  );

  // Slide 3: La tua Clinica
  const appClinicSlide = (
    <PostCarouselSlide
      illustration={<ClinicIllustration />}
      title="La Tua Clinica"
      bgGradient="from-blue-600/40 via-cyan-700/30 to-slate-900"
      decorativeVariant="blue"
      darkTheme={true}
    >
      <div className="space-y-2.5 md:space-y-3 stagger-animation">
        <motion.div 
          className="flex items-center gap-3"
          whileHover={{ x: 5 }}
          transition={{ type: "spring", stiffness: 300 }}
        >
          <div className="w-7 h-7 md:w-8 md:h-8 rounded-lg bg-blue-500/25 flex items-center justify-center flex-shrink-0 border border-blue-400/40">
            <Clock className="h-3.5 w-3.5 md:h-4 md:w-4 text-blue-400" />
          </div>
          <span className="text-sm md:text-base text-white">Countdown alla migrazione</span>
        </motion.div>
        <motion.div 
          className="flex items-center gap-3"
          whileHover={{ x: 5 }}
          transition={{ type: "spring", stiffness: 300 }}
        >
          <div className="w-7 h-7 md:w-8 md:h-8 rounded-lg bg-blue-500/25 flex items-center justify-center flex-shrink-0 border border-blue-400/40">
            <Calendar className="h-3.5 w-3.5 md:h-4 md:w-4 text-blue-400" />
          </div>
          <span className="text-sm md:text-base text-white">Cerca le tue sessioni formative</span>
        </motion.div>
        <motion.div 
          className="flex items-center gap-3"
          whileHover={{ x: 5 }}
          transition={{ type: "spring", stiffness: 300 }}
        >
          <div className="w-7 h-7 md:w-8 md:h-8 rounded-lg bg-blue-500/25 flex items-center justify-center flex-shrink-0 border border-blue-400/40">
            <CheckCircle2 className="h-3.5 w-3.5 md:h-4 md:w-4 text-blue-400" />
          </div>
          <span className="text-sm md:text-base text-white">Istruzioni pre-migrazione</span>
        </motion.div>
      </div>
      <Button asChild variant="secondary" size="sm" className="mt-4 w-full group bg-white/10 hover:bg-white/20 text-white border-white/20">
        <Link to="/my-clinic" className="flex items-center justify-center gap-2">
          Seleziona clinica
          <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
        </Link>
      </Button>
    </PostCarouselSlide>
  );

  // Slide 4: Remind e Notifiche
  const appRemindersSlide = (
    <PostCarouselSlide
      illustration={<BellIllustration />}
      title="Remind & Notifiche"
      bgGradient="from-orange-600/40 via-amber-700/30 to-slate-900"
      decorativeVariant="orange"
      darkTheme={true}
    >
      <p className="text-sm md:text-base text-slate-300 mb-3">
        Non perdere mai un appuntamento importante!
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
          <span className="text-sm md:text-base text-white">Remind sessioni formative</span>
        </motion.div>
        <motion.div 
          className="flex items-center gap-3"
          whileHover={{ x: 5 }}
          transition={{ type: "spring", stiffness: 300 }}
        >
          <div className="w-7 h-7 md:w-8 md:h-8 rounded-lg bg-orange-500/25 flex items-center justify-center flex-shrink-0 border border-orange-400/40">
            <Bell className="h-3.5 w-3.5 md:h-4 md:w-4 text-orange-400" />
          </div>
          <span className="text-sm md:text-base text-white">Remind data migrazione</span>
        </motion.div>
      </div>
    </PostCarouselSlide>
  );

  // Slide 5: Supporto e FAQ
  const appSupportSlide = (
    <PostCarouselSlide
      illustration={<SupportIllustration />}
      title="Supporto & FAQ"
      bgGradient="from-sky-600/40 via-blue-700/30 to-slate-900"
      decorativeVariant="sky"
      darkTheme={true}
    >
      <p className="text-sm md:text-base text-slate-300 mb-3">
        Hai domande? Siamo qui per aiutarti.
      </p>
      <div className="space-y-2.5 md:space-y-3 stagger-animation">
        <motion.div 
          className="flex items-center gap-3"
          whileHover={{ x: 5 }}
          transition={{ type: "spring", stiffness: 300 }}
        >
          <div className="w-7 h-7 md:w-8 md:h-8 rounded-lg bg-sky-500/25 flex items-center justify-center flex-shrink-0 border border-sky-400/40">
            <HelpCircle className="h-3.5 w-3.5 md:h-4 md:w-4 text-sky-400" />
          </div>
          <span className="text-sm md:text-base text-white">FAQ sulla migrazione</span>
        </motion.div>
        <motion.div 
          className="flex items-center gap-3"
          whileHover={{ x: 5 }}
          transition={{ type: "spring", stiffness: 300 }}
        >
          <div className="w-7 h-7 md:w-8 md:h-8 rounded-lg bg-sky-500/25 flex items-center justify-center flex-shrink-0 border border-sky-400/40">
            <MessageCircle className="h-3.5 w-3.5 md:h-4 md:w-4 text-sky-400" />
          </div>
          <span className="text-sm md:text-base text-white">Contatta il team di supporto</span>
        </motion.div>
      </div>
      <Button asChild variant="secondary" size="sm" className="mt-4 w-full group bg-white/10 hover:bg-white/20 text-white border-white/20">
        <Link to="/support" className="flex items-center justify-center gap-2">
          Vai al supporto
          <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
        </Link>
      </Button>
    </PostCarouselSlide>
  );

  // Slide 6: CTA Inizia
  const appStartSlide = (
    <PostCarouselSlide
      illustration={<RocketIllustration />}
      title="Inizia Subito! 🚀"
      bgGradient="from-emerald-600/40 via-green-700/30 to-slate-900"
      decorativeVariant="emerald"
      darkTheme={true}
    >
      <p className="text-sm md:text-base text-slate-300 mb-3">
        Seleziona la tua clinica per personalizzare l'esperienza e accedere a tutte le informazioni specifiche.
      </p>
      <motion.div
        whileHover={{ scale: 1.02 }}
        whileTap={{ scale: 0.98 }}
      >
        <Button asChild className="w-full bg-emerald-500 hover:bg-emerald-400 text-white">
          <Link to="/my-clinic" className="flex items-center justify-center gap-2">
            Seleziona la tua clinica
            <ArrowRight className="h-4 w-4" />
          </Link>
        </Button>
      </motion.div>
    </PostCarouselSlide>
  );

  // ===== Slides esistenti: Perché Primo Up =====

  // Slide 1: Benvenuto + Intro
  const welcomeSlide = (
    <PostCarouselSlide
      illustration={<WelcomeIllustration />}
      title="Benvenuto in Primo Up! 🚀"
      bgGradient="from-primary/40 via-violet-600/30 to-slate-900"
      decorativeVariant="primary"
      darkTheme={true}
    >
      <p className="text-sm md:text-base text-slate-300 mb-3">
        Un nuovo capitolo inizia. <span className="text-white font-medium">Primo Up</span> è il percorso di integrazione pensato per supportare il tuo lavoro quotidiano.
      </p>
      <motion.div 
        className="flex items-center gap-2 px-3 py-2 bg-primary/30 rounded-full w-fit border border-primary/40"
        animate={{ scale: [1, 1.02, 1] }}
        transition={{ duration: 2, repeat: Infinity }}
      >
        <MapPin className="h-4 w-4 md:h-5 md:w-5 text-primary-foreground" />
        <span className="text-sm md:text-base font-medium text-primary-foreground">
          {migratingCount} cliniche in migrazione
        </span>
      </motion.div>
    </PostCarouselSlide>
  );

  // Slide 2: Perché Primo Up + Benefici
  const benefitsSlide = (
    <PostCarouselSlide
      illustration={<BenefitsIllustration />}
      title="Perché Primo Up?"
      bgGradient="from-green-600/40 via-emerald-700/30 to-slate-900"
      decorativeVariant="green"
      darkTheme={true}
    >
      <div className="space-y-2.5 md:space-y-3 stagger-animation">
        <div className="flex items-center gap-3">
          <div className="w-7 h-7 md:w-8 md:h-8 rounded-lg bg-blue-500/25 flex items-center justify-center flex-shrink-0 border border-blue-400/40">
            <BarChart3 className="h-3.5 w-3.5 md:h-4 md:w-4 text-blue-400" />
          </div>
          <span className="text-sm md:text-base text-white">Controllo totale con dashboard real-time</span>
        </div>
        <div className="flex items-center gap-3">
          <div className="w-7 h-7 md:w-8 md:h-8 rounded-lg bg-purple-500/25 flex items-center justify-center flex-shrink-0 border border-purple-400/40">
            <Shield className="h-3.5 w-3.5 md:h-4 md:w-4 text-purple-400" />
          </div>
          <span className="text-sm md:text-base text-white">Sicurezza avanzata per i tuoi dati</span>
        </div>
        <div className="flex items-center gap-3">
          <div className="w-7 h-7 md:w-8 md:h-8 rounded-lg bg-orange-500/25 flex items-center justify-center flex-shrink-0 border border-orange-400/40">
            <Users className="h-3.5 w-3.5 md:h-4 md:w-4 text-orange-400" />
          </div>
          <span className="text-sm md:text-base text-white">Team dedicato e supporto continuo</span>
        </div>
        <div className="flex items-center gap-3">
          <div className="w-7 h-7 md:w-8 md:h-8 rounded-lg bg-rose-500/25 flex items-center justify-center flex-shrink-0 border border-rose-400/40">
            <GraduationCap className="h-3.5 w-3.5 md:h-4 md:w-4 text-rose-400" />
          </div>
          <span className="text-sm md:text-base text-white">Formazione dedicata con tutor personale</span>
        </div>
      </div>
    </PostCarouselSlide>
  );

  // Slide 3: Identità + Flessibilità
  const identitySlide = (
    <PostCarouselSlide
      illustration={<IdentityIllustration />}
      title="Stessa piattaforma, identità diverse"
      bgGradient="from-amber-600/40 via-orange-700/30 to-slate-900"
      decorativeVariant="amber"
      darkTheme={true}
    >
      <p className="text-sm md:text-base text-slate-300 mb-3">
        Cresciamo insieme, rispettando le specificità di ogni clinica.
      </p>
      <div className="flex flex-wrap gap-2">
        <motion.span 
          className="px-3 py-1.5 bg-amber-500/25 text-amber-300 rounded-full text-xs md:text-sm font-medium border border-amber-400/40"
          whileHover={{ scale: 1.05 }}
        >
          Processi personalizzati
        </motion.span>
        <motion.span 
          className="px-3 py-1.5 bg-amber-500/25 text-amber-300 rounded-full text-xs md:text-sm font-medium border border-amber-400/40"
          whileHover={{ scale: 1.05 }}
        >
          Flessibilità operativa
        </motion.span>
        <motion.span 
          className="px-3 py-1.5 bg-amber-500/25 text-amber-300 rounded-full text-xs md:text-sm font-medium border border-amber-400/40"
          whileHover={{ scale: 1.05 }}
        >
          Identità preservata
        </motion.span>
      </div>
    </PostCarouselSlide>
  );

  // Slide 4: Come funziona - Timeline
  const timelineSlide = (
    <PostCarouselSlide
      illustration={<TimelineIllustration />}
      title="Come funziona la migrazione?"
      bgGradient="from-cyan-600/40 via-blue-700/30 to-slate-900"
      decorativeVariant="cyan"
      darkTheme={true}
    >
      <div className="space-y-2.5 md:space-y-3 stagger-animation">
        {[
          "Formazione iniziale",
          "Migrazione dati assistita",
          "Go-live con supporto dedicato",
          "Affiancamento continuo post-migrazione"
        ].map((step, i) => (
          <motion.div 
            key={i}
            className="flex items-center gap-3"
            whileHover={{ x: 5 }}
            transition={{ type: "spring", stiffness: 300 }}
          >
            <div className="w-6 h-6 md:w-7 md:h-7 rounded-full bg-cyan-500 text-white text-xs md:text-sm flex items-center justify-center font-bold shadow-lg">{i + 1}</div>
            <span className="text-sm md:text-base text-white">{step}</span>
          </motion.div>
        ))}
      </div>
    </PostCarouselSlide>
  );

  // Slide 5: Supporto + CTA Clinica
  const clinicSlide = (
    <PostCarouselSlide
      icon={MapPin}
      iconBgClass="bg-emerald-500/25"
      iconColorClass="text-emerald-400"
      title="La tua clinica"
      bgGradient="from-emerald-600/40 via-emerald-700/30 to-slate-900"
      darkTheme={true}
    >
      <p className="text-sm md:text-base text-slate-300 mb-3">
        Seleziona la tua clinica per vedere il calendario formazione e le istruzioni specifiche.
      </p>
      <Button asChild className="w-full bg-emerald-500 hover:bg-emerald-400 text-white">
        <Link to="/my-clinic" className="flex items-center justify-center gap-2">
          Seleziona la tua clinica
          <ArrowRight className="h-4 w-4" />
        </Link>
      </Button>
    </PostCarouselSlide>
  );

  return (
    <div className="flex flex-col">
      {/* Banner Stato Utenza in evidenza */}
      <ActivationStatusBanner />
      
      {/* NUOVO: Post Guida alle Funzionalità dell'App */}
      <CarouselPost
        slides={[appIntroSlide, testAreaSlide, appCoursesSlide, appClinicSlide, appRemindersSlide, appSupportSlide, appStartSlide]}
        timestamp="In evidenza"
        caption={
          <p className="text-sm text-foreground">
            <span className="font-semibold">Primo Caredent Academy</span>{" "}
            <span className="text-muted-foreground">Scopri tutto quello che puoi fare con Primo Up! ✨</span>
          </p>
        }
      />

      {/* Dynamic Posts from Database */}
      {posts.map((post) => (
        <DynamicPost key={post.id} post={post} />
      ))}

      {/* Post 1: Carosello Primo Up - Tutto in uno */}
      <CarouselPost
        slides={[welcomeSlide, benefitsSlide, identitySlide, timelineSlide, clinicSlide]}
        timestamp="Oggi"
        caption={
          <p className="text-sm text-foreground">
            <span className="font-semibold">Primo Caredent Academy</span>{" "}
            <span className="text-muted-foreground">Scopri Primo Up e inizia il tuo percorso! 🚀</span>
          </p>
        }
      />

      {/* Post 3: Tutorial */}
      <AcademyPost timestamp="3 giorni fa">
        <div className="min-h-[260px] max-h-[300px] bg-gradient-to-br from-violet-500/10 via-violet-500/5 to-transparent p-4 flex flex-col">
          <div className="w-10 h-10 rounded-xl bg-violet-500/10 flex items-center justify-center mb-3">
            <GraduationCap className="h-5 w-5 text-violet-500" />
          </div>
          <h3 className="text-lg font-bold text-foreground mb-1">Tutorial e Guide</h3>
          <p className="text-xs text-muted-foreground mb-3">
            Video tutorial passo-passo per padroneggiare Primo Up.
          </p>
          <div className="flex-1 flex flex-col justify-end">
            <div className="space-y-1.5 mb-3">
              <div className="flex items-center gap-2 text-xs text-foreground">
                <CheckCircle2 className="h-3.5 w-3.5 text-violet-500" />
                <span>Introduzione alla piattaforma</span>
              </div>
              <div className="flex items-center gap-2 text-xs text-foreground">
                <CheckCircle2 className="h-3.5 w-3.5 text-violet-500" />
                <span>Gestione appuntamenti</span>
              </div>
              <div className="flex items-center gap-2 text-xs text-foreground">
                <CheckCircle2 className="h-3.5 w-3.5 text-violet-500" />
                <span>Fatturazione e pagamenti</span>
              </div>
            </div>
            <Button asChild variant="outline" size="sm" className="w-full">
              <Link to="/guide" className="flex items-center justify-center gap-2">
                Vai ai tutorial
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </Button>
          </div>
        </div>
        <div className="px-3 pt-1 pb-1">
          <p className="text-xs text-foreground">
            <span className="font-semibold">Primo Caredent Academy</span>{" "}
            <span className="text-muted-foreground">Impara al tuo ritmo 📚</span>
          </p>
        </div>
      </AcademyPost>

      {/* Post 4: FAQ */}
      <AcademyPost timestamp="4 giorni fa">
        <div className="min-h-[260px] max-h-[300px] bg-gradient-to-br from-sky-500/10 via-sky-500/5 to-transparent p-4 flex flex-col">
          <div className="w-10 h-10 rounded-xl bg-sky-500/10 flex items-center justify-center mb-3">
            <HelpCircle className="h-5 w-5 text-sky-500" />
          </div>
          <h3 className="text-lg font-bold text-foreground mb-1">Hai domande?</h3>
          <p className="text-xs text-muted-foreground mb-3">
            Risposte alle domande più frequenti sulla migrazione.
          </p>
          <div className="flex-1 flex flex-col justify-end">
            <div className="space-y-1.5 mb-3">
              <div className="p-2 bg-sky-500/5 rounded-lg">
                <p className="text-[10px] text-muted-foreground">Domanda frequente</p>
                <p className="text-xs text-foreground">Quanto dura la migrazione?</p>
              </div>
              <div className="p-2 bg-sky-500/5 rounded-lg">
                <p className="text-[10px] text-muted-foreground">Domanda frequente</p>
                <p className="text-xs text-foreground">I miei dati sono al sicuro?</p>
              </div>
            </div>
            <Button asChild variant="outline" size="sm" className="w-full">
              <Link to="/faq" className="flex items-center justify-center gap-2">
                Leggi le FAQ
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </Button>
          </div>
        </div>
        <div className="px-3 pt-1 pb-1">
          <p className="text-xs text-foreground">
            <span className="font-semibold">Primo Caredent Academy</span>{" "}
            <span className="text-muted-foreground">Siamo qui per rispondere 💬</span>
          </p>
        </div>
      </AcademyPost>

      {/* Post 5: Installa App (solo mobile) */}
      {isMobile && (
        <AcademyPost timestamp="5 giorni fa">
          <div className="min-h-[260px] max-h-[300px] bg-gradient-to-br from-teal-500/10 via-teal-500/5 to-transparent p-4 flex flex-col">
            <div className="w-10 h-10 rounded-xl bg-teal-500/10 flex items-center justify-center mb-3">
              <Download className="h-5 w-5 text-teal-500" />
            </div>
            <h3 className="text-lg font-bold text-foreground mb-1">Installa l'app</h3>
            <p className="text-xs text-muted-foreground mb-3">
              Aggiungi Primo Up alla tua home screen per un accesso rapido.
            </p>
            <div className="flex-1 flex flex-col justify-end">
              <div className="space-y-1.5 mb-3">
                <div className="flex items-center gap-2 text-xs text-foreground">
                  <CheckCircle2 className="h-3.5 w-3.5 text-teal-500" />
                  <span>Accesso con un tap</span>
                </div>
                <div className="flex items-center gap-2 text-xs text-foreground">
                  <CheckCircle2 className="h-3.5 w-3.5 text-teal-500" />
                  <span>Funziona offline</span>
                </div>
                <div className="flex items-center gap-2 text-xs text-foreground">
                  <CheckCircle2 className="h-3.5 w-3.5 text-teal-500" />
                  <span>Sempre aggiornata</span>
                </div>
              </div>
              <Button asChild size="sm" className="w-full">
                <Link to="/install" className="flex items-center justify-center gap-2">
                  Scopri come
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </Button>
            </div>
          </div>
          <div className="px-3 pt-1 pb-1">
            <p className="text-xs text-foreground">
              <span className="font-semibold">Primo Caredent Academy</span>{" "}
              <span className="text-muted-foreground">Sempre a portata di mano 📱</span>
            </p>
          </div>
        </AcademyPost>
      )}
    </div>
  );
};

export default HomeFeed;
