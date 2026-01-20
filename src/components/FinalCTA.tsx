import { Button } from "@/components/ui/button";
import { ArrowUp, Sparkles } from "lucide-react";
import { motion } from "framer-motion";

const FinalCTA = () => {
  const scrollToMigration = () => {
    document.getElementById('migrazione')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <section className="py-20 md:py-28 gradient-primary text-primary-foreground relative overflow-hidden">
      {/* Animated background elements */}
      <div className="absolute inset-0 overflow-hidden">
        <motion.div 
          className="absolute -top-20 -left-20 w-64 h-64 bg-white/5 rounded-full blur-3xl"
          animate={{ scale: [1, 1.2, 1], rotate: [0, 90, 0] }}
          transition={{ duration: 10, repeat: Infinity, ease: "easeInOut" }}
        />
        <motion.div 
          className="absolute -bottom-20 -right-20 w-80 h-80 bg-white/5 rounded-full blur-3xl"
          animate={{ scale: [1.2, 1, 1.2], rotate: [90, 0, 90] }}
          transition={{ duration: 12, repeat: Infinity, ease: "easeInOut" }}
        />
      </div>
      
      <div className="container mx-auto px-4 text-center relative z-10">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-100px" }}
          transition={{ duration: 0.6 }}
        >
          <motion.div
            initial={{ scale: 0 }}
            whileInView={{ scale: 1 }}
            viewport={{ once: true }}
            transition={{ type: "spring", delay: 0.2 }}
            className="inline-flex items-center gap-2 mb-6"
          >
            <Sparkles className="h-6 w-6 text-accent" />
          </motion.div>
          
          <h2 className="text-3xl md:text-4xl font-display mb-4">
            Pronti a fare il prossimo passo?
          </h2>
          <p className="text-primary-foreground/80 max-w-xl mx-auto mb-8">
            Ora sai cosa aspettarti. Il cambiamento è guidato, accompagnato 
            e pensato per lavorare meglio.
          </p>
          
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 0.4, delay: 0.2 }}
          >
            <Button 
              size="lg"
              onClick={scrollToMigration}
              className="text-lg px-8 py-6 rounded-full bg-white text-primary hover:bg-white/90 shadow-xl hover:shadow-2xl transition-all duration-300 group"
            >
              Seleziona la tua clinica
              <ArrowUp className="ml-2 h-5 w-5 group-hover:-translate-y-1 transition-transform" />
            </Button>
          </motion.div>
          
          <motion.p 
            className="mt-6 text-sm text-primary-foreground/60"
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
            transition={{ delay: 0.4 }}
          >
            Insieme, un passo alla volta.
          </motion.p>
        </motion.div>
      </div>
    </section>
  );
};

export default FinalCTA;
