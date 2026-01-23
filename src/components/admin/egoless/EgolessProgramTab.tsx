import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Skeleton } from "@/components/ui/skeleton";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useEgolessProgram, useCreateProgram, useUpdateProgram } from "@/hooks/useEgolessProgram";
import { useToast } from "@/hooks/use-toast";
import { format, differenceInDays } from "date-fns";
import { it } from "date-fns/locale";
import { Calendar as CalendarIcon, Plus, Target, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

const EgolessProgramTab = () => {
  const { data: program, isLoading } = useEgolessProgram();
  const createProgram = useCreateProgram();
  const updateProgram = useUpdateProgram();
  const { toast } = useToast();

  const [isCreating, setIsCreating] = useState(false);
  const [name, setName] = useState("Egoless 2026");
  const [startDate, setStartDate] = useState<Date | undefined>();
  const [endDate, setEndDate] = useState<Date | undefined>();

  const daysRemaining = program?.end_date 
    ? differenceInDays(new Date(program.end_date), new Date())
    : null;

  const handleCreateProgram = async () => {
    if (!startDate || !endDate) {
      toast({
        title: "Errore",
        description: "Seleziona le date di inizio e fine",
        variant: "destructive",
      });
      return;
    }

    try {
      await createProgram.mutateAsync({
        name: name.trim() || "Egoless 2026",
        start_date: format(startDate, "yyyy-MM-dd"),
        end_date: format(endDate, "yyyy-MM-dd"),
        is_active: true,
      });
      toast({
        title: "Programma creato",
        description: "Il programma è stato creato con successo",
      });
      setIsCreating(false);
    } catch (error) {
      console.error("Error creating program:", error);
      toast({
        title: "Errore",
        description: "Impossibile creare il programma",
        variant: "destructive",
      });
    }
  };

  const handleToggleActive = async () => {
    if (!program) return;

    try {
      await updateProgram.mutateAsync({
        id: program.id,
        is_active: !program.is_active,
      });
      toast({
        title: program.is_active ? "Programma disattivato" : "Programma attivato",
      });
    } catch (error) {
      toast({
        title: "Errore",
        description: "Impossibile aggiornare lo stato",
        variant: "destructive",
      });
    }
  };

  if (isLoading) {
    return <Skeleton className="h-64 w-full" />;
  }

  if (!program && !isCreating) {
    return (
      <Card>
        <CardContent className="py-12 text-center">
          <Target className="w-16 h-16 mx-auto mb-4 text-muted-foreground opacity-50" />
          <h3 className="text-lg font-semibold mb-2">Nessun programma attivo</h3>
          <p className="text-muted-foreground mb-6">
            Crea un nuovo programma Egoless per iniziare
          </p>
          <Button onClick={() => setIsCreating(true)}>
            <Plus className="w-4 h-4 mr-2" />
            Crea Programma
          </Button>
        </CardContent>
      </Card>
    );
  }

  if (isCreating) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Crea Nuovo Programma</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label>Nome Programma</Label>
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Es. Egoless 2026"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Data Inizio</Label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button variant="outline" className={cn("w-full justify-start", !startDate && "text-muted-foreground")}>
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {startDate ? format(startDate, "dd/MM/yyyy") : "Seleziona"}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0">
                  <Calendar
                    mode="single"
                    selected={startDate}
                    onSelect={setStartDate}
                    locale={it}
                  />
                </PopoverContent>
              </Popover>
            </div>

            <div className="space-y-2">
              <Label>Data Fine</Label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button variant="outline" className={cn("w-full justify-start", !endDate && "text-muted-foreground")}>
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {endDate ? format(endDate, "dd/MM/yyyy") : "Seleziona"}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0">
                  <Calendar
                    mode="single"
                    selected={endDate}
                    onSelect={setEndDate}
                    locale={it}
                  />
                </PopoverContent>
              </Popover>
            </div>
          </div>

          <div className="flex gap-2 pt-4">
            <Button variant="outline" onClick={() => setIsCreating(false)}>
              Annulla
            </Button>
            <Button onClick={handleCreateProgram} disabled={createProgram.isPending}>
              {createProgram.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              Crea Programma
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <span>{program.name}</span>
          <div className="flex items-center gap-2">
            <Label htmlFor="active-toggle" className="text-sm font-normal">
              {program.is_active ? "Attivo" : "Disattivato"}
            </Label>
            <Switch
              id="active-toggle"
              checked={program.is_active}
              onCheckedChange={handleToggleActive}
            />
          </div>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-3 gap-6">
          <div className="text-center p-4 bg-muted rounded-lg">
            <p className="text-sm text-muted-foreground">Data Inizio</p>
            <p className="text-lg font-semibold">
              {format(new Date(program.start_date), "dd MMM yyyy", { locale: it })}
            </p>
          </div>
          <div className="text-center p-4 bg-muted rounded-lg">
            <p className="text-sm text-muted-foreground">Data Fine</p>
            <p className="text-lg font-semibold">
              {format(new Date(program.end_date), "dd MMM yyyy", { locale: it })}
            </p>
          </div>
          <div className="text-center p-4 bg-primary/10 rounded-lg">
            <p className="text-sm text-muted-foreground">Giorni Rimanenti</p>
            <p className="text-2xl font-bold text-primary">
              {daysRemaining !== null && daysRemaining > 0 ? daysRemaining : 0}
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default EgolessProgramTab;
