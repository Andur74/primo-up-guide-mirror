import { useState, useEffect, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { ScrollArea } from "@/components/ui/scroll-area";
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
  Clock,
  ArrowLeft,
  Loader2
} from "lucide-react";
import {
  useActiveContest,
  useContestActivePhase,
  useUserSimulatorSessions,
  useSimulatorSession,
  useStartSimulation,
  useSendSimulatorMessage,
} from "@/hooks/useSimulator";

type ViewState = "no_contest" | "contest_info" | "simulation" | "complete";

const Simulator = () => {
  const { sessionId } = useParams();
  const navigate = useNavigate();
  
  const { data: activeContest, isLoading: contestLoading } = useActiveContest();
  const { data: activePhase } = useContestActivePhase(activeContest?.active_phase_id);
  const { data: userSessions, isLoading: sessionsLoading } = useUserSimulatorSessions();
  const { data: currentSession, isLoading: sessionLoading } = useSimulatorSession(sessionId);
  
  const startSimulation = useStartSimulation();
  const sendMessage = useSendSimulatorMessage();

  const [viewState, setViewState] = useState<ViewState>("contest_info");
  const [message, setMessage] = useState("");
  const [isComplete, setIsComplete] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Determine view state
  useEffect(() => {
    if (!contestLoading && !activeContest) {
      setViewState("no_contest");
    } else if (sessionId && currentSession) {
      if (currentSession.status === "completed") {
        setViewState("complete");
        setIsComplete(true);
      } else {
        setViewState("simulation");
      }
    } else if (activeContest) {
      setViewState("contest_info");
    }
  }, [activeContest, contestLoading, sessionId, currentSession]);

  // Scroll to bottom on new messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [currentSession?.turns]);

  const handleStartSimulation = async () => {
    if (!activeContest) return;
    
    try {
      const session = await startSimulation.mutateAsync(activeContest.id);
      navigate(`/simulator/${session.id}`);
    } catch (error) {
      toast.error("Errore nell'avvio della simulazione");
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
        setIsComplete(true);
        setViewState("complete");
        toast.success("Simulazione completata!");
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

  // Filter sessions for current contest
  const contestSessions = userSessions?.filter(s => s.contest_id === activeContest?.id) || [];
  const completedSessions = contestSessions.filter(s => s.status === "completed");

  if (contestLoading || sessionsLoading) {
    return (
      <div className="flex flex-col h-full p-4 space-y-4">
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  // NO CONTEST VIEW
  if (viewState === "no_contest") {
    return (
      <div className="flex flex-col items-center justify-center h-full p-6 text-center">
        <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center mb-4">
          <Gamepad2 className="w-8 h-8 text-muted-foreground" />
        </div>
        <h2 className="text-xl font-semibold mb-2">Nessun Contest Attivo</h2>
        <p className="text-muted-foreground max-w-sm">
          Al momento non ci sono contest di simulazione attivi. 
          Torna a controllare più tardi!
        </p>
      </div>
    );
  }

  // CONTEST INFO VIEW
  if (viewState === "contest_info" && activeContest) {
    return (
      <div className="flex flex-col h-full">
        {/* Header */}
        <div className="border-b border-border bg-card px-4 py-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
              <Gamepad2 className="w-5 h-5 text-primary" />
            </div>
            <div>
              <h1 className="text-lg font-semibold">Simulator</h1>
              <p className="text-xs text-muted-foreground">Allenati con il role play AI</p>
            </div>
          </div>
        </div>

        <ScrollArea className="flex-1 p-4">
          <div className="space-y-4 max-w-lg mx-auto">
            {/* Contest Card */}
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <Badge className="bg-chart-2 text-white">Contest Attivo</Badge>
                  <div className="flex items-center gap-1 text-xs text-muted-foreground">
                    <Calendar className="w-3 h-3" />
                    <span>
                      Fino al {format(new Date(activeContest.end_date), "d MMMM", { locale: it })}
                    </span>
                  </div>
                </div>
                <CardTitle className="text-xl mt-2">{activeContest.title}</CardTitle>
                {activeContest.description && (
                  <CardDescription>{activeContest.description}</CardDescription>
                )}
              </CardHeader>
              <CardContent className="space-y-4">
                {activePhase && (
                  <div className="bg-muted/50 rounded-lg p-3">
                    <div className="flex items-center gap-2 mb-1">
                      <Target className="w-4 h-4 text-primary" />
                      <span className="font-medium text-sm">{activePhase.name}</span>
                    </div>
                    {activePhase.objective && (
                      <p className="text-sm text-muted-foreground">
                        {activePhase.objective}
                      </p>
                    )}
                  </div>
                )}
                <Button 
                  className="w-full" 
                  size="lg"
                  onClick={handleStartSimulation}
                  disabled={startSimulation.isPending}
                >
                  {startSimulation.isPending ? (
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  ) : (
                    <Play className="w-4 h-4 mr-2" />
                  )}
                  Avvia Simulazione
                </Button>
              </CardContent>
            </Card>

            {/* Info Card */}
            <Card className="bg-muted/50">
              <CardContent className="pt-4">
                <div className="flex items-start gap-3">
                  <Target className="w-5 h-5 text-primary mt-0.5" />
                  <div className="space-y-1">
                    <p className="font-medium">Come funziona</p>
                    <p className="text-sm text-muted-foreground">
                      Interagirai con un paziente simulato dall'IA. 
                      Rispondi come faresti con un paziente reale e 
                      riceverai una risposta dal "paziente" virtuale.
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Previous Sessions */}
            {completedSessions.length > 0 && (
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-base flex items-center gap-2">
                    <Clock className="w-4 h-4" />
                    Le tue simulazioni
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  {completedSessions.slice(0, 5).map((session) => (
                    <div 
                      key={session.id}
                      className="flex items-center justify-between p-2 rounded-lg bg-muted/50 cursor-pointer hover:bg-muted transition-colors"
                      onClick={() => navigate(`/simulator/${session.id}`)}
                    >
                      <div className="flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 text-chart-2" />
                        <span className="text-sm">
                          {format(new Date(session.started_at), "d MMM, HH:mm", { locale: it })}
                        </span>
                      </div>
                      <Badge variant="outline" className="text-xs">Completata</Badge>
                    </div>
                  ))}
                </CardContent>
              </Card>
            )}
          </div>
        </ScrollArea>
      </div>
    );
  }

  // SIMULATION VIEW
  if ((viewState === "simulation" || viewState === "complete") && sessionId) {
    const turns = currentSession?.turns || [];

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
              {isComplete ? (
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-5 h-5 text-chart-2" />
                  <span className="font-semibold">Simulazione Completata</span>
                </div>
              ) : (
                <>
                  <div className="flex items-center gap-2">
                    <span className="font-medium truncate">{activePhase?.name || "Simulazione"}</span>
                  </div>
                  {activePhase?.objective && (
                    <p className="text-xs text-muted-foreground truncate mt-0.5">
                      🎯 {activePhase.objective}
                    </p>
                  )}
                </>
              )}
            </div>
          </div>
        </div>

        {/* Messages */}
        <ScrollArea className="flex-1 p-4">
          <div className="space-y-4 max-w-lg mx-auto">
            {sessionLoading ? (
              <div className="space-y-4">
                <Skeleton className="h-20 w-3/4" />
                <Skeleton className="h-20 w-3/4 ml-auto" />
              </div>
            ) : (
              <>
                {turns.length === 0 && !isComplete && (
                  <div className="text-center py-8">
                    <Bot className="w-12 h-12 mx-auto text-muted-foreground mb-3" />
                    <p className="text-muted-foreground">
                      Inizia la conversazione con il paziente
                    </p>
                    {activePhase?.objective && (
                      <p className="text-sm text-primary mt-2">
                        Obiettivo: {activePhase.objective}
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
              </>
            )}
          </div>
        </ScrollArea>

        {/* Input */}
        {!isComplete && (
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
        )}

        {/* Completed Footer */}
        {isComplete && (
          <div className="border-t border-border bg-card p-4">
            <div className="max-w-lg mx-auto">
              <Button 
                variant="outline" 
                className="w-full"
                onClick={() => navigate("/simulator")}
              >
                Torna al Simulator
              </Button>
            </div>
          </div>
        )}
      </div>
    );
  }

  return null;
};

export default Simulator;
