import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Link } from "react-router-dom";
import { Fingerprint, GraduationCap, Users, HeartHandshake, Shield, Sparkles, HelpCircle, BookOpen, Smartphone, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useIsMobile } from "@/hooks/use-mobile";

const IdentitySection = () => {
  const tags = ["Processi personalizzati", "Flessibilità operativa", "Identità preservata"];

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="mx-4 my-4 p-5 rounded-2xl bg-gradient-to-br from-primary to-primary/80 text-primary-foreground"
    >
      <div className="flex items-center gap-3 mb-3">
        <div className="p-2 rounded-xl bg-white/20">
          <Fingerprint className="h-5 w-5" />
        </div>
        <h3 className="font-semibold">Stessa piattaforma, identità diverse</h3>
      </div>
      
      <p className="text-sm text-primary-foreground/90 leading-relaxed mb-4">
        Entrare in Primo Up significa crescere insieme, <strong>nel rispetto delle specificità di ogni clinica</strong> Denti e Salute.
      </p>

      <div className="flex flex-wrap gap-2">
        {tags.map((tag) => (
          <span
            key={tag}
            className="px-3 py-1 bg-white/20 rounded-full text-xs font-medium backdrop-blur-sm"
          >
            {tag}
          </span>
        ))}
      </div>
    </motion.div>
  );
};

const SupportSection = () => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.1 }}
      className="mx-4 my-4 p-5 rounded-2xl bg-card border border-border"
    >
      <div className="flex items-center gap-3 mb-4">
        <div className="p-2 rounded-xl bg-success/10">
          <HeartHandshake className="h-5 w-5 text-success" />
        </div>
        <h3 className="font-semibold text-foreground">Sempre al tuo fianco</h3>
      </div>

      <div className="space-y-3">
        <div className="flex items-start gap-3">
          <div className="p-1.5 rounded-lg bg-primary/10 shrink-0">
            <GraduationCap className="h-4 w-4 text-primary" />
          </div>
          <div>
            <p className="text-sm font-medium text-foreground">Formazione dedicata</p>
            <p className="text-xs text-muted-foreground">Ogni clinica riceverà formazione specifica prima della migrazione</p>
          </div>
        </div>

        <div className="flex items-start gap-3">
          <div className="p-1.5 rounded-lg bg-secondary/10 shrink-0">
            <Users className="h-4 w-4 text-secondary" />
          </div>
          <div>
            <p className="text-sm font-medium text-foreground">Tutor dedicati</p>
            <p className="text-xs text-muted-foreground">Professionisti formati per affiancarvi e rispondere a ogni domanda</p>
          </div>
        </div>

        <div className="flex items-start gap-3">
          <div className="p-1.5 rounded-lg bg-accent/10 shrink-0">
            <Shield className="h-4 w-4 text-accent" />
          </div>
          <div>
            <p className="text-sm font-medium text-foreground">Supporto continuo</p>
            <p className="text-xs text-muted-foreground">Affiancamento, spazio per domande, assistenza sempre disponibile</p>
          </div>
        </div>
      </div>
    </motion.div>
  );
};

const ReassuranceSection = () => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.2 }}
      className="mx-4 my-4 p-5 rounded-2xl bg-gradient-to-br from-muted/50 to-muted/30 border border-border"
    >
      <div className="flex items-center gap-3 mb-3">
        <div className="p-2 rounded-xl bg-primary/10">
          <Sparkles className="h-5 w-5 text-primary" />
        </div>
        <h3 className="font-semibold text-foreground">Perché questo cambiamento?</h3>
      </div>
      
      <p className="text-sm text-muted-foreground leading-relaxed mb-3">
        Primo Up nasce dall'esperienza reale di Primo Caredent ed è progettato per sostenere 
        il ruolo di <strong className="text-foreground">tutto lo staff</strong> nella gestione quotidiana.
      </p>

      <div className="p-3 bg-background/80 rounded-xl border border-border/50">
        <p className="text-sm text-foreground leading-relaxed">
          <strong>Un percorso di integrazione</strong> pensato per 
          valorizzare l'identità di Denti e Salute con strumenti più moderni e affidabili.
        </p>
      </div>
    </motion.div>
  );
};

const QuickLinksSection = () => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.3 }}
      className="mx-4 my-4"
    >
      <div className="flex flex-col sm:flex-row gap-3">
        <Button
          asChild
          variant="outline"
          className="flex-1 h-auto py-4 px-5 rounded-xl border-2 border-primary/20 hover:border-primary hover:bg-primary/5"
        >
          <Link to="/guide" className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-primary/10">
              <BookOpen className="h-5 w-5 text-primary" />
            </div>
            <div className="text-left">
              <p className="font-semibold text-foreground">Tutorial e Guide</p>
              <p className="text-xs text-muted-foreground">Impara a usare Primo Up</p>
            </div>
          </Link>
        </Button>

        <Button
          asChild
          variant="outline"
          className="flex-1 h-auto py-4 px-5 rounded-xl border-2 border-secondary/20 hover:border-secondary hover:bg-secondary/5"
        >
          <Link to="/faq" className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-secondary/10">
              <HelpCircle className="h-5 w-5 text-secondary" />
            </div>
            <div className="text-left">
              <p className="font-semibold text-foreground">Hai domande?</p>
              <p className="text-xs text-muted-foreground">Consulta le FAQ</p>
            </div>
          </Link>
        </Button>
      </div>
    </motion.div>
  );
};

const InstallPromptSection = () => {
  const isMobile = useIsMobile();
  const [isDismissed, setIsDismissed] = useState(false);
  const [isInstalled, setIsInstalled] = useState(false);

  useEffect(() => {
    // Check if already dismissed
    const dismissed = localStorage.getItem("installPromptDismissed");
    if (dismissed) setIsDismissed(true);

    // Check if app is already installed (PWA)
    if (window.matchMedia("(display-mode: standalone)").matches) {
      setIsInstalled(true);
    }
  }, []);

  const handleDismiss = () => {
    localStorage.setItem("installPromptDismissed", "true");
    setIsDismissed(true);
  };

  // Only show on mobile, when not installed, and not dismissed
  if (!isMobile || isInstalled || isDismissed) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -10 }}
        transition={{ delay: 0.4 }}
        className="mx-4 my-4"
      >
        <div className="relative p-4 rounded-xl bg-gradient-to-r from-primary/10 via-secondary/10 to-accent/10 border border-border">
          <button
            onClick={handleDismiss}
            className="absolute top-2 right-2 p-1.5 rounded-full hover:bg-muted transition-colors"
            aria-label="Chiudi"
          >
            <X className="h-4 w-4 text-muted-foreground" />
          </button>
          
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-primary/20 shrink-0">
              <Smartphone className="h-5 w-5 text-primary" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-semibold text-foreground text-sm">Accesso più veloce?</p>
              <p className="text-xs text-muted-foreground">Aggiungi Primo Up alla tua home</p>
            </div>
            <Button
              asChild
              size="sm"
              className="shrink-0"
            >
              <Link to="/install">Scopri come</Link>
            </Button>
          </div>
        </div>
      </motion.div>
    </AnimatePresence>
  );
};

const ContentSections = () => {
  return (
    <div className="pb-4">
      <IdentitySection />
      <SupportSection />
      <ReassuranceSection />
      <QuickLinksSection />
      <InstallPromptSection />
    </div>
  );
};

export default ContentSections;
