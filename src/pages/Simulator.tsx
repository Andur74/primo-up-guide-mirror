import { useState, useEffect, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { ScrollArea } from "@/components/ui/scroll-area";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { toast } from "sonner";
import { format } from "date-fns";
import { it } from "date-fns/locale";
import { 
  Gamepad2, 
  Play, 
  Send, 
  User, 
  Bot, 
  Target,
  Calendar,
  CheckCircle2,
  XCircle,
  Clock,
  ArrowLeft,
  Loader2,
  Trophy,
  Wallet,
  Dumbbell,
  AlertCircle,
  Info
} from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  useActiveContest,
  useSimulatorPhases,
  useUserSimulatorSessions,
  useSimulatorSession,
  useStartSimulation,
  useSendSimulatorMessage,
  useUserWallet,
  useContestLeaderboard,
  SimulatorPhase,
} from "@/hooks/useSimulator";
import { useAuth } from "@/contexts/AuthContext";

type ViewState = "loading" | "mode_selection" | "simulation" | "result";

const MAX_TURNS = 5;

const Simulator = () => {
  const { sessionId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  
  const { data: activeContest, isLoading: contestLoading } = useActiveContest();
  const { data: phases, isLoading: phasesLoading } = useSimulatorPhases();
  const { data: userSessions, isLoading: sessionsLoading } = useUserSimulatorSessions();
  const { data: currentSession, isLoading: sessionLoading, refetch: refetchSession } = useSimulatorSession(sessionId);
  const { data: userWallet } = useUserWallet(activeContest?.id);
  const { data: leaderboard } = useContestLeaderboard(activeContest?.id);
  
  const startSimulation = useStartSimulation();
  const sendMessage = useSendSimulatorMessage();

  const [viewState, setViewState] = useState<ViewState>("loading");
  const [selectedMode, setSelectedMode] = useState<"contest" | "training">("contest");
  const [selectedPhaseNumber, setSelectedPhaseNumber] = useState<number>(1);
  const [message, setMessage] = useState("");
  const [lastResult, setLastResult] = useState<{
    outcome: "ok" | "ko";
    feedback: string;
    walletUpdated: boolean;
  } | null>(null);
  const [showStartDialog, setShowStartDialog] = useState(false);
  const [pendingStartMode, setPendingStartMode] = useState<"contest" | "training">("contest");
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Determine view state
  useEffect(() => {
    if (contestLoading || phasesLoading || sessionsLoading) {
      setViewState("loading");
    } else if (sessionId && currentSession) {
      if (currentSession.status === "completed") {
        setLastResult({
          outcome: currentSession.outcome || "ko",
          feedback: currentSession.feedback || "",
          walletUpdated: false,
        });
        setViewState("result");
      } else {
        setViewState("simulation");
      }
    } else {
      setViewState("mode_selection");
    }
  }, [contestLoading, phasesLoading, sessionsLoading, sessionId, currentSession]);

  // Set default selected phase based on mode and contest
  useEffect(() => {
    if (selectedMode === "contest" && activeContest?.enabled_phase_numbers?.length) {
      setSelectedPhaseNumber(activeContest.enabled_phase_numbers[0]);
    } else if (phases?.length) {
      setSelectedPhaseNumber(1);
    }
  }, [selectedMode, activeContest, phases]);

  // Scroll to bottom on new messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [currentSession?.turns]);

  // Calculate remaining attempts for contest mode
  const contestSessions = userSessions?.filter(
    s => s.contest_id === activeContest?.id && s.mode === "contest"
  ) || [];
  const attemptsUsed = contestSessions.length;
  const maxAttempts = activeContest?.max_attempts_per_user || 3;
  const remainingAttempts = Math.max(0, maxAttempts - attemptsUsed);

  // Get enabled phases for contest
  const enabledPhaseNumbers = activeContest?.enabled_phase_numbers || [1, 2, 3, 4, 5];
  const contestPhases = phases?.filter(p => enabledPhaseNumbers.includes(p.phase_number)) || [];

  // Get user's position in leaderboard
  const userRank = leaderboard?.findIndex(w => w.user_id === user?.id);
  const userPosition = userRank !== undefined && userRank >= 0 ? userRank + 1 : null;

  const handleStartSimulation = async () => {
    const phaseToUse = selectedPhaseNumber;
    const modeToUse = selectedMode;
    const contestId = modeToUse === "contest" ? activeContest?.id : undefined;

    // Validate contest mode
    if (modeToUse === "contest") {
      if (!activeContest) {
        toast.error("Nessun contest attivo");
        return;
      }
      if (remainingAttempts <= 0) {
        toast.error("Tentativi esauriti");
        return;
      }
      if (!enabledPhaseNumbers.includes(phaseToUse)) {
        toast.error("Fase non abilitata per questo contest");
        return;
      }
    }

    try {
      const session = await startSimulation.mutateAsync({
        mode: modeToUse,
        phaseNumber: phaseToUse,
        contestId,
      });
      navigate(`/simulator/${session.id}`);
    } catch (error: any) {
      toast.error(error.message || "Errore nell'avvio della simulazione");
    }
  };

  const handleSendMessage = async () => {
    if (!message.trim() || !sessionId || sendMessage.isPending) return;

    try {
      const result = await sendMessage.mutateAsync({
        sessionId,
        userMessage: message.trim(),
      });
      
      setMessage("");

      if (result.simulation_complete) {
        setLastResult({
          outcome: result.outcome || "ko",
          feedback: result.feedback || "",
          walletUpdated: result.wallet_updated || false,
        });
        setViewState("result");
        // Refetch session to get updated data
        refetchSession();
      }
    } catch (error) {
      toast.error("Errore nell'invio del messaggio");
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const getPhaseByNumber = (num: number): SimulatorPhase | undefined => {
    return phases?.find(p => p.phase_number === num);
  };

  // Handle confirmed start from dialog
  const handleConfirmedStart = async () => {
    setShowStartDialog(false);
    
    if (pendingStartMode === "contest" && activeContest) {
      const firstEnabledPhase = activeContest.enabled_phase_numbers?.[0] || 1;
      try {
        const session = await startSimulation.mutateAsync({
          mode: "contest",
          phaseNumber: firstEnabledPhase,
          contestId: activeContest.id,
        });
        navigate(`/simulator/${session.id}`);
      } catch (error: any) {
        toast.error(error.message || "Errore nell'avvio della simulazione");
      }
    } else if (pendingStartMode === "training") {
      handleStartSimulation();
    }
  };

  // Render the start dialog (always mounted, controlled by state)
  const startDialogElement = (
    <AlertDialog open={showStartDialog} onOpenChange={setShowStartDialog}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle className="flex items-center gap-2">
            <Info className="w-5 h-5 text-primary" />
            Prima di iniziare
          </AlertDialogTitle>
          <AlertDialogDescription asChild>
            <div className="space-y-3">
              <p>
                La simulazione consiste in una conversazione di <strong>{MAX_TURNS} turni</strong> con un paziente virtuale.
              </p>
              <Alert className="border-primary/30 bg-primary/5">
                <Info className="h-4 w-4 text-primary" />
                <AlertDescription className="text-foreground">
                  Dopo il 5° turno, l'AI valuterà la tua performance e fornirà un esito (OK/KO) con feedback.
                </AlertDescription>
              </Alert>
              {pendingStartMode === "contest" && (
                <p className="text-sm text-muted-foreground">
                  ⚠️ In modalità Contest, ogni tentativo consuma uno dei tuoi tentativi disponibili.
                </p>
              )}
            </div>
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Annulla</AlertDialogCancel>
          <AlertDialogAction onClick={handleConfirmedStart}>
            <Play className="w-4 h-4 mr-2" />
            Inizia Simulazione
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );

  // Loading state
  if (viewState === "loading") {
    return (
      <div className="flex flex-col h-full p-4 space-y-4">
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  // MODE SELECTION VIEW
  if (viewState === "mode_selection") {
    return (
      <>
        {startDialogElement}
        <div className="flex flex-col h-full">
        {/* Header */}
        <div className="border-b border-border bg-card px-4 py-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
              <Gamepad2 className="w-5 h-5 text-primary" />
            </div>
            <div>
              <h1 className="text-lg font-semibold">Egoless Training</h1>
              <p className="text-xs text-muted-foreground">Allenati con il role play AI</p>
            </div>
          </div>
        </div>

        <ScrollArea className="flex-1 p-4">
          <div className="space-y-4 max-w-lg mx-auto">
            
            {/* Mode Cards */}
            <div className="space-y-4">
              {/* Contest Mode Card - Click to start immediately */}
              {activeContest && (
                <Card 
                  className={`cursor-pointer transition-all hover:border-primary/50 ${
                    remainingAttempts <= 0 ? "opacity-60" : ""
                  }`}
                  onClick={() => {
                    if (remainingAttempts > 0 && !startSimulation.isPending) {
                      setPendingStartMode("contest");
                      setShowStartDialog(true);
                    }
                  }}
                >
                  <CardHeader className="pb-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Trophy className="w-5 h-5 text-amber-500" />
                        <CardTitle className="text-base">Modalità Contest</CardTitle>
                      </div>
                      <Badge className="bg-chart-2 text-white">Attivo</Badge>
                    </div>
                    <CardDescription>{activeContest.title}</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div className="flex items-center gap-4 text-sm">
                      <div className="flex items-center gap-1 text-muted-foreground">
                        <Calendar className="w-4 h-4" />
                        <span>Fino al {format(new Date(activeContest.end_date), "d MMM", { locale: it })}</span>
                      </div>
                      <div className="flex items-center gap-1 text-muted-foreground">
                        <Target className="w-4 h-4" />
                        <span>Fase {enabledPhaseNumbers.join(", ")}</span>
                      </div>
                    </div>
                    
                    {/* Attempts and Wallet */}
                    <div className="grid grid-cols-2 gap-3">
                      <div className="bg-muted/50 rounded-lg p-3 overflow-hidden">
                        <div className="flex items-center gap-2 mb-2">
                          <Target className="w-4 h-4 text-muted-foreground shrink-0" />
                          <span className="text-xs text-muted-foreground">Tentativi</span>
                        </div>
                        <div className="flex items-center gap-1.5 flex-wrap">
                          {Array.from({ length: maxAttempts }).map((_, i) => (
                            <div 
                              key={i}
                              className={`w-4 h-4 rounded-full shrink-0 ${
                                i < attemptsUsed 
                                  ? "bg-muted-foreground/50" 
                                  : "bg-primary"
                              }`}
                            />
                          ))}
                        </div>
                        <p className="text-sm font-medium mt-2">
                          {remainingAttempts}/{maxAttempts} rimasti
                        </p>
                      </div>
                      <div className="bg-muted/50 rounded-lg p-3 overflow-hidden">
                        <div className="flex items-center gap-2 mb-2">
                          <Wallet className="w-4 h-4 text-muted-foreground shrink-0" />
                          <span className="text-xs text-muted-foreground">Portafoglio</span>
                        </div>
                        <p className="text-2xl font-bold text-chart-2">
                          {userWallet?.total_amount?.toFixed(0) || 0} pt
                        </p>
                      </div>
                    </div>

                    {/* Ranking */}
                    {userPosition && (
                      <div className="flex items-center gap-2 text-sm">
                        <Trophy className="w-4 h-4 text-amber-500" />
                        <span>Posizione in classifica: <strong>#{userPosition}</strong></span>
                      </div>
                    )}

                    {remainingAttempts <= 0 ? (
                      <div className="flex items-center gap-2 text-destructive text-sm">
                        <AlertCircle className="w-4 h-4" />
                        <span>Tentativi esauriti per questo contest</span>
                      </div>
                    ) : (
                      <div className="flex items-center justify-center gap-2 pt-2">
                        {startSimulation.isPending && selectedMode === "contest" ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <>
                            <Play className="w-4 h-4 text-primary" />
                            <span className="text-primary font-medium">Clicca per iniziare</span>
                          </>
                        )}
                      </div>
                    )}
                  </CardContent>
                </Card>
              )}

              {/* Training Mode Card */}
              <Card 
                className={`cursor-pointer transition-all ${
                  selectedMode === "training" 
                    ? "border-primary ring-2 ring-primary/20" 
                    : "hover:border-muted-foreground/50"
                }`}
                onClick={() => setSelectedMode("training")}
              >
                <CardHeader className="pb-2">
                  <div className="flex items-center gap-2">
                    <Dumbbell className="w-5 h-5 text-blue-500" />
                    <CardTitle className="text-base">Allenamento Libero</CardTitle>
                  </div>
                  <CardDescription>
                    Pratica senza limiti su qualsiasi fase
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground">
                    ✓ Nessun limite di tentativi<br />
                    ✓ Tutte le 5 fasi disponibili<br />
                    ✓ Feedback formativo<br />
                    ✓ 5 turni di conversazione per sessione
                  </p>
                </CardContent>
              </Card>
            </div>

            {/* Phase Selection - Only for Training Mode */}
            {selectedMode === "training" && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-base flex items-center gap-2">
                    <Target className="w-5 h-5" />
                    Scegli la Fase
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <RadioGroup 
                    value={String(selectedPhaseNumber)} 
                    onValueChange={(v) => setSelectedPhaseNumber(Number(v))}
                  >
                    {phases?.map((phase) => (
                      <div key={phase.id} className="flex items-start space-x-3 py-2">
                        <RadioGroupItem 
                          value={String(phase.phase_number)} 
                          id={`phase-${phase.phase_number}`}
                        />
                        <Label 
                          htmlFor={`phase-${phase.phase_number}`}
                          className="flex-1 cursor-pointer"
                        >
                          <div className="flex items-center gap-2">
                            <Badge variant="outline" className="w-6 h-6 rounded-full flex items-center justify-center p-0 text-xs">
                              {phase.phase_number}
                            </Badge>
                            <span className="font-medium">{phase.name}</span>
                          </div>
                          {phase.objective && (
                            <p className="text-sm text-muted-foreground mt-1">
                              {phase.objective}
                            </p>
                          )}
                        </Label>
                      </div>
                    ))}
                  </RadioGroup>
                </CardContent>
              </Card>
            )}

            {/* Start Button - Only for Training Mode */}
            {selectedMode === "training" && (
              <Button 
                className="w-full" 
                size="lg"
                onClick={() => {
                  setPendingStartMode("training");
                  setShowStartDialog(true);
                }}
                disabled={startSimulation.isPending}
              >
                {startSimulation.isPending ? (
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                ) : (
                  <Play className="w-4 h-4 mr-2" />
                )}
                Avvia Allenamento
              </Button>
            )}

            {/* Mini Leaderboard */}
            {activeContest && leaderboard && leaderboard.length > 0 && (
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-base flex items-center gap-2">
                    <Trophy className="w-5 h-5 text-amber-500" />
                    Classifica Contest
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  {leaderboard.slice(0, 5).map((entry, index) => (
                    <div 
                      key={entry.id}
                      className={`flex items-center justify-between p-2 rounded-lg ${
                        entry.user_id === user?.id 
                          ? "bg-primary/10 border border-primary/30" 
                          : "bg-muted/50"
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <span className={`w-6 text-center font-bold ${
                          index === 0 ? "text-amber-500" :
                          index === 1 ? "text-gray-400" :
                          index === 2 ? "text-amber-700" : ""
                        }`}>
                          {index === 0 ? "🥇" : index === 1 ? "🥈" : index === 2 ? "🥉" : `#${index + 1}`}
                        </span>
                        <span className="text-sm font-medium">
                          {entry.user?.first_name || "Utente"} {entry.user?.last_name?.[0] || ""}
                          {entry.user_id === user?.id && " (Tu)"}
                        </span>
                      </div>
                      <div className="flex items-center gap-3 text-sm">
                        <span className="font-semibold text-chart-2">{entry.total_amount} pt</span>
                        <span className="text-muted-foreground text-xs">
                          {entry.ok_count}✓ {entry.ko_count}✗
                        </span>
                      </div>
                    </div>
                  ))}
                </CardContent>
              </Card>
            )}
          </div>
        </ScrollArea>
        </div>
      </>
    );
  }

  // SIMULATION VIEW
  if (viewState === "simulation" && sessionId && currentSession) {
    const turns = currentSession.turns || [];
    const currentTurn = turns.length;
    const selectedPhase = getPhaseByNumber(currentSession.phase_number);
    const isContestMode = currentSession.mode === "contest";

    return (
      <div className="flex flex-col h-full">
        {/* Header */}
        <div className="border-b border-border bg-card px-4 py-3">
          <div className="flex items-center gap-3">
            <Button
              variant="ghost"
              size="icon"
              className="shrink-0"
              onClick={() => navigate("/simulator")}
            >
              <ArrowLeft className="w-5 h-5" />
            </Button>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <Badge variant={isContestMode ? "default" : "secondary"} className="text-xs">
                  {isContestMode ? "Contest" : "Training"}
                </Badge>
                <span className="font-medium text-sm truncate">
                  Fase {currentSession.phase_number}: {selectedPhase?.name || ""}
                </span>
              </div>
              <div className="flex items-center gap-2 mt-1">
                <span className="text-xs text-muted-foreground">
                  Turno {currentTurn + 1} di {MAX_TURNS}
                </span>
                <Progress value={((currentTurn) / MAX_TURNS) * 100} className="h-1.5 flex-1 max-w-24" />
              </div>
            </div>
          </div>
        </div>

        {/* Messages */}
        <ScrollArea className="flex-1 p-4">
          <div className="space-y-4 max-w-lg mx-auto">
            {turns.length === 0 && (
              <div className="text-center py-8">
                <Bot className="w-12 h-12 mx-auto text-muted-foreground mb-3" />
                <p className="text-muted-foreground">
                  Inizia la conversazione con il paziente
                </p>
                {selectedPhase?.objective && (
                  <p className="text-sm text-primary mt-2">
                    🎯 {selectedPhase.objective}
                  </p>
                )}
              </div>
            )}

            {turns.map((turn) => (
              <div key={turn.id}>
                {/* User message */}
                <div className="flex justify-end mb-3">
                  <div className="flex items-start gap-2 max-w-[85%]">
                    <div className="bg-primary text-primary-foreground rounded-2xl rounded-tr-sm px-4 py-2">
                      <p className="text-sm whitespace-pre-wrap">{turn.user_message}</p>
                    </div>
                    <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                      <User className="w-4 h-4 text-primary" />
                    </div>
                  </div>
                </div>

                {/* AI response */}
                <div className="flex justify-start mb-3">
                  <div className="flex items-start gap-2 max-w-[85%]">
                    <div className="w-8 h-8 rounded-full bg-muted flex items-center justify-center shrink-0">
                      <Bot className="w-4 h-4" />
                    </div>
                    <div className="bg-muted rounded-2xl rounded-tl-sm px-4 py-2">
                      <p className="text-sm whitespace-pre-wrap">{turn.ai_response}</p>
                    </div>
                  </div>
                </div>
              </div>
            ))}

            {/* Loading indicator */}
            {sendMessage.isPending && (
              <div className="flex justify-start">
                <div className="flex items-start gap-2">
                  <div className="w-8 h-8 rounded-full bg-muted flex items-center justify-center">
                    <Bot className="w-4 h-4" />
                  </div>
                  <div className="bg-muted rounded-2xl px-4 py-3">
                    <Loader2 className="w-4 h-4 animate-spin" />
                  </div>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>
        </ScrollArea>

        {/* Input */}
        <div className="border-t border-border bg-card p-4">
          <div className="flex gap-2 max-w-lg mx-auto">
            <Textarea
              placeholder="Scrivi la tua risposta al paziente..."
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              onKeyDown={handleKeyPress}
              className="resize-none min-h-[44px] max-h-32"
              rows={1}
              disabled={sendMessage.isPending}
            />
            <Button 
              size="icon" 
              onClick={handleSendMessage}
              disabled={!message.trim() || sendMessage.isPending}
            >
              {sendMessage.isPending ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Send className="w-4 h-4" />
              )}
            </Button>
          </div>
        </div>
      </div>
    );
  }

  // RESULT VIEW
  if (viewState === "result" && currentSession) {
    const isOk = lastResult?.outcome === "ok" || currentSession.outcome === "ok";
    const feedback = lastResult?.feedback || currentSession.feedback || "";
    const isContestMode = currentSession.mode === "contest";

    return (
      <div className="flex flex-col h-full">
        {/* Header */}
        <div className="border-b border-border bg-card px-4 py-3">
          <div className="flex items-center gap-3">
            <Button
              variant="ghost"
              size="icon"
              className="shrink-0"
              onClick={() => navigate("/simulator")}
            >
              <ArrowLeft className="w-5 h-5" />
            </Button>
            <div className="flex items-center gap-2">
              {isOk ? (
                <CheckCircle2 className="w-5 h-5 text-chart-2" />
              ) : (
                <XCircle className="w-5 h-5 text-destructive" />
              )}
              <span className="font-semibold">Simulazione Completata</span>
            </div>
          </div>
        </div>

        <ScrollArea className="flex-1 p-4">
          <div className="max-w-lg mx-auto space-y-4">
            {/* Outcome Card */}
            <Card className={isOk ? "border-chart-2" : "border-destructive"}>
              <CardContent className="pt-6 text-center">
                {isOk ? (
                  <div className="w-16 h-16 rounded-full bg-chart-2/10 flex items-center justify-center mx-auto mb-4">
                    <CheckCircle2 className="w-8 h-8 text-chart-2" />
                  </div>
                ) : (
                  <div className="w-16 h-16 rounded-full bg-destructive/10 flex items-center justify-center mx-auto mb-4">
                    <XCircle className="w-8 h-8 text-destructive" />
                  </div>
                )}
                <h2 className={`text-2xl font-bold mb-2 ${isOk ? "text-chart-2" : "text-destructive"}`}>
                  {isOk ? "ESITO: OK" : "ESITO: KO"}
                </h2>
                <p className="text-muted-foreground">{feedback}</p>

                {isContestMode && isOk && (
                  <div className="mt-4 p-3 bg-chart-2/10 rounded-lg">
                    <p className="text-chart-2 font-medium">
                      +€{activeContest?.reward_amount || 100} aggiunti al portafoglio!
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Stats Card */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Riepilogo</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Modalità</span>
                  <Badge variant={isContestMode ? "default" : "secondary"}>
                    {isContestMode ? "Contest" : "Allenamento"}
                  </Badge>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Fase</span>
                  <span>Fase {currentSession.phase_number}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Turni completati</span>
                  <span>{MAX_TURNS}/{MAX_TURNS}</span>
                </div>
                {isContestMode && userWallet && (
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Portafoglio totale</span>
                    <span className="font-semibold text-chart-2">€{userWallet.total_amount}</span>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Actions */}
            <div className="space-y-2">
              <Button 
                className="w-full" 
                onClick={() => navigate("/simulator")}
              >
                <Play className="w-4 h-4 mr-2" />
                Nuova Simulazione
              </Button>
              {sessionId && currentSession.turns && (
                <Button 
                  variant="outline"
                  className="w-full" 
                  onClick={() => {
                    setViewState("simulation");
                  }}
                >
                  <Clock className="w-4 h-4 mr-2" />
                  Rivedi Conversazione
                </Button>
              )}
            </div>
          </div>
        </ScrollArea>
      </div>
    );
  }

  return null;
};

export default Simulator;
