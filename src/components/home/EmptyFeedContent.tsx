import { motion } from "framer-motion";
import { Target, Video, Sparkles, Heart, Users, TrendingUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import logoEgolessSales from "@/assets/logo-egoless-sales.jpeg";

interface EmptyFeedContentProps {
  onAddVideo?: () => void;
}

const tags = [
  "Formazione commerciale",
  "Role Play mensili", 
  "KPI misurabili"
];

const suggestions = [
  { icon: Users, text: "Momenti del team" },
  { icon: Heart, text: "Successi commerciali" },
  { icon: Sparkles, text: "Best practices" },
];

const EmptyFeedContent = ({ onAddVideo }: EmptyFeedContentProps) => {
  return (
    <div className="px-4 py-6 space-y-6">
      {/* Sezione Obiettivi */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-gradient-to-br from-primary/5 via-accent/10 to-transparent rounded-2xl p-5 border border-primary/10"
      >
        <div className="flex items-center gap-3 mb-4">
          <div className="p-2 rounded-xl bg-primary/10">
            <Target className="h-5 w-5 text-primary" />
          </div>
          <h3 className="font-semibold text-foreground">
            I tuoi obiettivi Egoless
          </h3>
        </div>
        
        <p className="text-muted-foreground text-sm leading-relaxed mb-4">
          Il programma <strong className="text-foreground">Egoless for Sales</strong> ti aiuta a migliorare 
          le tue <strong className="text-foreground">performance commerciali</strong> con formazione 
          pratica e role play mensili.
        </p>

        <div className="grid grid-cols-2 gap-3 mb-4">
          <div className="flex items-center gap-2 p-3 bg-primary/10 rounded-lg">
            <Target className="h-4 w-4 text-primary" />
            <div>
              <p className="text-xs text-muted-foreground">Obiettivo</p>
              <p className="text-sm font-medium text-foreground">Ticket Medio ↑</p>
            </div>
          </div>
          <div className="flex items-center gap-2 p-3 bg-accent/10 rounded-lg">
            <TrendingUp className="h-4 w-4 text-accent" />
            <div>
              <p className="text-xs text-muted-foreground">Obiettivo</p>
              <p className="text-sm font-medium text-foreground">Accettazione PV ↑</p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {tags.map((tag, index) => (
            <motion.span
              key={tag}
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.2 + index * 0.1 }}
              className="px-3 py-1 bg-background/80 rounded-full text-xs font-medium text-muted-foreground border border-border"
            >
              {tag}
            </motion.span>
          ))}
        </div>
      </motion.div>

      {/* Logo Egoless */}
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ delay: 0.3 }}
        className="flex justify-center py-4"
      >
        <img 
          src={logoEgolessSales} 
          alt="Egoless for Sales" 
          className="h-20 object-contain"
        />
      </motion.div>

      {/* CTA per creare contenuti */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
        className="bg-card rounded-2xl p-5 border border-border text-center space-y-4"
      >
        <div className="space-y-2">
          <h3 className="font-semibold text-foreground text-lg">
            Condividi la tua esperienza!
          </h3>
          <p className="text-muted-foreground text-sm">
            Racconta i tuoi successi commerciali e le best practices
          </p>
        </div>

        <Button 
          onClick={onAddVideo}
          className="w-full gap-2"
          size="lg"
        >
          <Video className="h-5 w-5" />
          Aggiungi il primo video
        </Button>

        <div className="pt-2">
          <p className="text-xs text-muted-foreground mb-2">Puoi condividere:</p>
          <div className="flex justify-center gap-3">
            {suggestions.map((item, index) => (
              <motion.div
                key={item.text}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.5 + index * 0.1 }}
                className="flex items-center gap-1.5 text-xs text-muted-foreground"
              >
                <item.icon className="h-3.5 w-3.5 text-primary/60" />
                <span>{item.text}</span>
              </motion.div>
            ))}
          </div>
        </div>
      </motion.div>
    </div>
  );
};

export default EmptyFeedContent;
