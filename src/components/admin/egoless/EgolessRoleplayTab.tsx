import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useRoleplaySessions, useEgolessGroups } from "@/hooks/useEgolessProgram";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import { it } from "date-fns/locale";
import { Plus, Calendar as CalendarIcon, Video, ExternalLink, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

const MONTHS = [
  "Gennaio", "Febbraio", "Marzo", "Aprile", "Maggio", "Giugno",
  "Luglio", "Agosto", "Settembre", "Ottobre", "Novembre", "Dicembre"
];

const STATUS_LABELS: Record<string, { label: string; variant: "default" | "secondary" | "destructive" | "outline" }> = {
  scheduled: { label: "Programmata", variant: "secondary" },
  completed: { label: "Completata", variant: "default" },
  cancelled: { label: "Annullata", variant: "destructive" },
};

const EgolessRoleplayTab = () => {
  const { data: sessions, isLoading: sessionsLoading } = useRoleplaySessions();
  const { data: groups, isLoading: groupsLoading } = useEgolessGroups();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const [filterGroup, setFilterGroup] = useState<string>("");
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [formData, setFormData] = useState({
    group_id: "",
    month_number: new Date().getMonth() + 1,
    year: 2026,
    scheduled_date: undefined as Date | undefined,
    scheduled_time: "10:00",
    teams_link: "",
  });

  const resetForm = () => {
    setFormData({
      group_id: "",
      month_number: new Date().getMonth() + 1,
      year: 2026,
      scheduled_date: undefined,
      scheduled_time: "10:00",
      teams_link: "",
    });
  };

  const handleCreate = async () => {
    if (!formData.group_id || !formData.scheduled_date) {
      toast({
        title: "Errore",
        description: "Seleziona gruppo e data",
        variant: "destructive",
      });
      return;
    }

    setIsSaving(true);

    try {
      const dateTime = new Date(formData.scheduled_date);
      const [hours, minutes] = formData.scheduled_time.split(':').map(Number);
      dateTime.setHours(hours, minutes, 0, 0);

      const { error } = await supabase.from('egoless_roleplay_sessions').insert({
        group_id: formData.group_id,
        month_number: formData.month_number,
        year: formData.year,
        scheduled_date: dateTime.toISOString(),
        teams_link: formData.teams_link || null,
        status: 'scheduled',
      });

      if (error) throw error;

      toast({ title: "Sessione creata" });
      setIsDialogOpen(false);
      resetForm();
      queryClient.invalidateQueries({ queryKey: ['egoless-roleplay-sessions'] });
    } catch (error) {
      console.error('Error creating session:', error);
      toast({
        title: "Errore",
        description: "Impossibile creare la sessione",
        variant: "destructive",
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleStatusChange = async (sessionId: string, newStatus: string) => {
    try {
      const { error } = await supabase
        .from('egoless_roleplay_sessions')
        .update({ status: newStatus })
        .eq('id', sessionId);

      if (error) throw error;

      toast({ title: "Stato aggiornato" });
      queryClient.invalidateQueries({ queryKey: ['egoless-roleplay-sessions'] });
    } catch (error) {
      toast({
        title: "Errore",
        description: "Impossibile aggiornare lo stato",
        variant: "destructive",
      });
    }
  };

  const filteredSessions = filterGroup 
    ? sessions?.filter(s => s.group_id === filterGroup)
    : sessions;

  const isLoading = sessionsLoading || groupsLoading;

  if (isLoading) {
    return <Skeleton className="h-64 w-full" />;
  }

  return (
    <div className="space-y-4">
      {/* Filters & Actions */}
      <div className="flex flex-wrap gap-4 items-end">
        <div className="space-y-2">
          <Label>Filtra per Gruppo</Label>
          <Select value={filterGroup} onValueChange={setFilterGroup}>
            <SelectTrigger className="w-48">
              <SelectValue placeholder="Tutti i gruppi" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="">Tutti</SelectItem>
              {groups?.map((g) => (
                <SelectItem key={g.id} value={g.id}>{g.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <Button onClick={() => setIsDialogOpen(true)} className="ml-auto">
          <Plus className="w-4 h-4 mr-2" />
          Nuova Sessione
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Video className="w-5 h-5" />
            Sessioni Role Play ({filteredSessions?.length || 0})
          </CardTitle>
        </CardHeader>
        <CardContent>
          {!filteredSessions || filteredSessions.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <Video className="w-12 h-12 mx-auto mb-4 opacity-50" />
              <p>Nessuna sessione programmata.</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Gruppo</TableHead>
                  <TableHead>Mese</TableHead>
                  <TableHead>Data/Ora</TableHead>
                  <TableHead>Link Teams</TableHead>
                  <TableHead>Stato</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredSessions.map((session) => {
                  const group = groups?.find(g => g.id === session.group_id);
                  const statusInfo = STATUS_LABELS[session.status] || STATUS_LABELS.scheduled;

                  return (
                    <TableRow key={session.id}>
                      <TableCell className="font-medium">
                        {group?.name || 'Gruppo'}
                      </TableCell>
                      <TableCell>
                        {MONTHS[session.month_number - 1]} {session.year}
                      </TableCell>
                      <TableCell>
                        {session.scheduled_date 
                          ? format(new Date(session.scheduled_date), "dd/MM/yyyy HH:mm", { locale: it })
                          : '—'}
                      </TableCell>
                      <TableCell>
                        {session.teams_link ? (
                          <a 
                            href={session.teams_link} 
                            target="_blank" 
                            rel="noopener noreferrer"
                            className="text-primary hover:underline flex items-center gap-1"
                          >
                            Teams <ExternalLink className="w-3 h-3" />
                          </a>
                        ) : '—'}
                      </TableCell>
                      <TableCell>
                        <Select
                          value={session.status}
                          onValueChange={(v) => handleStatusChange(session.id, v)}
                        >
                          <SelectTrigger className="w-36">
                            <Badge variant={statusInfo.variant}>
                              {statusInfo.label}
                            </Badge>
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="scheduled">Programmata</SelectItem>
                            <SelectItem value="completed">Completata</SelectItem>
                            <SelectItem value="cancelled">Annullata</SelectItem>
                          </SelectContent>
                        </Select>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Create Dialog */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Nuova Sessione Role Play</DialogTitle>
          </DialogHeader>

          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Gruppo *</Label>
              <Select
                value={formData.group_id}
                onValueChange={(v) => setFormData({ ...formData, group_id: v })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Seleziona gruppo" />
                </SelectTrigger>
                <SelectContent>
                  {groups?.map((g) => (
                    <SelectItem key={g.id} value={g.id}>{g.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Mese</Label>
                <Select
                  value={formData.month_number.toString()}
                  onValueChange={(v) => setFormData({ ...formData, month_number: parseInt(v) })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {MONTHS.map((month, i) => (
                      <SelectItem key={i + 1} value={(i + 1).toString()}>
                        {month}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>Anno</Label>
                <Input
                  type="number"
                  value={formData.year}
                  onChange={(e) => setFormData({ ...formData, year: parseInt(e.target.value) || 2026 })}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Data *</Label>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button 
                      variant="outline" 
                      className={cn("w-full justify-start", !formData.scheduled_date && "text-muted-foreground")}
                    >
                      <CalendarIcon className="mr-2 h-4 w-4" />
                      {formData.scheduled_date 
                        ? format(formData.scheduled_date, "dd/MM/yyyy") 
                        : "Seleziona"}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0">
                    <Calendar
                      mode="single"
                      selected={formData.scheduled_date}
                      onSelect={(date) => setFormData({ ...formData, scheduled_date: date })}
                      locale={it}
                    />
                  </PopoverContent>
                </Popover>
              </div>

              <div className="space-y-2">
                <Label>Ora</Label>
                <Input
                  type="time"
                  value={formData.scheduled_time}
                  onChange={(e) => setFormData({ ...formData, scheduled_time: e.target.value })}
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label>Link Teams</Label>
              <Input
                value={formData.teams_link}
                onChange={(e) => setFormData({ ...formData, teams_link: e.target.value })}
                placeholder="https://teams.microsoft.com/..."
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setIsDialogOpen(false)}>Annulla</Button>
            <Button onClick={handleCreate} disabled={isSaving}>
              {isSaving && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              Crea Sessione
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default EgolessRoleplayTab;
