import { motion } from "framer-motion";
import { useClinicsData } from "@/hooks/useClinicsData";

const HomeHero = () => {
  const { clinics } = useClinicsData();
  const migratingCount = clinics.length;

  return (
    <section className="px-4 py-6 bg-gradient-to-b from-primary/5 to-transparent">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="text-center space-y-4"
      >
        {/* Badge cliniche */}
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.2 }}
        >
          <span className="inline-flex items-center gap-2 px-4 py-1.5 bg-primary/10 rounded-full text-sm font-medium text-primary">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-primary"></span>
            </span>
            {migratingCount} cliniche in migrazione
          </span>
        </motion.div>

        {/* Titolo principale */}
        <motion.h1
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="text-2xl font-bold text-foreground leading-tight"
        >
          Un unico strumento.
          <br />
          <span className="text-primary">Una visione condivisa.</span>
        </motion.h1>

        {/* Sottotitolo */}
        <motion.p
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="text-muted-foreground text-sm leading-relaxed max-w-sm mx-auto"
        >
          Primo Up è l'evoluzione che rende il lavoro quotidiano più chiaro, 
          più strutturato e più sicuro. <strong className="text-foreground">Senza perdere la tua identità.</strong>
        </motion.p>
      </motion.div>
    </section>
  );
};

export default HomeHero;
