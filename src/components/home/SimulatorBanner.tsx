import { Link } from "react-router-dom";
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
    <div
      className="relative overflow-hidden rounded-2xl"
    >
      {/* Static gradient background */}
      <div className="absolute inset-0 bg-gradient-to-r from-violet-600 via-purple-600 to-fuchsia-600" />
      {/* Content */}
      <div className="relative p-4">
        <div className="flex items-start gap-3">
          {/* Icon */}
          <div
            className="flex-shrink-0 w-14 h-14 bg-white/20 backdrop-blur-sm rounded-xl flex items-center justify-center border border-white/30 shadow-lg"
          >
            <Gamepad2 className="w-7 h-7 text-white" />
          </div>

          <div className="flex-1 min-w-0">
            {/* Badge */}
            <div className="inline-flex mb-1">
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
            </div>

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
        <div className="mt-3">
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
        </div>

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
    </div>
  );
};

export default SimulatorBanner;
