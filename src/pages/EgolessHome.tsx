import { Link } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { useAMClinics } from "@/hooks/useAMClinics";
import { useUserEgolessGroup, useCurrentTheme, useEgolessProgram } from "@/hooks/useEgolessProgram";
import { useClinicLeaderboard } from "@/hooks/useLeaderboard";
import { useUserClinics } from "@/hooks/useUserClinics";
import { useRankingTrend } from "@/hooks/useRankingTrend";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import InstallAppBanner from "@/components/home/InstallAppBanner";
import PushNotificationBanner from "@/components/home/PushNotificationBanner";
import StoriesPreview from "@/components/stories/StoriesPreview";
import EgolessAnnouncements from "@/components/home/EgolessAnnouncements";
import CreatePostFAB from "@/components/home/CreatePostFAB";
import EnhancedQuizCard from "@/components/quiz/EnhancedQuizCard";
import WalletWidget from "@/components/home/WalletWidget";
import DailyStreakBadge from "@/components/home/DailyStreakBadge";
import LiveActivityFeed from "@/components/home/LiveActivityFeed";
import CompanyKpiBanner from "@/components/kpi/CompanyKpiBanner";
import GroupKpiBanner from "@/components/kpi/GroupKpiBanner";
import SimulatorBanner from "@/components/home/SimulatorBanner";
import { 
  Users, 
  Trophy, 
  BookOpen, 
  TrendingUp,
  TrendingDown,
  ArrowRight,
  Target,
  Building2
} from "lucide-react";
import { format, differenceInDays } from "date-fns";
import { it } from "date-fns/locale";

