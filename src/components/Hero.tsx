import { ArrowDown } from "lucide-react";
import { motion } from "framer-motion";
import { useState, useEffect } from "react";
import StoriesPreview from "./stories/StoriesPreview";

const Hero = () => {
  const [clinicCount, setClinicCount] = useState(0);
  const targetCount = 36; // Number of clinics migrating

  useEffect(() => {
    const duration = 2000;
    const steps = 30;
    const increment = targetCount / steps;
    let current = 0;
    
    const timer = setInterval(() => {
      current += increment;
      if (current >= targetCount) {
        setClinicCount(targetCount);
        clearInterval(timer);
      } else {
        setClinicCount(Math.floor(current));
      }
    }, duration / steps);

    return () => clearInterval(timer);
  }, []);

  return (
    <section className="relative min-h-[90vh] flex flex-col justify-center overflow-hidden">
      {/* Animated gradient background */}
      <div className="absolute inset-0 animated-gradient" />
      
      {/* Decorative blobs */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <motion.div 
          className="absolute -top-40 -right-40 w-96 h-96 bg-primary/10 rounded-full blur-3xl"
          animate={{ 
            scale: [1, 1.2, 1],
            x: [0, 30, 0],
            y: [0, -20, 0]
          }}
          transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }}
        />
        <motion.div 
          className="absolute -bottom-40 -left-40 w-[500px] h-[500px] bg-secondary/10 rounded-full blur-3xl"
          animate={{ 
            scale: [1, 0.9, 1],
            x: [0, -20, 0],
            y: [0, 30, 0]
          }}
          transition={{ duration: 10, repeat: Infinity, ease: "easeInOut" }}
        />
        <motion.div 
          className="absolute top-1/3 right-1/4 w-64 h-64 bg-accent/5 rounded-full blur-2xl"
          animate={{ 
            scale: [1, 1.3, 1],
          }}
          transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
        />
      </div>

      {/* Dot pattern overlay */}
      <div className="absolute inset-0 pattern-dots opacity-50" />
      
      {/* Stories integrated in hero */}
      <div className="relative z-10 pt-4">
        <StoriesPreview />
      </div>
      
      <div className="container mx-auto px-4 text-center relative z-10 flex-1 flex flex-col justify-center py-8">
        <div className="max-w-4xl mx-auto">
          {/* Clinic counter badge */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="inline-flex items-center gap-2 px-4 py-2 bg-primary/10 backdrop-blur-sm rounded-full mb-6 border border-primary/20"
          >
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-success opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-success"></span>
            </span>
            <span className="text-sm font-medium text-foreground">
              Già <span className="text-primary font-bold">{clinicCount}</span> cliniche in migrazione
            </span>
          </motion.div>

          <motion.h1 
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.1 }}
            className="text-4xl md:text-5xl lg:text-6xl font-display text-foreground leading-tight mb-6"
          >
            Un unico strumento.{" "}
            <span className="text-primary">Una visione condivisa.</span>{" "}
            <br className="hidden md:block" />
            Mantenendo la tua identità.
          </motion.h1>
          
          <motion.p 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
            className="text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto mb-4"
          >
            Primo Up è l'evoluzione che rende il lavoro quotidiano più chiaro, più strutturabile e più sicuro.
          </motion.p>
          
          <motion.p 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.6, delay: 0.3 }}
            className="text-base text-muted-foreground/80 max-w-xl mx-auto"
          >
            Scopri cosa significa per la tua clinica.
          </motion.p>
        </div>
      </div>
      
      {/* Scroll indicator */}
      <motion.div 
        className="absolute bottom-8 left-1/2 -translate-x-1/2"
        animate={{ y: [0, 8, 0] }}
        transition={{ duration: 1.5, repeat: Infinity, ease: "easeInOut" }}
      >
        <ArrowDown className="h-6 w-6 text-muted-foreground/50" />
      </motion.div>
    </section>
  );
};

export default Hero;
