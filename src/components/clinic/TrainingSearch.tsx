import { useState, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { Search, GraduationCap, Building2, Calendar, Clock, MapPin, User, HelpCircle, CheckCircle2, ClipboardCheck } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { useTrainingSearch, TrainingEvent } from "@/hooks/useTrainingEvents";
import { useUserTrainingEvents, UserTrainingMatch } from "@/hooks/useUserTrainingEvents";
import { usePendingFeedback, useAwaitingFeedbackForm } from "@/hooks/useTrainingFeedback";
import { useAuth } from "@/contexts/AuthContext";
import { format, parseISO, isPast } from "date-fns";
import { it } from "date-fns/locale";
import { cn } from "@/lib/utils";
import TrainingConfirmDialog from "@/components/feedback/TrainingConfirmDialog";

interface TrainingEventCardProps {
  event: TrainingEvent;
  matchType?: "exact" | "partial";
  matchedParticipant?: string;
}

const TrainingEventCard = ({ event, matchType, matchedParticipant }: TrainingEventCardProps) => {
  const isAula = event.event_type === "aula";
  const isPartialMatch = matchType === "partial";

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className={cn(
        "p-4 rounded-xl border-2 relative",
        isAula
          ? "bg-blue-500/10 border-blue-500/30"
          : "bg-emerald-500/10 border-emerald-500/30",
        isPartialMatch && "border-dashed border-warning/50 bg-warning/5"
      )}
    >
      {/* Match indicator */}
      {matchType && (
        <div className="absolute top-2 right-2">
          {isPartialMatch ? (
            <Badge variant="outline" className="bg-warning/20 text-warning border-warning/40 text-xs">
              <HelpCircle className="w-3 h-3 mr-1" />
              Verifica nome
            </Badge>
          ) : (
            <Badge variant="outline" className="bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 border-emerald-500/40 text-xs">
              <CheckCircle2 className="w-3 h-3 mr-1" />
              Confermato
            </Badge>
          )}
        </div>
      )}

      {/* Header */}
      <div className="flex items-center gap-2 mb-3">
        <div
          className={cn(
            "p-2 rounded-lg",
            isAula ? "bg-blue-500/20" : "bg-emerald-500/20"
          )}
        >
          {isAula ? (
            <GraduationCap className={cn("w-5 h-5", "text-blue-600 dark:text-blue-400")} />
          ) : (
            <Building2 className={cn("w-5 h-5", "text-emerald-600 dark:text-emerald-400")} />
          )}
        </div>
        <div className="flex-1 min-w-0">
          <h3
            className={cn(
              "font-semibold",
              isAula
                ? "text-blue-700 dark:text-blue-300"
                : "text-emerald-700 dark:text-emerald-300"
            )}
          >
            Formazione in {isAula ? "AULA" : "CLINICA"}
          </h3>
          {event.clinic_name && (
            <p className="text-sm text-muted-foreground truncate">{event.clinic_name}</p>
          )}
        </div>
      </div>

      {/* Matched participant info */}
      {matchedParticipant && isPartialMatch && (
        <div className="mb-3 p-2 bg-warning/10 rounded-lg text-sm">
          <span className="text-muted-foreground">Nome registrato: </span>
          <span className="font-medium text-warning">{matchedParticipant}</span>
        </div>
      )}

      {/* Details */}
      <div className="space-y-2 text-sm">
        <div className="flex items-center gap-2 text-foreground">
          <Calendar className="w-4 h-4 text-muted-foreground" />
          <span className="font-medium">
            {format(parseISO(event.event_date), "EEEE d MMMM yyyy", { locale: it })}
          </span>
        </div>

        <div className="flex items-center gap-2 text-foreground">
          <Clock className="w-4 h-4 text-muted-foreground" />
          <span>
            {event.start_time.slice(0, 5)} - {event.end_time.slice(0, 5)}
          </span>
        </div>

        <div className="flex items-center gap-2 text-foreground">
          <MapPin className="w-4 h-4 text-muted-foreground" />
          <span>{event.location}</span>
        </div>

        <div className="flex items-center gap-2 text-foreground">
          <User className="w-4 h-4 text-muted-foreground" />
          <span>Formatore: {event.trainer}</span>
        </div>

        {event.notes && (
          <p className="mt-2 text-muted-foreground italic">
            📝 {event.notes}
          </p>
        )}
      </div>
    </motion.div>
  );
};

