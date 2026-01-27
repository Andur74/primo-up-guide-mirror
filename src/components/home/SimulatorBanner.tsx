import { Link } from "react-router-dom";
import { useActiveContest } from "@/hooks/useSimulator";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { 
  Gamepad2, 
  Trophy, 
  Sparkles, 
  Zap, 
  ArrowRight,
  Gift,
  Info
} from "lucide-react";

const SimulatorBanner = () => {
  const { data: activeContest, isLoading } = useActiveContest();

  if (isLoading) return null;

  const hasContest = !!activeContest;
  const hasPrizes = hasContest && (activeContest.prize_1st || activeContest.prize_2nd || activeContest.prize_3rd);

  return (
    <div className="relative overflow-hidden rounded-xl">
      {/* Static gradient background */}
      <div className="absolute inset-0 bg-gradient-to-r from-violet-600 via-purple-600 to-fuchsia-600" />
      
      {/* Content */}
      <div className="relative p-3">
        <div className="flex items-center gap-3">
          {/* Icon */}
          <div className="flex-shrink-0 w-10 h-10 bg-white/20 backdrop-blur-sm rounded-lg flex items-center justify-center border border-white/30">
            <Gamepad2 className="w-5 h-5 text-white" />
          </div>

          <div className="flex-1 min-w-0">
            {/* Badge + Title row */}
            <div className="flex items-center gap-2 mb-0.5">
              {hasContest ? (
                <Badge className="bg-amber-400 text-amber-900 border-0 text-[10px] px-1.5 py-0">
                  <Trophy className="w-2.5 h-2.5 mr-0.5" />
                  Contest
                </Badge>
              ) : (
                <Badge className="bg-white/20 text-white border-white/30 text-[10px] px-1.5 py-0">
                  <Zap className="w-2.5 h-2.5 mr-0.5" />
                  Free
                </Badge>
              )}
              <h3 className="text-sm font-bold text-white">
                Simulatore AI
              </h3>
              
              {/* Prizes Tooltip */}
              {hasPrizes && (
                <TooltipProvider>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <button className="ml-auto">
                        <Info className="w-4 h-4 text-white/70 hover:text-white" />
                      </button>
                    </TooltipTrigger>
                    <TooltipContent side="left" className="max-w-[200px]">
                      <div className="space-y-1">
                        <p className="font-semibold text-xs flex items-center gap-1">
                          <Trophy className="w-3 h-3 text-amber-500" />
                          Premi in Palio
                        </p>
                        {activeContest.prize_1st && (
                          <p className="text-xs">🥇 {activeContest.prize_1st}</p>
                        )}
                        {activeContest.prize_2nd && (
                          <p className="text-xs">🥈 {activeContest.prize_2nd}</p>
                        )}
                        {activeContest.prize_3rd && (
                          <p className="text-xs">🥉 {activeContest.prize_3rd}</p>
                        )}
                      </div>
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>
              )}
            </div>
            
            {/* Description */}
            <p className="text-xs text-white/80">
              {hasContest 
                ? "Sfida l'AI e guadagna punti!" 
                : "Allenati con l'AI (+15 pt per OK)"
              }
            </p>
          </div>

          {/* CTA Button */}
          <Button 
            asChild 
            size="sm"
            className="bg-white text-purple-700 hover:bg-white/90 font-semibold shadow-lg h-9 px-3"
          >
            <Link to="/simulator" className="flex items-center gap-1.5">
              {hasContest ? <Gift className="w-3.5 h-3.5" /> : <Sparkles className="w-3.5 h-3.5" />}
              Gioca
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </Button>
        </div>

        {/* Contest info footer */}
        {hasContest && activeContest.max_attempts_per_user && (
          <p className="text-center text-[9px] text-white/50 mt-2">
            Max {activeContest.max_attempts_per_user} tentativi • +15 pt per ogni simulazione OK
          </p>
        )}
      </div>
    </div>
  );
};

export default SimulatorBanner;
