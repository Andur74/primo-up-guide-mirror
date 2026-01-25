import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Separator } from "@/components/ui/separator";
import { toast } from "sonner";
import { format } from "date-fns";
import { it } from "date-fns/locale";
import { 
  Plus, 
  Play, 
  Square, 
  Save, 
  Target,
  Calendar,
  Users,
  Loader2,
  Settings
} from "lucide-react";
import {
  useSimulatorContests,
  useActiveContest,
  useSimulatorPhases,
  useCreateContest,
  useUpdateContest,
  useUpdateSimulatorPhase,
  useActivateContest,
  useCloseContest,
  SimulatorContest,
  SimulatorPhase,
} from "@/hooks/useSimulator";

const EgolessSimulatorTab = () => {
  const { data: contests, isLoading: contestsLoading } = useSimulatorContests();
  const { data: activeContest } = useActiveContest();
  const { data: phases, isLoading: phasesLoading } = useSimulatorPhases();

  const createContest = useCreateContest();
  const updateContest = useUpdateContest();
  const updatePhase = useUpdateSimulatorPhase();
  const activateContest = useActivateContest();
  const closeContest = useCloseContest();

  // Form state for new contest
  const [newContest, setNewContest] = useState({
    title: "",
    description: "",
    start_date: "",
    end_date: "",
  });

  // Track which phase is being edited
  const [editingPhases, setEditingPhases] = useState<Record<string, {
    name: string;
    objective: string;
    ai_prompt: string;
  }>>({});

  // Selected phase for activation
  const [selectedPhaseId, setSelectedPhaseId] = useState<string>("");

  const handleCreateContest = async () => {
    if (!newContest.title || !newContest.start_date || !newContest.end_date) {
      toast.error("Compila tutti i campi obbligatori");
      return;
    }

    try {
      await createContest.mutateAsync(newContest);
      toast.success("Contest creato in bozza");
      setNewContest({ title: "", description: "", start_date: "", end_date: "" });
    } catch (error) {
      toast.error("Errore nella creazione del contest");
    }
  };

  const handleActivateContest = async (contest: SimulatorContest) => {
    if (!selectedPhaseId) {
      toast.error("Seleziona una fase da attivare");
      return;
    }

    try {
      await activateContest.mutateAsync({ contestId: contest.id, activePhaseId: selectedPhaseId });
      toast.success("Contest attivato");
      setSelectedPhaseId("");
    } catch (error) {
      toast.error("Errore nell'attivazione");
    }
  };

  const handleCloseContest = async (contest: SimulatorContest) => {
    try {
      await closeContest.mutateAsync(contest.id);
      toast.success("Contest chiuso");
    } catch (error) {
      toast.error("Errore nella chiusura");
    }
  };

  const handlePhaseChange = (phaseId: string, field: string, value: string) => {
    setEditingPhases(prev => ({
      ...prev,
      [phaseId]: {
        ...prev[phaseId],
        [field]: value,
      },
    }));
  };

  const handleSavePhase = async (phaseId: string) => {
    const updates = editingPhases[phaseId];
    if (!updates) return;

    try {
      await updatePhase.mutateAsync({
        id: phaseId,
        name: updates.name,
        objective: updates.objective,
        ai_prompt: updates.ai_prompt || null,
      });
      toast.success("Fase salvata");
    } catch (error) {
      toast.error("Errore nel salvataggio");
    }
  };

  const initPhaseEditing = (phase: SimulatorPhase) => {
    if (!editingPhases[phase.id]) {
      setEditingPhases(prev => ({
        ...prev,
        [phase.id]: {
          name: phase.name,
          objective: phase.objective,
          ai_prompt: phase.ai_prompt || "",
        },
      }));
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "draft":
        return <Badge variant="secondary">Bozza</Badge>;
      case "active":
        return <Badge className="bg-chart-2 text-white">Attivo</Badge>;
      case "closed":
        return <Badge variant="outline">Chiuso</Badge>;
      default:
        return null;
    }
  };

  const getActivePhaseInfo = () => {
    if (!activeContest?.active_phase_id || !phases) return null;
    return phases.find(p => p.id === activeContest.active_phase_id);
  };

  const draftContest = contests?.find(c => c.status === "draft");
  const closedContests = contests?.filter(c => c.status === "closed") || [];
  const activePhase = getActivePhaseInfo();

  if (contestsLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Global Phases Configuration */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Settings className="w-5 h-5" />
            Configurazione Fasi Globali
          </CardTitle>
          <CardDescription>
            Configura le 5 fasi disponibili per tutti i contest. Ogni contest attiverà una sola fase.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {phasesLoading ? (
            <div className="space-y-2">
              {[1, 2, 3, 4, 5].map(i => (
                <Skeleton key={i} className="h-12 w-full" />
              ))}
            </div>
          ) : (
            <Accordion type="single" collapsible className="w-full">
              {phases?.map((phase) => {
                initPhaseEditing(phase);
                const editing = editingPhases[phase.id] || {
                  name: phase.name,
                  objective: phase.objective,
                  ai_prompt: phase.ai_prompt || "",
                };

                return (
                  <AccordionItem key={phase.id} value={phase.id}>
                    <AccordionTrigger className="hover:no-underline">
                      <div className="flex items-center gap-3">
                        <Badge variant="outline" className="w-8 h-8 rounded-full flex items-center justify-center">
                          {phase.phase_number}
                        </Badge>
                        <span className="font-medium">
                          {editing.name || `Fase ${phase.phase_number}`}
                        </span>
                        {editing.objective && (
                          <span className="text-sm text-muted-foreground truncate max-w-[200px]">
                            — {editing.objective}
                          </span>
                        )}
                      </div>
                    </AccordionTrigger>
                    <AccordionContent className="space-y-4 pt-4">
                      <div className="grid gap-2">
                        <Label>Nome Fase</Label>
                        <Input
                          placeholder="Es: Accoglienza"
                          value={editing.name}
                          onChange={(e) => handlePhaseChange(phase.id, "name", e.target.value)}
                        />
                      </div>
                      <div className="grid gap-2">
                        <Label>Obiettivo (visibile al CM)</Label>
                        <Textarea
                          placeholder="Es: Accogli il paziente e fallo sentire a suo agio"
                          value={editing.objective}
                          onChange={(e) => handlePhaseChange(phase.id, "objective", e.target.value)}
                          rows={2}
                        />
                      </div>
                      <div className="grid gap-2">
                        <Label>Prompt IA (istruzioni per l'AI)</Label>
                        <Textarea
                          placeholder="Es: Sei un paziente ansioso alla prima visita. Esprimi preoccupazione per il costo..."
                          value={editing.ai_prompt}
                          onChange={(e) => handlePhaseChange(phase.id, "ai_prompt", e.target.value)}
                          rows={4}
                          className="font-mono text-sm"
                        />
                        <p className="text-xs text-muted-foreground">
                          Questo prompt verrà usato dall'IA per simulare il comportamento del paziente.
                        </p>
                      </div>
                      <Button 
                        onClick={() => handleSavePhase(phase.id)}
                        disabled={updatePhase.isPending}
                      >
                        {updatePhase.isPending ? (
                          <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        ) : (
                          <Save className="w-4 h-4 mr-2" />
                        )}
                        Salva Fase
                      </Button>
                    </AccordionContent>
                  </AccordionItem>
                );
              })}
            </Accordion>
          )}
        </CardContent>
      </Card>

      <Separator />

      {/* Active Contest Card */}
      {activeContest && (
        <Card className="border-chart-2">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Target className="w-5 h-5 text-chart-2" />
                <CardTitle className="text-lg">Contest Attivo</CardTitle>
              </div>
              {getStatusBadge("active")}
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <h3 className="font-semibold text-xl">{activeContest.title}</h3>
              {activeContest.description && (
                <p className="text-muted-foreground mt-1">{activeContest.description}</p>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
              <div className="flex items-center gap-1">
                <Calendar className="w-4 h-4" />
                <span>
                  {format(new Date(activeContest.start_date), "d MMM", { locale: it })} - {" "}
                  {format(new Date(activeContest.end_date), "d MMM yyyy", { locale: it })}
                </span>
              </div>
              {activePhase && (
                <Badge variant="secondary">
                  Fase attiva: {activePhase.name}
                </Badge>
              )}
            </div>
            <Button 
              variant="destructive" 
              onClick={() => handleCloseContest(activeContest)}
              disabled={closeContest.isPending}
            >
              {closeContest.isPending ? (
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              ) : (
                <Square className="w-4 h-4 mr-2" />
              )}
              Chiudi Contest
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Draft Contest or Create New */}
      {!activeContest && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <Plus className="w-5 h-5" />
              {draftContest ? "Contest in Bozza" : "Nuovo Contest"}
            </CardTitle>
            <CardDescription>
              {draftContest 
                ? "Seleziona la fase da attivare e avvia il contest"
                : "Crea un nuovo contest per il Simulator"
              }
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {draftContest ? (
              <>
                <div className="space-y-4">
                  <div>
                    <h3 className="font-semibold">{draftContest.title}</h3>
                    <p className="text-sm text-muted-foreground">
                      {format(new Date(draftContest.start_date), "d MMM", { locale: it })} - {" "}
                      {format(new Date(draftContest.end_date), "d MMM yyyy", { locale: it })}
                    </p>
                  </div>
                  
                  <div className="grid gap-2">
                    <Label>Seleziona la fase da attivare</Label>
                    <Select value={selectedPhaseId} onValueChange={setSelectedPhaseId}>
                      <SelectTrigger>
                        <SelectValue placeholder="Scegli una fase..." />
                      </SelectTrigger>
                      <SelectContent>
                        {phases?.map((phase) => (
                          <SelectItem key={phase.id} value={phase.id}>
                            Fase {phase.phase_number}: {phase.name || `Fase ${phase.phase_number}`}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <p className="text-xs text-muted-foreground">
                      I CM potranno eseguire simulazioni solo su questa fase.
                    </p>
                  </div>

                  <Button 
                    onClick={() => handleActivateContest(draftContest)}
                    disabled={activateContest.isPending || !selectedPhaseId}
                    className="w-full"
                  >
                    {activateContest.isPending ? (
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    ) : (
                      <Play className="w-4 h-4 mr-2" />
                    )}
                    Attiva Contest
                  </Button>
                </div>
              </>
            ) : (
              <div className="grid gap-4">
                <div className="grid gap-2">
                  <Label htmlFor="title">Titolo *</Label>
                  <Input
                    id="title"
                    placeholder="Es: Challenge Comunicazione Efficace"
                    value={newContest.title}
                    onChange={(e) => setNewContest(prev => ({ ...prev, title: e.target.value }))}
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="description">Descrizione</Label>
                  <Textarea
                    id="description"
                    placeholder="Descrizione del contest..."
                    value={newContest.description}
                    onChange={(e) => setNewContest(prev => ({ ...prev, description: e.target.value }))}
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="grid gap-2">
                    <Label htmlFor="start_date">Data Inizio *</Label>
                    <Input
                      id="start_date"
                      type="date"
                      value={newContest.start_date}
                      onChange={(e) => setNewContest(prev => ({ ...prev, start_date: e.target.value }))}
                    />
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor="end_date">Data Fine *</Label>
                    <Input
                      id="end_date"
                      type="date"
                      value={newContest.end_date}
                      onChange={(e) => setNewContest(prev => ({ ...prev, end_date: e.target.value }))}
                    />
                  </div>
                </div>
                <Button 
                  onClick={handleCreateContest}
                  disabled={createContest.isPending}
                >
                  {createContest.isPending ? (
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  ) : (
                    <Plus className="w-4 h-4 mr-2" />
                  )}
                  Crea Bozza
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Closed Contests History */}
      {closedContests.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <Users className="w-5 h-5" />
              Storico Contest
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Titolo</TableHead>
                  <TableHead>Periodo</TableHead>
                  <TableHead>Stato</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {closedContests.map((contest) => (
                  <TableRow key={contest.id}>
                    <TableCell className="font-medium">{contest.title}</TableCell>
                    <TableCell>
                      {format(new Date(contest.start_date), "d MMM", { locale: it })} - {" "}
                      {format(new Date(contest.end_date), "d MMM yyyy", { locale: it })}
                    </TableCell>
                    <TableCell>{getStatusBadge(contest.status)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default EgolessSimulatorTab;
