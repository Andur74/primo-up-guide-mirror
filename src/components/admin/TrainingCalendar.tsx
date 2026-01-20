import { useState, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  ChevronLeft,
  ChevronRight,
  Plus,
  Trash2,
  GraduationCap,
  Building2,
  Calendar as CalendarIcon,
  Pencil,
  FileSpreadsheet,
} from "lucide-react";
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameMonth, isSameDay, addMonths, subMonths, parseISO, isToday } from "date-fns";
import { it } from "date-fns/locale";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Checkbox } from "@/components/ui/checkbox";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { useTrainingEvents, TrainingEvent, TrainingEventInsert, ParticipantData } from "@/hooks/useTrainingEvents";
import { useClinicsQuery } from "@/hooks/useClinicsData";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import ParticipantSelector from "./ParticipantSelector";
import { exportTrainingCalendarToExcel } from "@/lib/excelExport";

// Parse Italian date format (e.g., "12-gen", "02-feb") to Date
const parseItalianDate = (dateStr: string): Date | null => {
  const months: Record<string, number> = {
    gen: 0, feb: 1, mar: 2, apr: 3, mag: 4, giu: 5,
    lug: 6, ago: 7, set: 8, ott: 9, nov: 10, dic: 11,
  };

  const match = dateStr.match(/^(\d{1,2})-(\w{3})$/);
  if (!match) return null;

  const day = parseInt(match[1], 10);
  const monthStr = match[2].toLowerCase();
  const month = months[monthStr];

  if (month === undefined) return null;

  // Assume year is 2026 for migrations
  return new Date(2026, month, day);
};

interface DayEventsProps {
  date: Date;
  events: TrainingEvent[];
  migrations: { clinic: string; date: Date; isNewOpening: boolean }[];
  onAddClick: () => void;
  onEditEvent: (event: TrainingEvent) => void;
  onDeleteEvent: (event: TrainingEvent) => void;
}

