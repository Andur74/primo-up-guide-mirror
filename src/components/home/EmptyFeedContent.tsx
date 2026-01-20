import { motion } from "framer-motion";
import { Fingerprint, Video, Sparkles, Heart, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import logoDesSrc from "@/assets/logo-des.png";

interface EmptyFeedContentProps {
  onAddVideo?: () => void;
}

const tags = [
  "Processi personalizzati",
  "Flessibilità operativa", 
  "Identità preservata"
];

const suggestions = [
  { icon: Users, text: "Momenti del team" },
  { icon: Heart, text: "Preparativi" },
  { icon: Sparkles, text: "Entusiasmo" },
];

const EmptyFeedContent = ({ onAddVideo }: EmptyFeedContentProps) => {
  return (
    <div className="px-4 py-6 space-y-6">
      {/* Sezione Identità */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-gradient-to-br from-primary/5 via-primary/10 to-transparent rounded-2xl p-5 border border-primary/10"
      >
        <div className="flex items-center gap-3 mb-4">
          <div className="p-2 rounded-xl bg-primary/10">
            <Fingerprint className="h-5 w-5 text-primary" />
          </div>
          <h3 className="font-semibold text-foreground">
            Stessa piattaforma, identità diverse
          </h3>
        </div>
        
        <p className="text-muted-foreground text-sm leading-relaxed mb-4">
          Entrare in Primo Up non significa diventare tutti uguali. 
          Il gestionale è <strong className="text-foreground">personalizzabile</strong> e 
          rispetta le <strong className="text-foreground">specificità di ogni clinica</strong> Denti e Salute.
        </p>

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

      {/* Logo DES */}
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ delay: 0.3 }}
        className="flex justify-center py-4"
      >
        <img 
          src={logoDesSrc} 
          alt="Denti e Salute" 
          className="h-16 object-contain opacity-60"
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
            Racconta come stai vivendo la migrazione nella tua clinica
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
