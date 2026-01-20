import { motion } from "framer-motion";
import { Star, Trophy, Heart, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";

interface ContestBannerProps {
  variant: "mobile" | "sidebar";
  onParticipate?: () => void;
}

const ContestBanner = ({ variant, onParticipate }: ContestBannerProps) => {
  if (variant === "mobile") {
    return (
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="mx-4 mt-2 mb-4 relative overflow-hidden rounded-2xl"
      >
        {/* Animated gradient background */}
        <div className="absolute inset-0 bg-gradient-to-r from-amber-500 via-orange-500 to-pink-500 animate-gradient-shift" />
        
        {/* Glow effect */}
        <div className="absolute inset-0 bg-gradient-to-r from-yellow-400/30 via-orange-400/30 to-pink-400/30 blur-xl animate-pulse-glow" />
        
        {/* Content */}
        <div className="relative p-4 flex items-center gap-3">
          {/* Animated star badge */}
          <motion.div
            animate={{ 
              rotate: [0, 10, -10, 0],
              scale: [1, 1.1, 1]
            }}
            transition={{ 
              duration: 2,
              repeat: Infinity,
              ease: "easeInOut"
            }}
            className="flex-shrink-0 w-12 h-12 bg-white/20 backdrop-blur-sm rounded-full flex items-center justify-center border-2 border-white/40"
          >
            <Star className="w-6 h-6 text-white fill-white" />
          </motion.div>
          
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-1 mb-0.5">
              <Sparkles className="w-4 h-4 text-yellow-200" />
              <span className="text-xs font-bold text-white/90 uppercase tracking-wide">
                Contest Attivo
              </span>
            </div>
            <p className="text-white font-bold text-sm leading-tight">
              Il video con più <Heart className="w-4 h-4 inline text-red-300 fill-red-300 mx-0.5" /> vince!
            </p>
          </div>
          
          <Button
            size="sm"
            onClick={onParticipate}
            className="bg-white text-orange-600 hover:bg-white/90 font-bold shadow-lg flex-shrink-0"
          >
            <Trophy className="w-4 h-4 mr-1" />
            Partecipa
          </Button>
        </div>
      </motion.div>
    );
  }

  // Sidebar variant
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      className="relative overflow-hidden rounded-xl mb-4"
    >
      {/* Animated gradient background */}
      <div className="absolute inset-0 bg-gradient-to-br from-amber-500 via-orange-500 to-pink-500 animate-gradient-shift" />
      
      {/* Sparkle overlay */}
      <div className="absolute inset-0 opacity-30">
        <motion.div
          animate={{ 
            backgroundPosition: ["0% 0%", "100% 100%"]
          }}
          transition={{ 
            duration: 3,
            repeat: Infinity,
            repeatType: "reverse"
          }}
          className="w-full h-full"
          style={{
            backgroundImage: "radial-gradient(circle, white 1px, transparent 1px)",
            backgroundSize: "20px 20px"
          }}
        />
      </div>
      
      {/* Glow border effect */}
      <div className="absolute inset-0 rounded-xl border-2 border-white/30 animate-pulse-glow" />
      
      {/* Content */}
      <div className="relative p-5 text-center">
        {/* Animated trophy badge */}
        <motion.div
          animate={{ 
            y: [0, -5, 0],
            rotate: [0, 5, -5, 0]
          }}
          transition={{ 
            duration: 3,
            repeat: Infinity,
            ease: "easeInOut"
          }}
          className="mx-auto w-16 h-16 bg-white/20 backdrop-blur-sm rounded-full flex items-center justify-center border-2 border-white/40 mb-3"
        >
          <Trophy className="w-8 h-8 text-white" />
        </motion.div>
        
        {/* Badge */}
        <motion.div 
          animate={{ scale: [1, 1.05, 1] }}
          transition={{ duration: 2, repeat: Infinity }}
          className="inline-flex items-center gap-1 bg-white/20 backdrop-blur-sm px-3 py-1 rounded-full mb-3"
        >
          <Star className="w-4 h-4 text-yellow-200 fill-yellow-200" />
          <span className="text-xs font-bold text-white uppercase tracking-wider">
            Contest Attivo
          </span>
          <Star className="w-4 h-4 text-yellow-200 fill-yellow-200" />
        </motion.div>
        
        <h3 className="text-white font-bold text-lg mb-2 leading-tight">
          🎬 Sfida della Community!
        </h3>
        
        <p className="text-white/90 text-sm mb-3">
          Carica il tuo video e conquista il cuore della community!
        </p>
        
        <div className="flex items-center justify-center gap-1 text-white font-bold mb-4">
          <span>Il video con più</span>
          <motion.div
            animate={{ scale: [1, 1.2, 1] }}
            transition={{ duration: 0.8, repeat: Infinity }}
          >
            <Heart className="w-5 h-5 text-red-300 fill-red-300" />
          </motion.div>
          <span>vince!</span>
        </div>
        
        <Button
          onClick={onParticipate}
          className="w-full bg-white text-orange-600 hover:bg-white/90 font-bold shadow-lg"
        >
          <Sparkles className="w-4 h-4 mr-2" />
          Partecipa Ora
        </Button>
      </div>
    </motion.div>
  );
};

export default ContestBanner;
