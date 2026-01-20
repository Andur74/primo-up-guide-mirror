import { motion } from "framer-motion";
import { Eye, Settings, Shield } from "lucide-react";
import { useRef } from "react";

const benefits = [
  {
    icon: Eye,
    title: "Più controllo",
    description: "Vedi tutto, in tempo reale. Ogni clinica, ogni dato, ogni giorno.",
    gradient: "from-blue-500/20 to-blue-600/10",
    iconBg: "bg-blue-500/20",
    iconColor: "text-blue-600",
  },
  {
    icon: Settings,
    title: "Più gestione",
    description: "Strumenti per organizzare il lavoro, ridurre errori e risparmiare tempo.",
    gradient: "from-emerald-500/20 to-emerald-600/10",
    iconBg: "bg-emerald-500/20",
    iconColor: "text-emerald-600",
  },
  {
    icon: Shield,
    title: "Più sicurezza",
    description: "Dati protetti, backup automatici e accessi controllati.",
    gradient: "from-purple-500/20 to-purple-600/10",
    iconBg: "bg-purple-500/20",
    iconColor: "text-purple-600",
  },
];

const WhyPrimoUpCards = () => {
  const scrollRef = useRef<HTMLDivElement>(null);

  return (
    <section className="py-4">
      <div className="px-4 mb-3">
        <h2 className="text-lg font-semibold text-foreground">Perché Primo Up?</h2>
      </div>
      
      <div
        ref={scrollRef}
        className="flex gap-3 overflow-x-auto px-4 pb-2 snap-x snap-mandatory scrollbar-hide"
        style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
      >
        {benefits.map((benefit, index) => (
          <motion.div
            key={index}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: index * 0.1 }}
            className={`
              flex-shrink-0 w-[260px] snap-center
              bg-gradient-to-br ${benefit.gradient}
              rounded-2xl p-4 border border-border/50
            `}
          >
            <div className={`p-2.5 rounded-xl ${benefit.iconBg} w-fit mb-3`}>
              <benefit.icon className={`h-5 w-5 ${benefit.iconColor}`} />
            </div>
            <h3 className="font-semibold text-foreground mb-1">
              {benefit.title}
            </h3>
            <p className="text-sm text-muted-foreground leading-relaxed">
              {benefit.description}
            </p>
          </motion.div>
        ))}
      </div>
    </section>
  );
};

export default WhyPrimoUpCards;
