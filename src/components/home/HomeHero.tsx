import { motion } from "framer-motion";
import { Target, TrendingUp } from "lucide-react";

const HomeHero = () => {
  return (
    <section className="px-4 py-6 bg-gradient-to-b from-primary/5 to-transparent">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="text-center space-y-4"
      >
        {/* Badge programma */}
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.2 }}
        >
          <span className="inline-flex items-center gap-2 px-4 py-1.5 bg-accent/10 rounded-full text-sm font-medium text-accent">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-accent opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-accent"></span>
            </span>
            Programma Formativo 2026
          </span>
        </motion.div>

        {/* Titolo principale */}
        <motion.h1
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="text-2xl font-bold text-foreground leading-tight"
        >
          Migliora le tue
          <br />
          <span className="text-primary">performance commerciali.</span>
        </motion.h1>

        {/* Sottotitolo */}
        <motion.p
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="text-muted-foreground text-sm leading-relaxed max-w-sm mx-auto"
        >
          Egoless for Sales è il percorso formativo che ti aiuta ad aumentare il 
          <strong className="text-foreground"> Ticket Medio</strong> e il tasso di 
          <strong className="text-foreground"> Accettazione PV</strong>.
        </motion.p>

        {/* KPI badges */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="flex justify-center gap-3 pt-2"
        >
          <div className="flex items-center gap-2 px-3 py-2 bg-primary/10 rounded-lg">
            <Target className="h-4 w-4 text-primary" />
            <span className="text-xs font-medium text-primary">Ticket Medio</span>
          </div>
          <div className="flex items-center gap-2 px-3 py-2 bg-accent/10 rounded-lg">
            <TrendingUp className="h-4 w-4 text-accent" />
            <span className="text-xs font-medium text-accent">Accettazione PV</span>
          </div>
        </motion.div>
      </motion.div>
    </section>
  );
};

export default HomeHero;
