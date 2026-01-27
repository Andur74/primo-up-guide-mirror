import { Link } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { useAMClinics } from "@/hooks/useAMClinics";
import { useUserEgolessGroup, useEgolessProgram } from "@/hooks/useEgolessProgram";
import { useClinicLeaderboard } from "@/hooks/useLeaderboard";
import { useUserClinics } from "@/hooks/useUserClinics";
import { useRankingTrend } from "@/hooks/useRankingTrend";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import InstallAppBanner from "@/components/home/InstallAppBanner";
import PushNotificationBanner from "@/components/home/PushNotificationBanner";
import StoriesPreview from "@/components/stories/StoriesPreview";
import EgolessAnnouncements from "@/components/home/EgolessAnnouncements";
import CreatePostFAB from "@/components/home/CreatePostFAB";
import EnhancedQuizCard from "@/components/quiz/EnhancedQuizCard";
import WalletWidget from "@/components/home/WalletWidget";
import LiveActivityFeed from "@/components/home/LiveActivityFeed";
import CompanyKpiBanner from "@/components/kpi/CompanyKpiBanner";
import GroupKpiBanner from "@/components/kpi/GroupKpiBanner";
import SimulatorBanner from "@/components/home/SimulatorBanner";
import MonthlyThemeBanner from "@/components/home/MonthlyThemeBanner";
import { Users, Trophy, TrendingUp, TrendingDown, ArrowRight, Target, Building2, BarChart3, Gamepad2 } from "lucide-react";
import { format, differenceInDays } from "date-fns";
import { it } from "date-fns/locale";

const EgolessHome = () => {
  const { profile, role } = useAuth();
  const { data: program, isLoading: programLoading } = useEgolessProgram();
  const { data: userGroup, isLoading: groupLoading } = useUserEgolessGroup();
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
  const daysRemaining = program?.end_date ? differenceInDays(new Date(program.end_date), new Date()) : null;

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
          <h1 className="font-bold mt-1 text-3xl text-sky-700 text-left bg-muted mx-0 mr-px">EGOLESS 2026</h1>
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
        
        {/* ============================================ */}
        {/* BLOCCO 1: TEMA DEL MESE (compatto) */}
        {/* ============================================ */}
        <MonthlyThemeBanner />

        {/* ============================================ */}
        {/* BLOCCO 2: PERFORMANCE */}
        {/* ============================================ */}
        <div className="border border-border/60 rounded-xl p-3 bg-card/30 space-y-3">
          <div className="flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-muted-foreground" />
            <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">Performance</h2>
          </div>
          
          {/* Company KPI Banner - Visible to all */}
          <CompanyKpiBanner compact />
          
          {/* Group KPI Banner - Only for CM users with a group */}
          {!isAreaManager && userGroup && <GroupKpiBanner groupId={userGroup.id} compact />}

          {/* Quick Stats Grid - Different for AM vs regular users */}
          {isAreaManager ? (
            /* Area Manager: Single card linking to their area dashboard */
            <Link to="/group">
              <Card className="border-0 shadow-sm hover:shadow-md transition-shadow">
                <CardContent className="py-3 px-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
                        <Building2 className="w-4 h-4 text-primary" />
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground">La mia Area</p>
                        <p className="text-lg font-bold text-foreground">
                          {amClinics?.length || 0} cliniche
                        </p>
                      </div>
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
                <CardContent className="py-3 px-4">
                  <div className="flex items-center gap-2 mb-1.5">
                    <Trophy className="w-3.5 h-3.5 text-accent" />
                    <span className="text-[10px] text-muted-foreground uppercase">Clinica</span>
                  </div>
                  {userClinicRank ? (
                    <>
                      <div className="flex items-center gap-1.5">
                        <p className="text-xl font-bold text-foreground">
                          #{userClinicRank.rank}
                        </p>
                        {rankingTrend.direction === 'up' && (
                          <span className="flex items-center text-[10px] font-medium text-accent">
                            <TrendingUp className="w-3 h-3 mr-0.5" />
                            +{rankingTrend.difference}
                          </span>
                        )}
                        {rankingTrend.direction === 'down' && (
                          <span className="flex items-center text-[10px] font-medium text-destructive">
                            <TrendingDown className="w-3 h-3 mr-0.5" />
                            -{rankingTrend.difference}
                          </span>
                        )}
                      </div>
                      <p className="text-[10px] text-muted-foreground truncate">
                        {userClinicRank.clinic_name}
                      </p>
                    </>
                  ) : (
                    <p className="text-xs text-muted-foreground">Non in classifica</p>
                  )}
                </CardContent>
              </Card>

              {/* My Group */}
              <Card className="border-0 shadow-sm">
                <CardContent className="py-3 px-4">
                  <div className="flex items-center gap-2 mb-1.5">
                    <Users className="w-3.5 h-3.5 text-secondary" />
                    <span className="text-[10px] text-muted-foreground uppercase">Gruppo</span>
                  </div>
                  {groupLoading ? (
                    <Skeleton className="h-6 w-20" />
                  ) : userGroup ? (
                    <>
                      <p className="text-sm font-bold text-foreground truncate">
                        {userGroup.name}
                      </p>
                      <Link to="/group" className="text-[10px] text-primary hover:underline">
                        Vai alla chat →
                      </Link>
                    </>
                  ) : (
                    <p className="text-xs text-muted-foreground">Non assegnato</p>
                  )}
                </CardContent>
              </Card>
            </div>
          )}
        </div>

        {/* ============================================ */}
        {/* BLOCCO 3: EGOLESS GAMES */}
        {/* ============================================ */}
        <div className="border border-border/60 rounded-xl p-3 bg-card/30 space-y-3">
          <div className="flex items-center gap-2">
            <Gamepad2 className="w-4 h-4 text-muted-foreground" />
            <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">Egoless Games</h2>
          </div>
          
          {/* Wallet Widget - Shows user's balance, level, and streak */}
          <WalletWidget />

          {/* Enhanced Quiz Card - Compact */}
          <EnhancedQuizCard />

          {/* Simulator Banner - Compact */}
          <SimulatorBanner />
        </div>

        {/* ============================================ */}
        {/* BLOCCO 4: NOTIFICHE (compatte) */}
        {/* ============================================ */}
        <PushNotificationBanner />
        <InstallAppBanner />

        {/* ============================================ */}
        {/* BLOCCO 5: ATTIVITÀ LIVE (adattabile) */}
        {/* ============================================ */}
        <LiveActivityFeed compact />

        {/* ============================================ */}
        {/* BLOCCO 6: ANNUNCI */}
        {/* ============================================ */}
        <EgolessAnnouncements />
      </div>
    </div>
  );
};

export default EgolessHome;