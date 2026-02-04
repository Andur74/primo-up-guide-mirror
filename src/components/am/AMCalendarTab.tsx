import { useState, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { useAMRoleplaySessions, useAMCalendarBlocks, useAddAMBlock, useRemoveAMBlock, AMRoleplaySession, AMCalendarBlock } from "@/hooks/useAMCalendar";
import { useToast } from "@/hooks/use-toast";
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameDay, addMonths, subMonths, parseISO, isToday } from "date-fns";
import { it } from "date-fns/locale";
import { Calendar as CalendarIcon, Video, MapPin, ChevronLeft, ChevronRight, Ban, Trash2, Plus, ExternalLink, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

interface AMCalendarTabProps {
  clinicIds?: string[];
}

interface DayDetailProps {
  date: Date;
  sessions: AMRoleplaySession[];
  blocks: AMCalendarBlock[];
  onAddBlock: () => void;
  onRemoveBlock: (blockId: string) => void;
}

const DayDetail = ({ date, sessions, blocks, onAddBlock, onRemoveBlock }: DayDetailProps) => {
  const daySessions = sessions.filter(s => s.scheduled_date && isSameDay(parseISO(s.scheduled_date), date));
  const dayBlocks = blocks.filter(b => isSameDay(parseISO(b.blocked_date), date));

  return (
    <ScrollArea className="h-[350px]">
      <div className="space-y-4 p-1">
        {/* Blocks for this day */}
        {dayBlocks.length > 0 && (
          <div className="space-y-2">
            <h4 className="text-sm font-medium text-destructive flex items-center gap-1">
              <Ban className="w-4 h-4" />
              Giorni Bloccati
            </h4>
            {dayBlocks.map(block => (
              <div key={block.id} className="p-3 rounded-lg bg-destructive/10 border border-destructive/30">
                <div className="flex items-center justify-between">
                  <div>
                    {block.start_time && block.end_time ? (
                      <p className="text-sm font-medium">
                        {block.start_time.slice(0, 5)} - {block.end_time.slice(0, 5)}
                      </p>
                    ) : (
                      <p className="text-sm font-medium">Tutto il giorno</p>
                    )}
                    {block.reason && (
                      <p className="text-sm text-muted-foreground">{block.reason}</p>
                    )}
                  </div>
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button size="icon" variant="ghost" className="h-7 w-7 text-destructive">
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>Rimuovere il blocco?</AlertDialogTitle>
                        <AlertDialogDescription>
                          I tutor potranno fissare sessioni in questa data.
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>Annulla</AlertDialogCancel>
                        <AlertDialogAction onClick={() => onRemoveBlock(block.id)}>
                          Rimuovi
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Sessions for this day */}
        {daySessions.length > 0 && (
          <div className="space-y-2">
            <h4 className="text-sm font-medium flex items-center gap-1">
              <Video className="w-4 h-4" />
              Sessioni Role Play
            </h4>
            {daySessions.map(session => (
              <div
                key={session.id}
                className={cn(
                  "p-3 rounded-lg border",
                  session.location_type === "physical"
                    ? "bg-emerald-500/10 border-emerald-500/30"
                    : "bg-blue-500/10 border-blue-500/30"
                )}
              >
                <div className="flex items-center gap-2 mb-1">
                  <div
                    className={cn(
                      "w-3 h-3 rounded-full",
                      session.location_type === "physical" ? "bg-emerald-500" : "bg-blue-500"
                    )}
                  />
                  <span className="font-medium text-foreground">{session.group_name}</span>
                  <Badge variant="secondary" className="text-xs">
                    {session.status === 'scheduled' ? 'Programmata' : session.status === 'completed' ? 'Completata' : 'Annullata'}
                  </Badge>
                </div>
                <div className="space-y-1 text-sm">
                  <p>⏰ {session.session_time?.slice(0, 5) || '—'}</p>
                  {session.location_type === "physical" ? (
                    <p className="flex items-center gap-1">
                      <MapPin className="w-3 h-3" /> {session.physical_address || 'Luogo fisico'}
                    </p>
                  ) : (
                    <p className="flex items-center gap-1">
                      <Video className="w-3 h-3" /> Teams
                      {session.teams_link && (
                        <a
                          href={session.teams_link}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-primary hover:underline ml-1"
                        >
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </p>
                  )}
                  {session.tutor_name && (
                    <p className="text-muted-foreground">👨‍🏫 {session.tutor_name}</p>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* No content */}
        {daySessions.length === 0 && dayBlocks.length === 0 && (
          <div className="text-center py-8 text-muted-foreground">
            <CalendarIcon className="w-8 h-8 mx-auto mb-2 opacity-50" />
            <p className="text-sm">Nessuna sessione o blocco</p>
          </div>
        )}

        {/* Add Block Button */}
        <Button size="sm" variant="outline" className="w-full" onClick={onAddBlock}>
          <Ban className="w-4 h-4 mr-1" />
          Blocca questa data
        </Button>
      </div>
    </ScrollArea>
  );
};

const AMCalendarTab = ({ clinicIds }: AMCalendarTabProps) => {
  const { toast } = useToast();
  const [currentMonth, setCurrentMonth] = useState(() => new Date());
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [isBlockDialogOpen, setIsBlockDialogOpen] = useState(false);
  const [blockReason, setBlockReason] = useState("");
  const [blockStartTime, setBlockStartTime] = useState<string>("");
  const [blockEndTime, setBlockEndTime] = useState<string>("");
  const [isAllDay, setIsAllDay] = useState(true);

  const { data: sessions, isLoading: sessionsLoading } = useAMRoleplaySessions(clinicIds);
  const { data: blocks, isLoading: blocksLoading } = useAMCalendarBlocks();
  const addBlock = useAddAMBlock();
  const removeBlock = useRemoveAMBlock();

  // Calendar days
  const days = useMemo(() => {
    const start = startOfMonth(currentMonth);
    const end = endOfMonth(currentMonth);
    return eachDayOfInterval({ start, end });
  }, [currentMonth]);

  // First day offset (Monday = 0)
  const firstDayOffset = useMemo(() => {
    const firstDay = startOfMonth(currentMonth).getDay();
    return firstDay === 0 ? 6 : firstDay - 1;
  }, [currentMonth]);

  const handleAddBlock = async () => {
    if (!selectedDate) return;

    try {
      await addBlock.mutateAsync({
        blocked_date: selectedDate,
        start_time: isAllDay ? null : blockStartTime || null,
        end_time: isAllDay ? null : blockEndTime || null,
        reason: blockReason || null,
      });

      toast({ title: "Data bloccata", description: "I tutor non potranno fissare sessioni in questa data" });
      setIsBlockDialogOpen(false);
      setBlockReason("");
      setBlockStartTime("");
      setBlockEndTime("");
      setIsAllDay(true);
    } catch (error) {
      toast({
        title: "Errore",
        description: "Impossibile bloccare la data",
        variant: "destructive",
      });
    }
  };

  const handleRemoveBlock = async (blockId: string) => {
    try {
      await removeBlock.mutateAsync(blockId);
      toast({ title: "Blocco rimosso" });
    } catch (error) {
      toast({
        title: "Errore",
        description: "Impossibile rimuovere il blocco",
        variant: "destructive",
      });
    }
  };

  // Get day indicators
  const getDayIndicators = (day: Date) => {
    const hasSession = sessions?.some(s => s.scheduled_date && isSameDay(parseISO(s.scheduled_date), day));
    const hasBlock = blocks?.some(b => isSameDay(parseISO(b.blocked_date), day));
    return { hasSession, hasBlock };
  };

  const isLoading = sessionsLoading || blocksLoading;

  if (isLoading) {
    return <Skeleton className="h-96 w-full" />;
  }

  return (
    <div className="space-y-4">
      {/* Legend */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-wrap gap-4 items-center">
            <span className="text-sm font-medium text-muted-foreground">Legenda:</span>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-blue-500" />
              <span className="text-sm">Role Play Teams</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-emerald-500" />
              <span className="text-sm">Role Play Fisico</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-destructive" />
              <span className="text-sm">Giorno Bloccato</span>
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
                <div key={`empty-${i}`} className="aspect-square p-1" />
              ))}

              {/* Days */}
              <AnimatePresence mode="wait">
                {days.map((day) => {
                  const { hasSession, hasBlock } = getDayIndicators(day);
                  const isSelected = selectedDate && isSameDay(day, selectedDate);

                  return (
                    <motion.button
                      key={day.toISOString()}
                      initial={{ opacity: 0, scale: 0.9 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.9 }}
                      className={cn(
                        "aspect-square p-1 rounded-lg border transition-all relative",
                        "hover:bg-accent hover:border-primary/50",
                        isSelected && "border-primary bg-primary/10 ring-2 ring-primary/20",
                        isToday(day) && "ring-1 ring-primary",
                        hasBlock && "bg-destructive/10 border-destructive/30"
                      )}
                      onClick={() => setSelectedDate(day)}
                    >
                      <div className="flex flex-col h-full">
                        <span className={cn(
                          "text-sm font-medium",
                          isToday(day) && "text-primary"
                        )}>
                          {format(day, "d")}
                        </span>
                        {/* Indicators */}
                        <div className="flex-1 flex items-end justify-center gap-0.5 pb-0.5">
                          {hasSession && (
                            <div className="w-2 h-2 rounded-full bg-blue-500" />
                          )}
                          {hasBlock && (
                            <div className="w-2 h-2 rounded-full bg-destructive" />
                          )}
                        </div>
                      </div>
                    </motion.button>
                  );
                })}
              </AnimatePresence>
            </div>
          </CardContent>
        </Card>

        {/* Selected Day Details */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-lg">
              {selectedDate
                ? format(selectedDate, "EEEE d MMMM", { locale: it })
                : "Seleziona un giorno"}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {selectedDate ? (
              <DayDetail
                date={selectedDate}
                sessions={sessions || []}
                blocks={blocks || []}
                onAddBlock={() => setIsBlockDialogOpen(true)}
                onRemoveBlock={handleRemoveBlock}
              />
            ) : (
              <div className="text-center py-8 text-muted-foreground">
                <CalendarIcon className="w-8 h-8 mx-auto mb-2 opacity-50" />
                <p className="text-sm">Clicca su un giorno per vedere i dettagli</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Block Dialog */}
      <Dialog open={isBlockDialogOpen} onOpenChange={setIsBlockDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Ban className="w-5 h-5 text-destructive" />
              Blocca Data
            </DialogTitle>
          </DialogHeader>

          {selectedDate && (
            <div className="space-y-4">
              <div className="p-3 bg-muted rounded-lg">
                <p className="font-medium capitalize">
                  {format(selectedDate, "EEEE d MMMM yyyy", { locale: it })}
                </p>
              </div>

              <div className="space-y-2">
                <Label>Tipo di blocco</Label>
                <div className="flex gap-4">
                  <Button
                    variant={isAllDay ? "default" : "outline"}
                    size="sm"
                    onClick={() => setIsAllDay(true)}
                  >
                    Tutto il giorno
                  </Button>
                  <Button
                    variant={!isAllDay ? "default" : "outline"}
                    size="sm"
                    onClick={() => setIsAllDay(false)}
                  >
                    Fascia oraria
                  </Button>
                </div>
              </div>

              {!isAllDay && (
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Ora inizio</Label>
                    <Input
                      type="time"
                      value={blockStartTime}
                      onChange={(e) => setBlockStartTime(e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Ora fine</Label>
                    <Input
                      type="time"
                      value={blockEndTime}
                      onChange={(e) => setBlockEndTime(e.target.value)}
                    />
                  </div>
                </div>
              )}

              <div className="space-y-2">
                <Label>Motivo (opzionale)</Label>
                <Input
                  placeholder="Es. Riunione Regionale"
                  value={blockReason}
                  onChange={(e) => setBlockReason(e.target.value)}
                />
              </div>
            </div>
          )}

          <DialogFooter>
            <Button variant="outline" onClick={() => setIsBlockDialogOpen(false)}>
              Annulla
            </Button>
            <Button
              onClick={handleAddBlock}
              disabled={addBlock.isPending}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {addBlock.isPending ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Blocco...
                </>
              ) : (
                <>
                  <Ban className="w-4 h-4 mr-2" />
                  Blocca Data
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AMCalendarTab;
