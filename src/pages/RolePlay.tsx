import { useAuth } from "@/contexts/AuthContext";
import { useUserEgolessGroup, useRoleplaySessions } from "@/hooks/useEgolessProgram";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { ScrollArea } from "@/components/ui/scroll-area";
import { 
  Calendar, 
  Video, 
  ExternalLink, 
  Clock,
  CheckCircle2,
  XCircle,
  Users
} from "lucide-react";
import { format, isPast, isFuture, differenceInHours } from "date-fns";
import { it } from "date-fns/locale";

const MONTH_NAMES: Record<number, string> = {
  1: "Gennaio",
  2: "Febbraio",
  3: "Marzo",
  4: "Aprile",
  5: "Maggio",
  6: "Giugno"
};

const RolePlay = () => {
  const { user } = useAuth();
  const { data: userGroup, isLoading: groupLoading } = useUserEgolessGroup();
  const { data: sessions, isLoading: sessionsLoading } = useRoleplaySessions(userGroup?.id);

  const isTutor = userGroup?.tutor_id === user?.id;

  const getStatusBadge = (session: typeof sessions[0]) => {
    switch (session.status) {
      case 'completed':
        return <Badge variant="secondary" className="bg-success/10 text-success">Completata</Badge>;
      case 'cancelled':
        return <Badge variant="destructive">Annullata</Badge>;
      default:
        if (session.scheduled_date) {
          const sessionDate = new Date(session.scheduled_date);
          const hoursUntil = differenceInHours(sessionDate, new Date());
          
          if (isPast(sessionDate)) {
            return <Badge variant="outline">In attesa report</Badge>;
          } else if (hoursUntil <= 48) {
            return <Badge className="bg-warning text-warning-foreground">Imminente</Badge>;
          }
        }
        return <Badge variant="outline">Programmata</Badge>;
    }
  };

  const upcomingSessions = sessions?.filter(s => 
    s.status === 'scheduled' && 
    s.scheduled_date && 
    isFuture(new Date(s.scheduled_date))
  ) || [];

  const pastSessions = sessions?.filter(s => 
    s.status !== 'scheduled' || 
    (s.scheduled_date && isPast(new Date(s.scheduled_date)))
  ) || [];

  if (groupLoading) {
    return (
      <div className="p-4 space-y-4">
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-32 w-full" />
      </div>
    );
  }

  if (!userGroup) {
    return (
      <div className="flex flex-col items-center justify-center h-full p-4 text-center">
        <Users className="w-16 h-16 text-muted-foreground mb-4" />
        <h2 className="text-xl font-semibold text-foreground mb-2">
          Nessun gruppo assegnato
        </h2>
        <p className="text-muted-foreground">
          Non sei ancora stato assegnato a un gruppo Egoless.
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="bg-gradient-to-r from-secondary to-primary px-4 py-6 text-primary-foreground">
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <Video className="w-6 h-6" />
          Role Play Sessions
        </h1>
        <p className="text-sm opacity-90 mt-1">
          {userGroup.name} • Sessioni formative mensili
        </p>
      </div>

      <ScrollArea className="flex-1">
        <div className="p-4 space-y-6">
          {/* Upcoming Sessions */}
          <section>
            <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-3">
              Prossime Sessioni
            </h2>
            
            {sessionsLoading ? (
              <div className="space-y-3">
                <Skeleton className="h-32 w-full" />
              </div>
            ) : upcomingSessions.length > 0 ? (
              <div className="space-y-3">
                {upcomingSessions.map(session => (
                  <Card key={session.id} className="border-primary/30 bg-primary/5">
                    <CardContent className="py-4">
                      <div className="flex items-start gap-3">
                        <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                          <Calendar className="w-6 h-6 text-primary" />
                        </div>
                        
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <Badge variant="default">
                              {MONTH_NAMES[session.month_number]}
                            </Badge>
                            {getStatusBadge(session)}
                          </div>
                          
                          {session.scheduled_date && (
                            <div className="text-foreground">
                              <p className="font-medium">
                                {format(new Date(session.scheduled_date), "EEEE d MMMM", { locale: it })}
                              </p>
                              <p className="text-sm text-muted-foreground">
                                {format(new Date(session.scheduled_date), "HH:mm", { locale: it })}
                              </p>
                            </div>
                          )}
                          
                          {session.teams_link && (
                            <Button 
                              asChild 
                              className="mt-3 w-full"
                              size="sm"
                            >
                              <a 
                                href={session.teams_link} 
                                target="_blank" 
                                rel="noopener noreferrer"
                              >
                                <Video className="w-4 h-4 mr-2" />
                                Partecipa su Teams
                                <ExternalLink className="w-3 h-3 ml-auto" />
                              </a>
                            </Button>
                          )}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : (
              <Card>
                <CardContent className="py-8 text-center">
                  <Clock className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                  <p className="text-muted-foreground">
                    Nessuna sessione programmata al momento.
                  </p>
                  {isTutor && (
                    <p className="text-sm text-primary mt-2">
                      Come tutor, puoi programmare le sessioni dall'area admin.
                    </p>
                  )}
                </CardContent>
              </Card>
            )}
          </section>

          {/* Past Sessions */}
          {pastSessions.length > 0 && (
            <section>
              <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-3">
                Sessioni Passate
              </h2>
              
              <div className="space-y-3">
                {pastSessions.map(session => (
                  <Card key={session.id} className="opacity-80">
                    <CardContent className="py-4">
                      <div className="flex items-center gap-3">
                        <div className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${
                          session.status === 'completed' 
                            ? 'bg-success/10' 
                            : session.status === 'cancelled'
                              ? 'bg-destructive/10'
                              : 'bg-muted'
                        }`}>
                          {session.status === 'completed' ? (
                            <CheckCircle2 className="w-5 h-5 text-success" />
                          ) : session.status === 'cancelled' ? (
                            <XCircle className="w-5 h-5 text-destructive" />
                          ) : (
                            <Clock className="w-5 h-5 text-muted-foreground" />
                          )}
                        </div>
                        
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-medium text-foreground">
                              {MONTH_NAMES[session.month_number]} {session.year}
                            </span>
                            {getStatusBadge(session)}
                          </div>
                          {session.scheduled_date && (
                            <p className="text-sm text-muted-foreground">
                              {format(new Date(session.scheduled_date), "d MMMM yyyy", { locale: it })}
                            </p>
                          )}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </section>
          )}

          {/* Info Card */}
          <Card className="bg-muted/30">
            <CardContent className="py-4">
              <h3 className="font-medium text-foreground mb-2">
                ℹ️ Come funziona
              </h3>
              <ul className="text-sm text-muted-foreground space-y-1">
                <li>• Ogni mese il gruppo si riunisce per una sessione di role play</li>
                <li>• Il tutor del gruppo fissa la data e condivide il link Teams</li>
                <li>• Riceverai una notifica 48 ore prima della sessione</li>
                <li>• Dopo la sessione, il tutor compila un report per PCA</li>
              </ul>
            </CardContent>
          </Card>
        </div>
      </ScrollArea>
    </div>
  );
};

export default RolePlay;
