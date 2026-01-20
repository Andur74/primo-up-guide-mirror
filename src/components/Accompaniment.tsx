import { Heart, Users, Route } from "lucide-react";
import { motion } from "framer-motion";

const Accompaniment = () => {
  return (
    <section className="py-20 md:py-28 bg-background">
      <div className="container mx-auto px-4">
        <motion.div 
          className="max-w-3xl mx-auto text-center"
          initial={{ opacity: 0, y: 40 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-100px" }}
          transition={{ duration: 0.6 }}
        >
          <motion.div 
            className="inline-flex items-center justify-center gap-6 mb-8"
            initial={{ opacity: 0, scale: 0.8 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5, delay: 0.2 }}
          >
            <div className="p-3 rounded-full bg-primary/10">
              <Heart className="h-6 w-6 text-primary" />
            </div>
            <div className="p-3 rounded-full bg-secondary/10">
              <Users className="h-6 w-6 text-secondary" />
            </div>
            <div className="p-3 rounded-full bg-accent/10">
              <Route className="h-6 w-6 text-accent" />
            </div>
          </motion.div>
          
          <h2 className="text-2xl md:text-4xl font-bold text-foreground mb-6">
            Un passaggio guidato,{" "}
            <span className="text-primary">insieme a voi</span>
          </h2>
          
          <p className="text-lg text-muted-foreground leading-relaxed mb-6">
            Il passaggio a Primo Up sarà accompagnato passo dopo passo: 
            con formazione dedicata, tutor presenti e tutto il tempo necessario per familiarizzare.
          </p>
          
          <p className="text-base text-muted-foreground/80">
            Prima di guardare le date e le istruzioni operative, 
            vogliamo che sappiate una cosa: <strong className="text-foreground">siamo qui con voi</strong>.
          </p>
        </motion.div>
      </div>
    </section>
  );
};

export default Accompaniment;
