import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Calendar, Video, Clock, CheckCircle, XCircle, Hourglass } from "lucide-react";
import { useRoleplaySessions } from "@/hooks/useEgolessProgram";
import { format, isPast, isFuture, differenceInHours } from "date-fns";
import { it } from "date-fns/locale";

interface GroupMeetingsSectionProps {
  groupId: string;
}

const MONTH_NAMES: Record<number, string> = {
  1: "Gennaio", 2: "Febbraio", 3: "Marzo", 4: "Aprile",
  5: "Maggio", 6: "Giugno", 7: "Luglio", 8: "Agosto",
  9: "Settembre", 10: "Ottobre", 11: "Novembre", 12: "Dicembre"
};

const GroupMeetingsSection = ({ groupId }: GroupMeetingsSectionProps) => {
  const { data: sessions, isLoading } = useRoleplaySessions(groupId);

  const getStatusBadge = (session: NonNullable<typeof sessions>[0]) => {
    if (session.status === 'completed') {
      return (
        <Badge variant="secondary" className="bg-primary/10 text-primary border-primary/20">
          <CheckCircle className="w-3 h-3 mr-1" />
          Completato
        </Badge>
      );
    }
    if (session.status === 'cancelled') {
      return (
        <Badge variant="secondary" className="bg-destructive/10 text-destructive border-destructive/20">
          <XCircle className="w-3 h-3 mr-1" />
          Annullato
        </Badge>
      );
    }

    const sessionDate = new Date(session.scheduled_date);
    if (isPast(sessionDate)) {
      return (
        <Badge variant="secondary" className="bg-muted text-muted-foreground border-border">
          <Hourglass className="w-3 h-3 mr-1" />
          In attesa report
        </Badge>
      );
    }

    const hoursUntil = differenceInHours(sessionDate, new Date());
    if (hoursUntil <= 24 && hoursUntil >= 0) {
      return (
        <Badge variant="default">
          <Clock className="w-3 h-3 mr-1" />
          Imminente
        </Badge>
      );
    }

    return (
      <Badge variant="outline">
        <Calendar className="w-3 h-3 mr-1" />
        Programmato
      </Badge>
    );
  };

  if (isLoading) {
    return (
      <Card>
        <CardHeader className="pb-3">
          <Skeleton className="h-6 w-40" />
        </CardHeader>
        <CardContent>
          <Skeleton className="h-32 w-full" />
        </CardContent>
      </Card>
    );
  }

  if (!sessions || sessions.length === 0) {
    return (
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <Calendar className="w-4 h-4 text-primary" />
            Incontri di Gruppo
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-6 text-muted-foreground">
            <Calendar className="w-10 h-10 mx-auto mb-2 opacity-50" />
            <p className="text-sm">Nessun incontro programmato</p>
            <p className="text-xs mt-1">Gli incontri verranno fissati dal tutor</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  // Split into upcoming and past
  const now = new Date();
  const upcomingSessions = sessions
    .filter(s => s.status === 'scheduled' && isFuture(new Date(s.scheduled_date)))
    .sort((a, b) => new Date(a.scheduled_date).getTime() - new Date(b.scheduled_date).getTime());
  
  const pastSessions = sessions
    .filter(s => s.status !== 'scheduled' || isPast(new Date(s.scheduled_date)))
    .sort((a, b) => new Date(b.scheduled_date).getTime() - new Date(a.scheduled_date).getTime());

  return (
    <div className="space-y-4">
      {/* Upcoming Sessions */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <Calendar className="w-4 h-4 text-primary" />
            Prossimi Incontri
            {upcomingSessions.length > 0 && (
              <Badge variant="secondary" className="ml-2">{upcomingSessions.length}</Badge>
            )}
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-0">
          {upcomingSessions.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-4">
              Nessun incontro in programma
            </p>
          ) : (
            <div className="space-y-3">
              {upcomingSessions.map(session => (
                <div 
                  key={session.id}
                  className="flex items-center justify-between p-3 rounded-lg border bg-card"
                >
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-medium text-sm">
                        {MONTH_NAMES[session.month_number]} {session.year}
                      </span>
                      {getStatusBadge(session)}
                    </div>
                    <p className="text-sm text-muted-foreground">
                      {format(new Date(session.scheduled_date), "EEEE d MMMM, HH:mm", { locale: it })}
                    </p>
                  </div>
                  {session.teams_link && (
                    <Button
                      size="sm"
                      variant="outline"
                      asChild
                      className="ml-3 shrink-0"
                    >
                      <a href={session.teams_link} target="_blank" rel="noopener noreferrer">
                        <Video className="w-4 h-4 mr-1" />
                        Teams
                      </a>
                    </Button>
                  )}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Past Sessions */}
      {pastSessions.length > 0 && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm text-muted-foreground flex items-center gap-2">
              Incontri Passati
              <Badge variant="outline" className="ml-2">{pastSessions.length}</Badge>
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            <div className="space-y-2">
              {pastSessions.map(session => (
                <div 
                  key={session.id}
                  className="flex items-center justify-between p-2 rounded-lg bg-muted/50"
                >
                  <div className="flex items-center gap-3">
                    <span className="text-sm font-medium">
                      {MONTH_NAMES[session.month_number]} {session.year}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {format(new Date(session.scheduled_date), "d MMM yyyy", { locale: it })}
                    </span>
                  </div>
                  {getStatusBadge(session)}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default GroupMeetingsSection;
