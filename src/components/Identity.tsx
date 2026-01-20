import { Fingerprint } from "lucide-react";
import { motion } from "framer-motion";
const Identity = () => {
  return <section className="py-16 md:py-24 gradient-primary">
      <div className="container mx-auto px-4">
        <motion.div className="max-w-3xl mx-auto text-center" initial={{
        opacity: 0,
        y: 40
      }} whileInView={{
        opacity: 1,
        y: 0
      }} viewport={{
        once: true,
        margin: "-100px"
      }} transition={{
        duration: 0.6
      }}>
          <div className="inline-flex p-4 rounded-full bg-white/20 mb-6">
            <Fingerprint className="h-10 w-10 text-primary-foreground" />
          </div>
          
          <h2 className="text-2xl md:text-4xl font-bold text-primary-foreground mb-6">
            Stessa piattaforma, identità diverse.
          </h2>
          
          <p className="text-lg text-primary-foreground/90 leading-relaxed">
            Entrare in Primo Up significa crescere insieme.{" "}
            <span className="text-primary-foreground font-medium"> ma nel rispetto delle specificità di ogni clinica Denti e Salute.</span>
          </p>
          
          <motion.div className="mt-10 flex flex-wrap justify-center gap-3" initial={{
          opacity: 0
        }} whileInView={{
          opacity: 1
        }} viewport={{
          once: true
        }} transition={{
          duration: 0.5,
          delay: 0.3
        }}>
            {["Processi personalizzati", "Flessibilità operativa", "Identità preservata"].map((tag, index) => <motion.span key={tag} className="px-4 py-2 bg-white/20 text-primary-foreground rounded-full text-sm font-medium backdrop-blur-sm" initial={{
            opacity: 0,
            scale: 0.8
          }} whileInView={{
            opacity: 1,
            scale: 1
          }} viewport={{
            once: true
          }} transition={{
            duration: 0.3,
            delay: 0.4 + index * 0.1
          }}>
                {tag}
              </motion.span>)}
          </motion.div>
        </motion.div>
      </div>
    </section>;
};
export default Identity;