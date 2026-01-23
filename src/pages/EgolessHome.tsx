import { Link } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { useUserEgolessGroup, useCurrentTheme, useEgolessProgram } from "@/hooks/useEgolessProgram";
import { useClinicLeaderboard } from "@/hooks/useLeaderboard";
import { useUserClinics } from "@/hooks/useUserClinics";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import InstallAppBanner from "@/components/home/InstallAppBanner";
import PushNotificationBanner from "@/components/home/PushNotificationBanner";
import StoriesPreview from "@/components/stories/StoriesPreview";
import EgolessAnnouncements from "@/components/home/EgolessAnnouncements";
import { 
  Users, 
  Trophy, 
  BookOpen, 
  MessageCircle, 
  Calendar,
  TrendingUp,
  ArrowRight,
  Target
} from "lucide-react";
import { format, differenceInDays } from "date-fns";
import { it } from "date-fns/locale";

const EgolessHome = () => {
  const { profile } = useAuth();
  const { data: program, isLoading: programLoading } = useEgolessProgram();
  const { data: userGroup, isLoading: groupLoading } = useUserEgolessGroup();
  const { data: currentTheme, isLoading: themeLoading } = useCurrentTheme();
  const { data: clinicLeaderboard } = useClinicLeaderboard();
  const { userClinicAssociations } = useUserClinics();

  const userClinic = userClinicAssociations?.[0];
  const userClinicRank = clinicLeaderboard?.find(c => c.clinic_id === userClinic?.clinic_id);

  const daysRemaining = program?.end_date 
    ? differenceInDays(new Date(program.end_date), new Date())
    : null;

  return (
    <div className="flex flex-col min-h-full pb-20">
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

        {/* Program Status Card */}
        {programLoading ? (
          <Skeleton className="h-24 w-full rounded-xl" />
        ) : program ? (
          <Card className="border-primary/20 bg-card/80 backdrop-blur">
            <CardContent className="pt-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center">
                    <Target className="w-6 h-6 text-primary" />
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Programma in corso</p>
                    <p className="font-semibold text-foreground">{program.name}</p>
                  </div>
                </div>
                {daysRemaining !== null && daysRemaining > 0 && (
                  <div className="text-right">
                    <p className="text-2xl font-bold text-primary">{daysRemaining}</p>
                    <p className="text-xs text-muted-foreground">giorni rimasti</p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        ) : (
          <Card className="border-warning/20 bg-warning/5">
            <CardContent className="pt-4">
              <p className="text-sm text-muted-foreground">
                Nessun programma attivo al momento.
              </p>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Main Content */}
      <div className="flex-1 px-4 py-4 space-y-4">
        {/* Notifications Banners */}
        <PushNotificationBanner />
        <InstallAppBanner />

        {/* Quick Stats Grid */}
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
                  <p className="text-2xl font-bold text-foreground">
                    #{userClinicRank.rank}
                  </p>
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

        {/* Quick Actions */}
        <div className="space-y-2">
          <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">
            Azioni Rapide
          </h2>
          <div className="grid gap-2">
            <Button asChild variant="outline" className="justify-start h-auto py-3">
              <Link to="/group" className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                  <MessageCircle className="w-5 h-5 text-primary" />
                </div>
                <div className="text-left">
                  <p className="font-medium">Chat del Gruppo</p>
                  <p className="text-xs text-muted-foreground">Discuti con il tuo team</p>
                </div>
              </Link>
            </Button>

            <Button asChild variant="outline" className="justify-start h-auto py-3">
              <Link to="/leaderboard" className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-accent/10 flex items-center justify-center">
                  <TrendingUp className="w-5 h-5 text-accent" />
                </div>
                <div className="text-left">
                  <p className="font-medium">Classifiche</p>
                  <p className="text-xs text-muted-foreground">Vedi il ranking cliniche e gruppi</p>
                </div>
              </Link>
            </Button>

            <Button asChild variant="outline" className="justify-start h-auto py-3">
              <Link to="/roleplay" className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-secondary/10 flex items-center justify-center">
                  <Calendar className="w-5 h-5 text-secondary" />
                </div>
                <div className="text-left">
                  <p className="font-medium">Role Play Sessions</p>
                  <p className="text-xs text-muted-foreground">Calendario sessioni formative</p>
                </div>
              </Link>
            </Button>
          </div>
        </div>

        {/* Announcements Section */}
        <EgolessAnnouncements />
      </div>
    </div>
  );
};

export default EgolessHome;
