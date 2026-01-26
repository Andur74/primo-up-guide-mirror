import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { useActiveContest } from "@/hooks/useSimulator";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  Gamepad2, 
  Trophy, 
  Sparkles, 
  Zap, 
  ArrowRight,
  Gift
} from "lucide-react";

const SimulatorBanner = () => {
  const { data: activeContest, isLoading } = useActiveContest();

  if (isLoading) return null;

  const hasContest = !!activeContest;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className="relative overflow-hidden rounded-2xl"
    >
      {/* Animated gradient background */}
      <div className="absolute inset-0 bg-gradient-to-r from-violet-600 via-purple-600 to-fuchsia-600 animate-gradient-shift" />
      
      {/* Animated glow effect */}
      <motion.div 
        className="absolute inset-0 opacity-50"
        animate={{ 
          background: [
            "radial-gradient(circle at 20% 50%, rgba(255,255,255,0.3) 0%, transparent 50%)",
            "radial-gradient(circle at 80% 50%, rgba(255,255,255,0.3) 0%, transparent 50%)",
            "radial-gradient(circle at 20% 50%, rgba(255,255,255,0.3) 0%, transparent 50%)"
          ]
        }}
        transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
      />

      {/* Sparkle particles */}
      <div className="absolute inset-0 overflow-hidden">
        {[...Array(6)].map((_, i) => (
          <motion.div
            key={i}
            className="absolute w-1 h-1 bg-white rounded-full"
            style={{
              left: `${15 + i * 15}%`,
              top: `${20 + (i % 3) * 25}%`,
            }}
            animate={{
              opacity: [0, 1, 0],
              scale: [0, 1.5, 0],
              y: [0, -20, 0]
            }}
            transition={{
              duration: 2,
              repeat: Infinity,
              delay: i * 0.3,
              ease: "easeOut"
            }}
          />
        ))}
      </div>

      {/* Content */}
      <div className="relative p-4">
        <div className="flex items-start gap-3">
          {/* Animated icon */}
          <motion.div
            animate={{ 
              rotate: [0, -10, 10, 0],
              scale: [1, 1.1, 1]
            }}
            transition={{ 
              duration: 2,
              repeat: Infinity,
              ease: "easeInOut"
            }}
            className="flex-shrink-0 w-14 h-14 bg-white/20 backdrop-blur-sm rounded-xl flex items-center justify-center border border-white/30 shadow-lg"
          >
            <Gamepad2 className="w-7 h-7 text-white" />
          </motion.div>

          <div className="flex-1 min-w-0">
            {/* Badge */}
            <motion.div
              animate={{ scale: [1, 1.05, 1] }}
              transition={{ duration: 1.5, repeat: Infinity }}
              className="inline-flex mb-1"
            >
              {hasContest ? (
                <Badge className="bg-amber-400 text-amber-900 border-0 shadow-md">
                  <Trophy className="w-3 h-3 mr-1" />
                  Contest Attivo!
                </Badge>
              ) : (
                <Badge className="bg-white/20 text-white border-white/30">
                  <Zap className="w-3 h-3 mr-1" />
                  Allenati Gratis
                </Badge>
              )}
            </motion.div>

            {/* Title */}
            <h3 className="text-lg font-bold text-white leading-tight">
              Simulatore AI
            </h3>
            
            {/* Description */}
            <p className="text-sm text-white/80 mt-0.5">
              {hasContest 
                ? "Sfida l'AI e fai Target!"
                : "Pratica le tue skill di vendita con l'AI"
              }
            </p>
          </div>
        </div>

        {/* CTA Button */}
        <motion.div
          className="mt-3"
          animate={hasContest ? { scale: [1, 1.02, 1] } : {}}
          transition={{ duration: 1, repeat: Infinity }}
        >
          <Button 
            asChild 
            className="w-full bg-white text-purple-700 hover:bg-white/90 font-bold shadow-lg h-11"
          >
            <Link to="/simulator" className="flex items-center justify-center gap-2">
              {hasContest ? (
                <>
                  <Gift className="w-4 h-4" />
                  Partecipa al Contest
                  <ArrowRight className="w-4 h-4" />
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  Inizia Allenamento
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </Link>
          </Button>
        </motion.div>

        {/* Contest info footer */}
        {hasContest && activeContest.max_attempts_per_user && (
          <p className="text-center text-[10px] text-white/60 mt-2">
            Max {activeContest.max_attempts_per_user} tentativi • Vincerai in base al risultato
          </p>
        )}

        {/* Prizes Section */}
        {hasContest && (activeContest.prize_1st || activeContest.prize_2nd || activeContest.prize_3rd) && (
          <div className="mt-3 bg-white/10 backdrop-blur-sm rounded-lg p-3 border border-white/20">
            <div className="flex items-center gap-2 mb-2">
              <Trophy className="w-4 h-4 text-amber-300" />
              <span className="text-xs font-semibold text-white">Premi in Palio</span>
            </div>
            <div className="space-y-1">
              {activeContest.prize_1st && (
                <div className="flex items-center gap-2 text-xs text-white/90">
                  <span>🥇</span>
                  <span>{activeContest.prize_1st}</span>
                </div>
              )}
              {activeContest.prize_2nd && (
                <div className="flex items-center gap-2 text-xs text-white/80">
                  <span>🥈</span>
                  <span>{activeContest.prize_2nd}</span>
                </div>
              )}
              {activeContest.prize_3rd && (
                <div className="flex items-center gap-2 text-xs text-white/70">
                  <span>🥉</span>
                  <span>{activeContest.prize_3rd}</span>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </motion.div>
  );
};

export default SimulatorBanner;