const DayEvents = ({ date, events, migrations, onAddClick, onEditEvent, onDeleteEvent }: DayEventsProps) => {
  const dayEvents = events.filter((e) => isSameDay(parseISO(e.event_date), date));
  const dayMigrations = migrations.filter((m) => isSameDay(m.date, date));

  if (dayEvents.length === 0 && dayMigrations.length === 0) {
    return (
      <div className="text-center py-8 text-muted-foreground">
        <CalendarIcon className="w-8 h-8 mx-auto mb-2 opacity-50" />
        <p className="text-sm">Nessun evento per questo giorno</p>
        <Button size="sm" className="mt-4" onClick={onAddClick}>
          <Plus className="w-4 h-4 mr-1" />
          Aggiungi formazione
        </Button>
      </div>
    );
  }

  return (
    <ScrollArea className="h-[300px]">
      <div className="space-y-3 p-1">
        {/* Migrations and New Openings */}
        {dayMigrations.map((migration) => (
          <div
            key={migration.clinic}
            className={cn(
              "p-3 rounded-lg border",
              migration.isNewOpening 
                ? "bg-purple-500/10 border-purple-500/30" 
                : "bg-orange-500/10 border-orange-500/30"
            )}
          >
            <div className="flex items-center gap-2">
              <div className={cn(
                "w-3 h-3 rounded-full",
                migration.isNewOpening ? "bg-purple-500" : "bg-orange-500"
              )} />
              <span className={cn(
                "font-medium",
                migration.isNewOpening 
                  ? "text-purple-700 dark:text-purple-300" 
                  : "text-orange-700 dark:text-orange-300"
              )}>
                {migration.isNewOpening ? "Nuova Apertura" : "Migrazione"}
              </span>
            </div>
            <p className="mt-1 text-sm text-foreground">{migration.clinic}</p>
          </div>
        ))}

        {/* Training Events */}
        {dayEvents.map((event) => (
          <div
            key={event.id}
            className={cn(
              "p-3 rounded-lg border",
              event.event_type === "aula"
                ? "bg-blue-500/10 border-blue-500/30"
                : "bg-emerald-500/10 border-emerald-500/30"
            )}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div
                  className={cn(
                    "w-3 h-3 rounded-full",
                    event.event_type === "aula" ? "bg-blue-500" : "bg-emerald-500"
                  )}
                />
                <span
                  className={cn(
                    "font-medium",
                    event.event_type === "aula"
                      ? "text-blue-700 dark:text-blue-300"
                      : "text-emerald-700 dark:text-emerald-300"
                  )}
                >
                  {event.event_type === "aula" ? "Formazione Aula" : "Formazione Clinica"}
                </span>
              </div>
              <div className="flex items-center gap-1">
                <Button 
                  size="icon" 
                  variant="ghost" 
                  className="h-7 w-7 text-primary hover:text-primary"
                  onClick={() => onEditEvent(event)}
                >
                  <Pencil className="w-4 h-4" />
                </Button>
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button size="icon" variant="ghost" className="h-7 w-7 text-destructive">
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Eliminare questo evento?</AlertDialogTitle>
                      <AlertDialogDescription>
                        L'evento di formazione verrà eliminato permanentemente.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Annulla</AlertDialogCancel>
                      <AlertDialogAction onClick={() => onDeleteEvent(event)}>
                        Elimina
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </div>
            </div>

            <div className="mt-2 space-y-1 text-sm">
              <p className="text-foreground">
                ⏰ {event.start_time.slice(0, 5)} - {event.end_time.slice(0, 5)}
              </p>
              <p className="text-foreground">📍 {event.location}</p>
              <p className="text-foreground">👨‍🏫 {event.trainer}</p>
              {event.clinic_name && (
                <p className="text-muted-foreground">🏥 {event.clinic_name}</p>
              )}
            {((event.participants_data as ParticipantData[])?.length > 0 || event.participants.length > 0) && (
                <div className="mt-2">
                  <p className="text-xs text-muted-foreground mb-1">
                    Partecipanti ({(event.participants_data as ParticipantData[])?.length || event.participants.length}):
                  </p>
                  <div className="flex flex-wrap gap-1">
                    {((event.participants_data as ParticipantData[]) || []).slice(0, 5).map((p, i) => (
                      <Badge key={i} variant={p.isRegistered ? "secondary" : "outline"} className="text-xs">
                        {p.name}
                      </Badge>
                    ))}
                    {!event.participants_data && event.participants.slice(0, 5).map((p, i) => (
                      <Badge key={i} variant="secondary" className="text-xs">
                        {p}
                      </Badge>
                    ))}
                    {((event.participants_data as ParticipantData[])?.length || event.participants.length) > 5 && (
                      <Badge variant="outline" className="text-xs">
                        +{((event.participants_data as ParticipantData[])?.length || event.participants.length) - 5}
                      </Badge>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        ))}

        <Button size="sm" variant="outline" className="w-full mt-2" onClick={onAddClick}>
          <Plus className="w-4 h-4 mr-1" />
          Aggiungi formazione
        </Button>
      </div>
    </ScrollArea>
  );
};

const TrainingCalendar = () => {
  const [currentMonth, setCurrentMonth] = useState(() => new Date()); // Start at current month
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<TrainingEvent | null>(null);
  const [sendNotification, setSendNotification] = useState(true);
  const [formData, setFormData] = useState<TrainingEventInsert>({
    event_date: "",
    event_type: "aula",
    start_time: "09:00",
    end_time: "13:00",
    location: "",
    trainer: "",
    participants: [],
    participants_data: [],
    clinic_name: null,
    notes: null,
  });
  const [selectedParticipants, setSelectedParticipants] = useState<ParticipantData[]>([]);

  const { events, addEvent, updateEvent, deleteEvent } = useTrainingEvents();
  const { toast } = useToast();
  const { data: clinicsData = [] } = useClinicsQuery();

  // Get migration dates from clinics
  const migrations = useMemo(() => {
    return clinicsData
      .map((c) => ({
        clinic: c.clinic,
        date: parseItalianDate(c.date),
        isNewOpening: c.area === 'Nuova Apertura',
      }))
      .filter((m): m is { clinic: string; date: Date; isNewOpening: boolean } => m.date !== null);
  }, [clinicsData]);

  const days = useMemo(() => {
    const start = startOfMonth(currentMonth);
    const end = endOfMonth(currentMonth);
    return eachDayOfInterval({ start, end });
  }, [currentMonth]);

  // Get first day of week offset (Monday = 0)
  const firstDayOffset = useMemo(() => {
    const firstDay = startOfMonth(currentMonth).getDay();
    return firstDay === 0 ? 6 : firstDay - 1; // Convert Sunday-based to Monday-based
  }, [currentMonth]);

  const handleDayClick = (day: Date) => {
    setSelectedDate(day);
  };

  const handleAddClick = () => {
    if (selectedDate) {
      setFormData((prev) => ({
        ...prev,
        event_date: format(selectedDate, "yyyy-MM-dd"),
      }));
      setIsAddDialogOpen(true);
    }
  };

  const handleSubmit = async () => {
    if (!formData.location.trim() || !formData.trainer.trim()) {
      toast({
        title: "Errore",
        description: "Compila tutti i campi obbligatori",
        variant: "destructive",
      });
      return;
    }

    try {
      await addEvent.mutateAsync({
        ...formData,
        participants: selectedParticipants.map(p => p.name),
        participants_data: selectedParticipants,
        sendNotification,
      });

      toast({
        title: "Evento creato",
        description: `Formazione ${formData.event_type} aggiunta per il ${format(parseISO(formData.event_date), "d MMMM yyyy", { locale: it })}`,
      });

      setIsAddDialogOpen(false);
      setSelectedParticipants([]);
      setSendNotification(true);
      setFormData({
        event_date: "",
        event_type: "aula",
        start_time: "09:00",
        end_time: "13:00",
        location: "",
        trainer: "",
        participants: [],
        participants_data: [],
        clinic_name: null,
        notes: null,
      });
    } catch (error) {
      toast({
        title: "Errore",
        description: "Impossibile creare l'evento",
        variant: "destructive",
      });
    }
  };

  const handleDeleteEvent = async (event: TrainingEvent) => {
    try {
      await deleteEvent.mutateAsync({ id: event.id, event });
      toast({
        title: "Evento eliminato",
        description: "La formazione è stata rimossa e i partecipanti sono stati avvisati",
      });
    } catch (error) {
      toast({
        title: "Errore",
        description: "Impossibile eliminare l'evento",
        variant: "destructive",
      });
    }
  };

  const handleEditEvent = (event: TrainingEvent) => {
    setEditingEvent(event);
    setFormData({
      event_date: event.event_date,
      event_type: event.event_type as "aula" | "clinica",
      start_time: event.start_time.slice(0, 5),
      end_time: event.end_time.slice(0, 5),
      location: event.location,
      trainer: event.trainer,
      participants: event.participants,
      participants_data: (event.participants_data as ParticipantData[]) || [],
      clinic_name: event.clinic_name,
      notes: event.notes,
    });
    // Convert existing participants to ParticipantData if needed
    const existingParticipantsData = (event.participants_data as ParticipantData[]) || [];
    if (existingParticipantsData.length > 0) {
      setSelectedParticipants(existingParticipantsData);
    } else {
      // Fallback: convert old text participants to data format
      setSelectedParticipants(event.participants.map(name => ({
        name,
        email: "",
        isRegistered: false,
      })));
    }
    setIsEditDialogOpen(true);
  };

  const handleUpdateSubmit = async () => {
    if (!editingEvent) return;
    
    if (!formData.location.trim() || !formData.trainer.trim()) {
      toast({
        title: "Errore",
        description: "Compila tutti i campi obbligatori",
        variant: "destructive",
      });
      return;
    }

    // Get previous participants for comparison (for notifications)
    const previousParticipantsData = (editingEvent.participants_data as ParticipantData[]) || [];
    const previousEventDate = editingEvent.event_date;

    try {
      await updateEvent.mutateAsync({
        id: editingEvent.id,
        ...formData,
        participants: selectedParticipants.map(p => p.name),
        participants_data: selectedParticipants,
        previousParticipantsData,
        previousEventDate,
      });

      toast({
        title: "Evento aggiornato",
        description: `Formazione modificata per il ${format(parseISO(formData.event_date), "d MMMM yyyy", { locale: it })}`,
      });

      setIsEditDialogOpen(false);
      setEditingEvent(null);
      resetFormData();
    } catch (error) {
      toast({
        title: "Errore",
        description: "Impossibile aggiornare l'evento",
        variant: "destructive",
      });
    }
  };

  const resetFormData = () => {
    setSelectedParticipants([]);
    setFormData({
      event_date: "",
      event_type: "aula",
      start_time: "09:00",
      end_time: "13:00",
      location: "",
      trainer: "",
      participants: [],
      participants_data: [],
      clinic_name: null,
      notes: null,
    });
  };

  const handleExportCalendar = () => {
    if (events.length === 0) {
      toast({
        title: "Nessun evento",
        description: "Non ci sono eventi da esportare",
        variant: "destructive",
      });
      return;
    }

    const exportData = events.map(event => ({
      id: event.id,
      event_date: event.event_date,
      event_type: event.event_type,
      start_time: event.start_time,
      end_time: event.end_time,
      location: event.location,
      trainer: event.trainer,
      participants: ((event.participants_data as ParticipantData[]) || []).map(p => p.name).length > 0 
        ? ((event.participants_data as ParticipantData[]) || []).map(p => p.name)
        : event.participants,
      clinic_name: event.clinic_name,
      notes: event.notes,
    }));

    exportTrainingCalendarToExcel(exportData);
    toast({
      title: "Export completato",
      description: "Il calendario è stato esportato in formato Excel",
    });
  };

  const getDayIndicators = (day: Date) => {
    const hasMigration = migrations.some((m) => isSameDay(m.date, day) && !m.isNewOpening);
    const hasNewOpening = migrations.some((m) => isSameDay(m.date, day) && m.isNewOpening);
    const dayEvents = events.filter((e) => isSameDay(parseISO(e.event_date), day));
    const hasAula = dayEvents.some((e) => e.event_type === "aula");
    const hasClinica = dayEvents.some((e) => e.event_type === "clinica");

    return { hasMigration, hasNewOpening, hasAula, hasClinica };
  };

  return (
    <div className="space-y-6">
      {/* Legend */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-wrap gap-4 items-center">
            <span className="text-sm font-medium text-muted-foreground">Legenda:</span>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-orange-500" />
              <span className="text-sm">Migrazione</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-purple-500" />
              <span className="text-sm">Nuova Apertura</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-blue-500" />
              <span className="text-sm">Formazione in Aula</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-emerald-500" />
              <span className="text-sm">Formazione in Clinica</span>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Calendar */}
        <Card className="lg:col-span-2">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <CardTitle className="flex items-center gap-2">
                <CalendarIcon className="w-5 h-5" />
                Calendario Formazione
              </CardTitle>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleExportCalendar}
                  className="hidden sm:flex"
                >
                  <FileSpreadsheet className="w-4 h-4 mr-2" />
                  Esporta Excel
                </Button>
                <Button
                  variant="outline"
                  size="icon"
                  onClick={handleExportCalendar}
                  className="sm:hidden"
                  title="Esporta Excel"
                >
                  <FileSpreadsheet className="w-4 h-4" />
                </Button>
                <Button
                  variant="outline"
                  size="icon"
                  onClick={() => setCurrentMonth(subMonths(currentMonth, 1))}
                >
                  <ChevronLeft className="w-4 h-4" />
                </Button>
                <span className="min-w-[150px] text-center font-medium capitalize">
                  {format(currentMonth, "MMMM yyyy", { locale: it })}
                </span>
                <Button
                  variant="outline"
                  size="icon"
                  onClick={() => setCurrentMonth(addMonths(currentMonth, 1))}
                >
                  <ChevronRight className="w-4 h-4" />
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {/* Day headers */}
            <div className="grid grid-cols-7 gap-1 mb-2">
              {["Lun", "Mar", "Mer", "Gio", "Ven", "Sab", "Dom"].map((day) => (
                <div
                  key={day}
                  className="text-center text-xs font-medium text-muted-foreground py-2"
                >
                  {day}
                </div>
              ))}
            </div>

            {/* Calendar grid */}
            <div className="grid grid-cols-7 gap-1">
              {/* Empty cells for offset */}
              {Array.from({ length: firstDayOffset }).map((_, i) => (
                <div key={`empty-${i}`} className="aspect-square" />
              ))}

              {/* Day cells */}
              {days.map((day) => {
                const { hasMigration, hasNewOpening, hasAula, hasClinica } = getDayIndicators(day);
                const isSelected = selectedDate && isSameDay(day, selectedDate);
                const isTodayDate = isToday(day);

                return (
                  <motion.button
                    key={day.toISOString()}
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => handleDayClick(day)}
                    className={cn(
                      "aspect-square p-1 rounded-lg border transition-colors relative",
                      isSelected
                        ? "border-primary bg-primary/10"
                        : "border-transparent hover:border-border hover:bg-muted/50",
                      isTodayDate && "ring-2 ring-primary/50"
                    )}
                  >
                    <span
                      className={cn(
                        "text-sm font-medium",
                        isSelected ? "text-primary" : "text-foreground"
                      )}
                    >
                      {format(day, "d")}
                    </span>

                    {/* Event indicators */}
                    <div className="absolute bottom-1 left-1/2 -translate-x-1/2 flex gap-0.5">
                      {hasMigration && (
                        <div className="w-2 h-2 rounded-full bg-orange-500" />
                      )}
                      {hasNewOpening && (
                        <div className="w-2 h-2 rounded-full bg-purple-500" />
                      )}
                      {hasAula && (
                        <div className="w-2 h-2 rounded-full bg-blue-500" />
                      )}
                      {hasClinica && (
                        <div className="w-2 h-2 rounded-full bg-emerald-500" />
                      )}
                    </div>
                  </motion.button>
                );
              })}
            </div>
          </CardContent>
        </Card>

        {/* Selected Day Details */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">
              {selectedDate
                ? format(selectedDate, "d MMMM yyyy", { locale: it })
                : "Seleziona un giorno"}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {selectedDate ? (
              <DayEvents
                date={selectedDate}
                events={events}
                migrations={migrations}
                onAddClick={handleAddClick}
                onEditEvent={handleEditEvent}
                onDeleteEvent={handleDeleteEvent}
              />
            ) : (
              <div className="text-center py-8 text-muted-foreground">
                <CalendarIcon className="w-12 h-12 mx-auto mb-4 opacity-30" />
                <p>Clicca su un giorno per vedere o aggiungere eventi</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Add Event Dialog */}
      <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <GraduationCap className="w-5 h-5" />
              Nuova Formazione -{" "}
              {formData.event_date &&
                format(parseISO(formData.event_date), "d MMMM yyyy", { locale: it })}
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-4 py-4">
            {/* Event Type */}
            <div className="space-y-2">
              <Label>Tipo di formazione</Label>
              <RadioGroup
                value={formData.event_type}
                onValueChange={(value: "aula" | "clinica") =>
                  setFormData((prev) => ({ ...prev, event_type: value }))
                }
                className="flex gap-4"
              >
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="aula" id="aula" />
                  <Label htmlFor="aula" className="flex items-center gap-2 cursor-pointer">
                    <GraduationCap className="w-4 h-4 text-blue-500" />
                    In Aula
                  </Label>
                </div>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="clinica" id="clinica" />
                  <Label htmlFor="clinica" className="flex items-center gap-2 cursor-pointer">
                    <Building2 className="w-4 h-4 text-emerald-500" />
                    In Clinica
                  </Label>
                </div>
              </RadioGroup>
            </div>

            {/* Time */}
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="start_time">Ora inizio</Label>
                <Input
                  id="start_time"
                  type="time"
                  value={formData.start_time}
                  onChange={(e) =>
                    setFormData((prev) => ({ ...prev, start_time: e.target.value }))
                  }
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="end_time">Ora fine</Label>
                <Input
                  id="end_time"
                  type="time"
                  value={formData.end_time}
                  onChange={(e) =>
                    setFormData((prev) => ({ ...prev, end_time: e.target.value }))
                  }
                />
              </div>
            </div>

            {/* Location */}
            <div className="space-y-2">
              <Label htmlFor="location">Luogo *</Label>
              <Input
                id="location"
                value={formData.location}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, location: e.target.value }))
                }
                placeholder="Es. Sede Centrale Milano, Sala Formazione A..."
              />
            </div>

            {/* Trainer */}
            <div className="space-y-2">
              <Label htmlFor="trainer">Formatore *</Label>
              <Input
                id="trainer"
                value={formData.trainer}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, trainer: e.target.value }))
                }
                placeholder="Es. Dott. Mario Rossi"
              />
            </div>

            {/* Clinic name (optional) */}
            <div className="space-y-2">
              <Label htmlFor="clinic_name">Nome clinica (opzionale)</Label>
              <Input
                id="clinic_name"
                value={formData.clinic_name || ""}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    clinic_name: e.target.value || null,
                  }))
                }
                placeholder="Es. Oddone DeS"
              />
            </div>

            {/* Participants */}
            <ParticipantSelector
              value={selectedParticipants}
              onChange={setSelectedParticipants}
            />

            {/* Notes */}
            <div className="space-y-2">
              <Label htmlFor="notes">Note (opzionale)</Label>
              <Textarea
                id="notes"
                value={formData.notes || ""}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, notes: e.target.value || null }))
                }
                placeholder="Eventuali note..."
                rows={2}
              />
            </div>

            {/* Push notification toggle */}
            <div className="flex items-center space-x-2 pt-2 border-t">
              <Checkbox
                id="send-notification"
                checked={sendNotification}
                onCheckedChange={(checked) => setSendNotification(checked === true)}
              />
              <Label htmlFor="send-notification" className="cursor-pointer">
                Invia notifica push a tutti gli utenti
              </Label>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setIsAddDialogOpen(false)}>
              Annulla
            </Button>
            <Button onClick={handleSubmit} disabled={addEvent.isPending}>
              {addEvent.isPending ? "Salvataggio..." : "Salva evento"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Event Dialog */}
      <Dialog open={isEditDialogOpen} onOpenChange={(open) => {
        setIsEditDialogOpen(open);
        if (!open) {
          setEditingEvent(null);
          resetFormData();
        }
      }}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Pencil className="w-5 h-5" />
              Modifica Formazione
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-4 py-4">
            {/* Event Date */}
            <div className="space-y-2">
              <Label htmlFor="edit_event_date">Data evento</Label>
              <Input
                id="edit_event_date"
                type="date"
                value={formData.event_date}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, event_date: e.target.value }))
                }
              />
            </div>

            {/* Event Type */}
            <div className="space-y-2">
              <Label>Tipo di formazione</Label>
              <RadioGroup
                value={formData.event_type}
                onValueChange={(value: "aula" | "clinica") =>
                  setFormData((prev) => ({ ...prev, event_type: value }))
                }
                className="flex gap-4"
              >
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="aula" id="edit_aula" />
                  <Label htmlFor="edit_aula" className="flex items-center gap-2 cursor-pointer">
                    <GraduationCap className="w-4 h-4 text-blue-500" />
                    In Aula
                  </Label>
                </div>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="clinica" id="edit_clinica" />
                  <Label htmlFor="edit_clinica" className="flex items-center gap-2 cursor-pointer">
                    <Building2 className="w-4 h-4 text-emerald-500" />
                    In Clinica
                  </Label>
                </div>
              </RadioGroup>
            </div>

            {/* Time */}
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="edit_start_time">Ora inizio</Label>
                <Input
                  id="edit_start_time"
                  type="time"
                  value={formData.start_time}
                  onChange={(e) =>
                    setFormData((prev) => ({ ...prev, start_time: e.target.value }))
                  }
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit_end_time">Ora fine</Label>
                <Input
                  id="edit_end_time"
                  type="time"
                  value={formData.end_time}
                  onChange={(e) =>
                    setFormData((prev) => ({ ...prev, end_time: e.target.value }))
                  }
                />
              </div>
            </div>

            {/* Location */}
            <div className="space-y-2">
              <Label htmlFor="edit_location">Luogo *</Label>
              <Input
                id="edit_location"
                value={formData.location}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, location: e.target.value }))
                }
                placeholder="Es. Sede Centrale Milano, Sala Formazione A..."
              />
            </div>

            {/* Trainer */}
            <div className="space-y-2">
              <Label htmlFor="edit_trainer">Formatore *</Label>
              <Input
                id="edit_trainer"
                value={formData.trainer}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, trainer: e.target.value }))
                }
                placeholder="Es. Dott. Mario Rossi"
              />
            </div>

            {/* Clinic name (optional) */}
            <div className="space-y-2">
              <Label htmlFor="edit_clinic_name">Nome clinica (opzionale)</Label>
              <Input
                id="edit_clinic_name"
                value={formData.clinic_name || ""}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    clinic_name: e.target.value || null,
                  }))
                }
                placeholder="Es. Oddone DeS"
              />
            </div>

            {/* Participants */}
            <ParticipantSelector
              value={selectedParticipants}
              onChange={setSelectedParticipants}
            />

            {/* Notes */}
            <div className="space-y-2">
              <Label htmlFor="edit_notes">Note (opzionale)</Label>
              <Textarea
                id="edit_notes"
                value={formData.notes || ""}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, notes: e.target.value || null }))
                }
                placeholder="Eventuali note..."
                rows={2}
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => {
              setIsEditDialogOpen(false);
              setEditingEvent(null);
              resetFormData();
            }}>
              Annulla
            </Button>
            <Button onClick={handleUpdateSubmit} disabled={updateEvent.isPending}>
              {updateEvent.isPending ? "Salvataggio..." : "Salva modifiche"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default TrainingCalendar;
