import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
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
  Settings,
  Trophy,
  Wallet,
  Hash,
  BarChart3,
  Gift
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
  useContestLeaderboard,
  SimulatorContest,
  SimulatorPhase,
} from "@/hooks/useSimulator";
import SimulatorStatsTab from "./SimulatorStatsTab";

const EgolessSimulatorTab = () => {
  const { data: contests, isLoading: contestsLoading } = useSimulatorContests();
  const { data: activeContest } = useActiveContest();
  const { data: phases, isLoading: phasesLoading } = useSimulatorPhases();
  const { data: leaderboard } = useContestLeaderboard(activeContest?.id);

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
    max_attempts_per_user: 3,
    reward_amount: 100,
    enabled_phase_numbers: [1, 2, 3, 4, 5] as number[],
    prize_1st: "",
    prize_2nd: "",
    prize_3rd: "",
  });

  // Track which phase is being edited
  const [editingPhases, setEditingPhases] = useState<Record<string, {
    name: string;
    objective: string;
    ai_prompt: string;
  }>>({});

  // Selected phase for activation (legacy support)
  const [selectedPhaseId, setSelectedPhaseId] = useState<string>("");

  const handleCreateContest = async () => {
    if (!newContest.title || !newContest.start_date || !newContest.end_date) {
      toast.error("Compila tutti i campi obbligatori");
      return;
    }

    if (newContest.enabled_phase_numbers.length === 0) {
      toast.error("Seleziona almeno una fase");
      return;
    }

    try {
      await createContest.mutateAsync({
        title: newContest.title,
        description: newContest.description,
        start_date: newContest.start_date,
        end_date: newContest.end_date,
        max_attempts_per_user: newContest.max_attempts_per_user,
        reward_amount: newContest.reward_amount,
        enabled_phase_numbers: newContest.enabled_phase_numbers,
        prize_1st: newContest.prize_1st || undefined,
        prize_2nd: newContest.prize_2nd || undefined,
        prize_3rd: newContest.prize_3rd || undefined,
      });
      toast.success("Contest creato in bozza");
      setNewContest({ 
        title: "", 
        description: "", 
        start_date: "", 
        end_date: "",
        max_attempts_per_user: 3,
        reward_amount: 100,
        enabled_phase_numbers: [1, 2, 3, 4, 5],
        prize_1st: "",
        prize_2nd: "",
        prize_3rd: "",
      });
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

  const togglePhaseNumber = (phaseNum: number) => {
    setNewContest(prev => ({
      ...prev,
      enabled_phase_numbers: prev.enabled_phase_numbers.includes(phaseNum)
        ? prev.enabled_phase_numbers.filter(n => n !== phaseNum)
        : [...prev.enabled_phase_numbers, phaseNum].sort(),
    }));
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
    <Tabs defaultValue="manage" className="space-y-4">
      <TabsList>
        <TabsTrigger value="manage" className="flex items-center gap-2">
          <Settings className="w-4 h-4" />
          Gestione
        </TabsTrigger>
        <TabsTrigger value="stats" className="flex items-center gap-2">
          <BarChart3 className="w-4 h-4" />
          Statistiche
        </TabsTrigger>
      </TabsList>

      <TabsContent value="stats">
        <SimulatorStatsTab />
      </TabsContent>

      <TabsContent value="manage" className="space-y-6">
      {/* Global Phases Configuration */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Settings className="w-5 h-5" />
            Configurazione Fasi Globali
          </CardTitle>
          <CardDescription>
            Configura le 5 fasi disponibili per tutti i contest. I CM scelgono su quale fase allenarsi.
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
            
            {/* Contest Rules Summary */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              <div className="bg-muted/50 rounded-lg p-3">
                <div className="flex items-center gap-2 mb-1">
                  <Calendar className="w-4 h-4 text-muted-foreground" />
                  <span className="text-xs text-muted-foreground">Periodo</span>
                </div>
                <span className="text-sm font-medium">
                  {format(new Date(activeContest.start_date), "d MMM", { locale: it })} - {" "}
                  {format(new Date(activeContest.end_date), "d MMM", { locale: it })}
                </span>
              </div>
              <div className="bg-muted/50 rounded-lg p-3">
                <div className="flex items-center gap-2 mb-1">
                  <Hash className="w-4 h-4 text-muted-foreground" />
                  <span className="text-xs text-muted-foreground">Tentativi max</span>
                </div>
                <span className="text-sm font-medium">{activeContest.max_attempts_per_user}</span>
              </div>
              <div className="bg-muted/50 rounded-lg p-3">
                <div className="flex items-center gap-2 mb-1">
                  <Wallet className="w-4 h-4 text-muted-foreground" />
                  <span className="text-xs text-muted-foreground">€ per OK</span>
                </div>
                <span className="text-sm font-medium">€{activeContest.reward_amount}</span>
              </div>
              <div className="bg-muted/50 rounded-lg p-3">
                <div className="flex items-center gap-2 mb-1">
                  <Target className="w-4 h-4 text-muted-foreground" />
                  <span className="text-xs text-muted-foreground">Fasi abilitate</span>
                </div>
                <span className="text-sm font-medium">
                  {activeContest.enabled_phase_numbers?.join(", ") || "Tutte"}
                </span>
              </div>
            </div>

            {activePhase && (
              <Badge variant="secondary">
                Fase attiva: {activePhase.name}
              </Badge>
            )}

            {/* Prizes Section */}
            {(activeContest.prize_1st || activeContest.prize_2nd || activeContest.prize_3rd) && (
              <div className="bg-gradient-to-r from-amber-50 to-orange-50 rounded-lg p-4 border border-amber-200">
                <h4 className="font-semibold flex items-center gap-2 mb-3 text-amber-800">
                  <Gift className="w-5 h-5" />
                  Premi in Palio
                </h4>
                <div className="space-y-1.5">
                  {activeContest.prize_1st && (
                    <div className="flex items-center gap-2 text-sm">
                      <span className="text-lg">🥇</span>
                      <span className="font-medium">{activeContest.prize_1st}</span>
                    </div>
                  )}
                  {activeContest.prize_2nd && (
                    <div className="flex items-center gap-2 text-sm">
                      <span className="text-lg">🥈</span>
                      <span className="font-medium">{activeContest.prize_2nd}</span>
                    </div>
                  )}
                  {activeContest.prize_3rd && (
                    <div className="flex items-center gap-2 text-sm">
                      <span className="text-lg">🥉</span>
                      <span className="font-medium">{activeContest.prize_3rd}</span>
                    </div>
                  )}
                </div>
              </div>
            )}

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

            {/* Leaderboard */}
            {leaderboard && leaderboard.length > 0 && (
              <div className="mt-4">
                <h4 className="font-semibold flex items-center gap-2 mb-3">
                  <Trophy className="w-5 h-5 text-amber-500" />
                  Classifica Contest
                </h4>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-12">#</TableHead>
                      <TableHead>Partecipante</TableHead>
                      <TableHead className="text-right">Portafoglio</TableHead>
                      <TableHead className="text-right">OK</TableHead>
                      <TableHead className="text-right">KO</TableHead>
                      <TableHead className="text-right">Tentativi</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {leaderboard.map((entry, index) => (
                      <TableRow key={entry.id}>
                        <TableCell className="font-bold">
                          {index === 0 ? "🥇" : index === 1 ? "🥈" : index === 2 ? "🥉" : index + 1}
                        </TableCell>
                        <TableCell>
                          {entry.user?.first_name || "Utente"} {entry.user?.last_name || ""}
                        </TableCell>
                        <TableCell className="text-right font-semibold text-chart-2">
                          €{entry.total_amount}
                        </TableCell>
                        <TableCell className="text-right text-chart-2">{entry.ok_count}</TableCell>
                        <TableCell className="text-right text-destructive">{entry.ko_count}</TableCell>
                        <TableCell className="text-right">{entry.attempts_used}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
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
                ? "Configura le regole e attiva il contest"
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

                  {/* Contest Rules Summary */}
                  <div className="grid grid-cols-3 gap-3 text-sm">
                    <div className="bg-muted/50 rounded-lg p-2 text-center">
                      <div className="text-muted-foreground">Tentativi</div>
                      <div className="font-semibold">{draftContest.max_attempts_per_user}</div>
                    </div>
                    <div className="bg-muted/50 rounded-lg p-2 text-center">
                      <div className="text-muted-foreground">€ per OK</div>
                      <div className="font-semibold">€{draftContest.reward_amount}</div>
                    </div>
                    <div className="bg-muted/50 rounded-lg p-2 text-center">
                      <div className="text-muted-foreground">Fasi</div>
                      <div className="font-semibold">{draftContest.enabled_phase_numbers?.join(",") || "1-5"}</div>
                    </div>
                  </div>
                  
                  <div className="grid gap-2">
                    <Label>Seleziona la fase iniziale da attivare</Label>
                    <Select value={selectedPhaseId} onValueChange={setSelectedPhaseId}>
                      <SelectTrigger>
                        <SelectValue placeholder="Scegli una fase..." />
                      </SelectTrigger>
                      <SelectContent>
                        {phases?.filter(p => 
                          draftContest.enabled_phase_numbers?.includes(p.phase_number)
                        ).map((phase) => (
                          <SelectItem key={phase.id} value={phase.id}>
                            Fase {phase.phase_number}: {phase.name || `Fase ${phase.phase_number}`}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <p className="text-xs text-muted-foreground">
                      Questa fase sarà la fase attiva quando il contest parte.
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

                <Separator />

                {/* Contest Rules */}
                <div className="space-y-4">
                  <h4 className="font-medium flex items-center gap-2">
                    <Settings className="w-4 h-4" />
                    Regole Contest
                  </h4>
                  
                  <div className="grid grid-cols-2 gap-4">
                    <div className="grid gap-2">
                      <Label htmlFor="max_attempts">Tentativi max per CM</Label>
                      <Input
                        id="max_attempts"
                        type="number"
                        min={1}
                        max={10}
                        value={newContest.max_attempts_per_user}
                        onChange={(e) => setNewContest(prev => ({ 
                          ...prev, 
                          max_attempts_per_user: parseInt(e.target.value) || 3 
                        }))}
                      />
                    </div>
                    <div className="grid gap-2">
                      <Label htmlFor="reward">€ per ogni OK</Label>
                      <Input
                        id="reward"
                        type="number"
                        min={1}
                        value={newContest.reward_amount}
                        onChange={(e) => setNewContest(prev => ({ 
                          ...prev, 
                          reward_amount: parseInt(e.target.value) || 100 
                        }))}
                      />
                    </div>
                  </div>

                  <div className="grid gap-2">
                    <Label>Fasi abilitate per il contest</Label>
                    <div className="flex flex-wrap gap-3">
                      {[1, 2, 3, 4, 5].map((num) => {
                        const phase = phases?.find(p => p.phase_number === num);
                        return (
                          <div key={num} className="flex items-center space-x-2">
                            <Checkbox
                              id={`phase-${num}`}
                              checked={newContest.enabled_phase_numbers.includes(num)}
                              onCheckedChange={() => togglePhaseNumber(num)}
                            />
                            <Label htmlFor={`phase-${num}`} className="text-sm cursor-pointer">
                              Fase {num}: {phase?.name || `Fase ${num}`}
                            </Label>
                          </div>
                        );
                      })}
                    </div>
                    <p className="text-xs text-muted-foreground">
                      I CM potranno scegliere solo tra queste fasi durante il contest.
                    </p>
                  </div>

                  {/* Prizes Section */}
                  <Separator />
                  <div className="space-y-4">
                    <h4 className="font-medium flex items-center gap-2">
                      <Gift className="w-4 h-4 text-amber-500" />
                      Premi per i Vincitori
                    </h4>
                    <p className="text-xs text-muted-foreground">
                      Opzionale: configura i premi per le prime 3 posizioni in classifica
                    </p>
                    <div className="grid gap-3">
                      <div className="grid gap-2">
                        <Label htmlFor="prize_1st" className="flex items-center gap-2">
                          <span className="text-lg">🥇</span> Premio 1° classificato
                        </Label>
                        <Input
                          id="prize_1st"
                          placeholder="Es. €100 Buono Amazon"
                          value={newContest.prize_1st}
                          onChange={(e) => setNewContest(prev => ({ ...prev, prize_1st: e.target.value }))}
                        />
                      </div>
                      <div className="grid gap-2">
                        <Label htmlFor="prize_2nd" className="flex items-center gap-2">
                          <span className="text-lg">🥈</span> Premio 2° classificato
                        </Label>
                        <Input
                          id="prize_2nd"
                          placeholder="Es. €50 Buono Amazon"
                          value={newContest.prize_2nd}
                          onChange={(e) => setNewContest(prev => ({ ...prev, prize_2nd: e.target.value }))}
                        />
                      </div>
                      <div className="grid gap-2">
                        <Label htmlFor="prize_3rd" className="flex items-center gap-2">
                          <span className="text-lg">🥉</span> Premio 3° classificato
                        </Label>
                        <Input
                          id="prize_3rd"
                          placeholder="Es. €25 Buono Amazon"
                          value={newContest.prize_3rd}
                          onChange={(e) => setNewContest(prev => ({ ...prev, prize_3rd: e.target.value }))}
                        />
                      </div>
                    </div>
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
                  <TableHead>Regole</TableHead>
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
                    <TableCell className="text-sm text-muted-foreground">
                      {contest.max_attempts_per_user} tent. | €{contest.reward_amount}/OK
                    </TableCell>
                    <TableCell>{getStatusBadge(contest.status)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}
      </TabsContent>
    </Tabs>
  );
};

export default EgolessSimulatorTab;
