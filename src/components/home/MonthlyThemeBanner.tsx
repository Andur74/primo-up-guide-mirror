import { Link } from "react-router-dom";
import { useCurrentTheme } from "@/hooks/useEgolessProgram";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { BookOpen, ArrowRight } from "lucide-react";

const MonthlyThemeBanner = () => {
  const { data: currentTheme, isLoading } = useCurrentTheme();

  if (isLoading) {
    return <Skeleton className="h-16 w-full rounded-xl" />;
  }

  if (!currentTheme) {
    return null;
  }

  return (
    <Link to="/materials">
      <Card className="overflow-hidden border-0 bg-gradient-to-r from-primary to-secondary hover:opacity-95 transition-opacity">
        <CardContent className="py-3 px-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center">
                <BookOpen className="w-5 h-5 text-primary-foreground" />
              </div>
              <div>
                <p className="text-[10px] text-primary-foreground/80 uppercase tracking-wider font-medium">
                  Tema del Mese
                </p>
                <h3 className="text-sm font-bold text-primary-foreground leading-tight">
                  {currentTheme.title}
                </h3>
              </div>
            </div>
            <ArrowRight className="w-5 h-5 text-primary-foreground/80" />
          </div>
        </CardContent>
      </Card>
    </Link>
  );
};

export default MonthlyThemeBanner;