const EgolessHome = () => {
  const { profile, role } = useAuth();
  const { data: program, isLoading: programLoading } = useEgolessProgram();
  const { data: userGroup, isLoading: groupLoading } = useUserEgolessGroup();
  const { data: currentTheme, isLoading: themeLoading } = useCurrentTheme();
  const { data: clinicLeaderboard } = useClinicLeaderboard();
  const { userClinicAssociations } = useUserClinics();

  // Check if user is Area Manager
  const isAreaManager = role === 'am';
  
  // Fetch AM clinics count for AM users
  const { data: amClinics } = useAMClinics();

  const userClinic = userClinicAssociations?.[0];
  const userClinicRank = clinicLeaderboard?.find(c => c.clinic_id === userClinic?.clinic_id);
  
  // Ranking trend indicator
  const rankingTrend = useRankingTrend(userClinic?.clinic_id, userClinicRank?.rank);

  const daysRemaining = program?.end_date 
    ? differenceInDays(new Date(program.end_date), new Date())
    : null;

  return (
    <div className="flex flex-col min-h-full pb-20">
      {/* CTA: crea un post */}
      <CreatePostFAB />

      {/* Stories Section */}
      <StoriesPreview />

      {/* Header Section */}
      <div className="bg-gradient-to-br from-primary/10 via-background to-secondary/10 px-4 py-6">
        <div className="mb-4">
          <p className="text-sm text-muted-foreground">
            Ciao, <span className="font-medium text-foreground">{profile?.first_name}</span>! 👋
          </p>
          <h1 className="text-2xl font-bold text-foreground mt-1">Egoless 2026</h1>
          {program && (
            <p className="text-sm text-muted-foreground mt-1">
              {format(new Date(program.start_date), "MMMM", { locale: it })} - {format(new Date(program.end_date), "MMMM yyyy", { locale: it })}
            </p>
          )}
        </div>

        {/* Program Status Card - Compact */}
        {programLoading ? (
          <Skeleton className="h-16 w-full rounded-lg" />
        ) : program ? (
          <Card className="border-primary/20 bg-card/80 backdrop-blur">
            <CardContent className="py-3 px-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
                    <Target className="w-4 h-4 text-primary" />
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Programma in corso</p>
                    <p className="text-sm font-semibold text-foreground">{program.name}</p>
                  </div>
                </div>
                {daysRemaining !== null && daysRemaining > 0 && (
                  <div className="text-right">
                    <p className="text-lg font-bold text-primary">{daysRemaining}</p>
                    <p className="text-[10px] text-muted-foreground">giorni</p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        ) : (
          <Card className="border-warning/20 bg-warning/5">
            <CardContent className="py-3 px-4">
              <p className="text-xs text-muted-foreground">
                Nessun programma attivo al momento.
              </p>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Main Content */}
      <div className="flex-1 px-4 py-4 space-y-4">
        {/* Wallet Widget - Shows user's balance and level */}
        <WalletWidget />

        {/* Daily Streak Badge */}
        <div className="flex justify-center">
          <DailyStreakBadge />
        </div>

        {/* Simulator Banner - Priority Position */}
        <SimulatorBanner />

        {/* Enhanced Quiz Card - Compact */}
        <EnhancedQuizCard />

        {/* Company KPI Banner - Visible to all */}
        <CompanyKpiBanner compact />
        
        {/* Group KPI Banner - Only for CM users with a group */}
        {!isAreaManager && userGroup && (
          <GroupKpiBanner groupId={userGroup.id} compact />
        )}

        {/* Notifications Banners */}
        <PushNotificationBanner />
        <InstallAppBanner />

        {/* Quick Stats Grid - Different for AM vs regular users */}
        {isAreaManager ? (
          /* Area Manager: Single card linking to their area dashboard */
          <Link to="/group">
            <Card className="border-0 shadow-sm hover:shadow-md transition-shadow">
              <CardContent className="pt-4">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="flex items-center gap-2 mb-2">
                      <Building2 className="w-4 h-4 text-primary" />
                      <span className="text-xs text-muted-foreground">La mia Area</span>
                    </div>
                    <p className="text-2xl font-bold text-foreground">
                      {amClinics?.length || 0} cliniche
                    </p>
                    <p className="text-xs text-primary">
                      Vai alla dashboard →
                    </p>
                  </div>
                  <ArrowRight className="w-5 h-5 text-muted-foreground" />
                </div>
              </CardContent>
            </Card>
          </Link>
        ) : (
          /* Regular users: Clinic + Group cards */
          <div className="grid grid-cols-2 gap-3">
            {/* My Ranking */}
            <Card className="border-0 shadow-sm">
              <CardContent className="pt-4">
                <div className="flex items-center gap-2 mb-2">
                  <Trophy className="w-4 h-4 text-accent" />
                  <span className="text-xs text-muted-foreground">La mia clinica</span>
                </div>
                {userClinicRank ? (
                  <>
                    <div className="flex items-center gap-1.5">
                      <p className="text-2xl font-bold text-foreground">
                        #{userClinicRank.rank}
                      </p>
                      {rankingTrend.direction === 'up' && (
                        <span className="flex items-center text-xs font-medium text-accent">
                          <TrendingUp className="w-3 h-3 mr-0.5" />
                          +{rankingTrend.difference}
                        </span>
                      )}
                      {rankingTrend.direction === 'down' && (
                        <span className="flex items-center text-xs font-medium text-destructive">
                          <TrendingDown className="w-3 h-3 mr-0.5" />
                          -{rankingTrend.difference}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground truncate">
                      {userClinicRank.clinic_name}
                    </p>
                  </>
                ) : (
                  <p className="text-sm text-muted-foreground">Non in classifica</p>
                )}
              </CardContent>
            </Card>

            {/* My Group */}
            <Card className="border-0 shadow-sm">
              <CardContent className="pt-4">
                <div className="flex items-center gap-2 mb-2">
                  <Users className="w-4 h-4 text-secondary" />
                  <span className="text-xs text-muted-foreground">Il mio gruppo</span>
                </div>
                {groupLoading ? (
                  <Skeleton className="h-8 w-20" />
                ) : userGroup ? (
                  <>
                    <p className="text-lg font-bold text-foreground truncate">
                      {userGroup.name}
                    </p>
                    <Link to="/group" className="text-xs text-primary hover:underline">
                      Vai alla chat →
                    </Link>
                  </>
                ) : (
                  <p className="text-sm text-muted-foreground">Non assegnato</p>
                )}
              </CardContent>
            </Card>
          </div>
        )}

        {/* Current Theme Card */}
        {themeLoading ? (
          <Skeleton className="h-32 w-full rounded-xl" />
        ) : currentTheme ? (
          <Card className="overflow-hidden">
            <div className="bg-gradient-to-r from-primary to-secondary p-4">
              <div className="flex items-center gap-2 text-primary-foreground">
                <BookOpen className="w-5 h-5" />
                <span className="text-sm font-medium">Tema del Mese</span>
              </div>
              <h3 className="text-lg font-bold text-primary-foreground mt-2">
                {currentTheme.title}
              </h3>
            </div>
            <CardContent className="pt-4">
              {currentTheme.description && (
                <p className="text-sm text-muted-foreground mb-3 line-clamp-2">
                  {currentTheme.description}
                </p>
              )}
              <Button asChild variant="outline" size="sm" className="w-full">
                <Link to="/materials" className="flex items-center justify-center gap-2">
                  Scopri i materiali
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </Button>
            </CardContent>
          </Card>
        ) : null}


        {/* Live Activity Feed */}
        <LiveActivityFeed compact />

        {/* Announcements Section */}
        <EgolessAnnouncements />
      </div>
    </div>
  );
};

export default EgolessHome;