const TrainingSearch = () => {
  const [searchQuery, setSearchQuery] = useState("");
  const [submittedQuery, setSubmittedQuery] = useState("");
  const { events, isLoading } = useTrainingSearch(submittedQuery);
  const { profile, user } = useAuth();
  const { matches: userMatches, isLoading: isLoadingUser, userFullName } = useUserTrainingEvents(
    profile?.first_name,
    profile?.last_name
  );
  const { data: pendingFeedback = [] } = usePendingFeedback();
  const { data: awaitingForm = [] } = useAwaitingFeedbackForm();
  
  const [searchParams] = useSearchParams();
  const [confirmDialogOpen, setConfirmDialogOpen] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState<any>(null);
  const [selectedFeedbackId, setSelectedFeedbackId] = useState<string | null>(null);

  // Check URL for confirm-training param - add delay for mobile loading
  useEffect(() => {
    const confirmTrainingId = searchParams.get("confirm-training");
    if (!confirmTrainingId) return;
    
    // Immediate check
    const checkAndOpenDialog = () => {
      if (pendingFeedback.length > 0) {
        const pending = pendingFeedback.find((p: any) => p.training_event_id === confirmTrainingId);
        if (pending) {
          setSelectedEvent(pending.training_events);
          setSelectedFeedbackId(pending.id);
          setConfirmDialogOpen(true);
          return true;
        }
      }
      return false;
    };
    
    // Try immediately
    if (checkAndOpenDialog()) return;
    
    // Retry after a short delay for mobile (data may not be loaded yet)
    const timer = setTimeout(() => {
      checkAndOpenDialog();
    }, 1000);
    
    return () => clearTimeout(timer);
  }, [searchParams, pendingFeedback]);

  const handleConfirmClick = (match: UserTrainingMatch) => {
    // Find pending feedback for this event
    const pending = pendingFeedback.find((p: any) => p.training_event_id === match.event.id);
    if (pending) {
      setSelectedEvent(match.event);
      setSelectedFeedbackId(pending.id);
      setConfirmDialogOpen(true);
    }
  };

  const handleSearch = () => {
    setSubmittedQuery(searchQuery.trim());
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      handleSearch();
    }
  };

  // Check if event needs confirmation
  const needsConfirmation = (eventId: string) => {
    return pendingFeedback.some((p: any) => p.training_event_id === eventId);
  };

  // Check if awaiting form
  const isAwaitingForm = (eventId: string) => {
    return awaitingForm.some((p: any) => p.training_event_id === eventId);
  };

  return (
    <div className="space-y-6">
      {/* User's Training Events - Automatic Section */}
      {userFullName && (
        <Card className="border-2 border-primary/30 shadow-lg bg-gradient-to-br from-primary/5 to-secondary/5">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-lg">
              <GraduationCap className="w-5 h-5 text-primary" />
              Le tue sessioni di formazione
            </CardTitle>
            <p className="text-sm text-muted-foreground">
              Formazioni assegnate a <span className="font-medium text-foreground">{userFullName}</span>
            </p>
          </CardHeader>
          <CardContent className="space-y-4">
            <AnimatePresence mode="wait">
              {isLoadingUser && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="text-center py-6 text-muted-foreground"
                >
                  <div className="animate-spin w-6 h-6 border-2 border-primary border-t-transparent rounded-full mx-auto mb-2" />
                  Caricamento...
                </motion.div>
              )}

              {!isLoadingUser && userMatches.length === 0 && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="text-center py-6 text-muted-foreground"
                >
                  <Calendar className="w-10 h-10 mx-auto mb-3 opacity-30" />
                  <p>Nessuna formazione programmata al momento</p>
                  <p className="text-sm mt-1">Verrai notificato quando sarai assegnato</p>
                </motion.div>
              )}

              {!isLoadingUser && userMatches.length > 0 && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="space-y-4"
                >
                  {userMatches.map((match) => {
                    const eventDate = parseISO(match.event.event_date);
                    const isPastEvent = isPast(eventDate);
                    const needsConfirm = needsConfirmation(match.event.id);
                    const awaiting = isAwaitingForm(match.event.id);

                    return (
                      <div key={match.event.id} className="space-y-2">
                        <TrainingEventCard
                          event={match.event}
                          matchType={match.matchType}
                          matchedParticipant={match.matchedParticipant}
                        />
                        {isPastEvent && needsConfirm && (
                          <Button
                            onClick={() => handleConfirmClick(match)}
                            className="w-full"
                            variant="default"
                          >
                            <ClipboardCheck className="w-4 h-4 mr-2" />
                            Conferma partecipazione
                          </Button>
                        )}
                        {awaiting && (
                          <Button
                            onClick={() => {
                              const fb = awaitingForm.find((p: any) => p.training_event_id === match.event.id);
                              if (fb) window.location.href = `/feedback/${fb.id}`;
                            }}
                            className="w-full"
                            variant="secondary"
                          >
                            <ClipboardCheck className="w-4 h-4 mr-2" />
                            Compila questionario
                          </Button>
                        )}
                      </div>
                    );
                  })}
                </motion.div>
              )}
            </AnimatePresence>
          </CardContent>
        </Card>
      )}

      {/* Separator */}
      <Separator />

      {/* Search Section - Available to Everyone */}
      <Card className="border-0 shadow-lg">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <Search className="w-5 h-5 text-muted-foreground" />
            Cerca altre formazioni
          </CardTitle>
          <p className="text-sm text-muted-foreground">
            Cerca le sessioni di formazione di altri colleghi o cliniche
          </p>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Search Input */}
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Cerca per nome..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={handleKeyDown}
                className="pl-10"
              />
            </div>
            <Button onClick={handleSearch} disabled={!searchQuery.trim()}>
              Cerca
            </Button>
          </div>

          {/* Results */}
          <AnimatePresence mode="wait">
            {isLoading && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="text-center py-6 text-muted-foreground"
              >
                <div className="animate-spin w-6 h-6 border-2 border-primary border-t-transparent rounded-full mx-auto mb-2" />
                Ricerca in corso...
              </motion.div>
            )}

            {!isLoading && submittedQuery && events.length === 0 && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="text-center py-8 text-muted-foreground"
              >
                <Search className="w-10 h-10 mx-auto mb-3 opacity-30" />
                <p>Nessuna formazione trovata per "{submittedQuery}"</p>
                <p className="text-sm mt-1">Controlla di aver scritto correttamente il nome</p>
              </motion.div>
            )}

            {!isLoading && events.length > 0 && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="space-y-4"
              >
                <p className="text-sm text-muted-foreground">
                  Trovate {events.length} sessioni per "{submittedQuery}":
                </p>
                {events.map((event) => (
                  <TrainingEventCard key={event.id} event={event} />
                ))}
              </motion.div>
            )}
          </AnimatePresence>

          {!submittedQuery && (
            <div className="text-center py-4 text-muted-foreground text-sm">
              <p>Inserisci un nome e clicca "Cerca"</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Confirm Training Dialog */}
      <TrainingConfirmDialog
        open={confirmDialogOpen}
        onOpenChange={setConfirmDialogOpen}
        trainingEvent={selectedEvent}
        feedbackId={selectedFeedbackId}
        userEmail={profile?.email || null}
        userName={userFullName}
        onConfirmed={() => {
          setConfirmDialogOpen(false);
          window.location.reload();
        }}
      />
    </div>
  );
};

export default TrainingSearch;
