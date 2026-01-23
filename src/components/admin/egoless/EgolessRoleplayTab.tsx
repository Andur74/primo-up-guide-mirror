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
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { useRoleplaySessions, useEgolessGroups } from "@/hooks/useEgolessProgram";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient, useQuery } from "@tanstack/react-query";
import { format } from "date-fns";
import { it } from "date-fns/locale";
import { Plus, Calendar as CalendarIcon, Video, ExternalLink, Loader2, MapPin, Link as LinkIcon, Send, Edit2 } from "lucide-react";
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

interface FormData {
  group_id: string;
  tutor_id: string;
  month_number: number;
  year: number;
  scheduled_date: Date | undefined;
  scheduled_time: string;
  location_type: "teams" | "physical";
  physical_address: string;
  teams_link: string;
}

const EgolessRoleplayTab = () => {
  const { data: sessions, isLoading: sessionsLoading } = useRoleplaySessions();
  const { data: groups, isLoading: groupsLoading } = useEgolessGroups();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const [filterGroup, setFilterGroup] = useState<string>("__all__");
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [editLinkSessionId, setEditLinkSessionId] = useState<string | null>(null);
  const [editLinkValue, setEditLinkValue] = useState("");

  const [formData, setFormData] = useState<FormData>({
    group_id: "",
    tutor_id: "",
    month_number: new Date().getMonth() + 1,
    year: 2026,
    scheduled_date: undefined,
    scheduled_time: "10:00",
    location_type: "teams",
    physical_address: "",
    teams_link: "",
  });

  // Fetch tutors
  const { data: tutors } = useQuery({
    queryKey: ['available-tutors'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('user_roles')
        .select('user_id, role')
        .in('role', ['tutor', 'cm', 'admin']);

      if (error) throw error;
      
      const userIds = data.map(r => r.user_id);
      const { data: profiles } = await supabase
        .from('profiles')
        .select('id, first_name, last_name, email')
        .in('id', userIds)
        .order('last_name');
      
      return profiles || [];
    }
  });

  // Get tutor assigned to selected group
  const selectedGroup = groups?.find(g => g.id === formData.group_id);

  const resetForm = () => {
    setFormData({
      group_id: "",
      tutor_id: "",
      month_number: new Date().getMonth() + 1,
      year: 2026,
      scheduled_date: undefined,
      scheduled_time: "10:00",
      location_type: "teams",
      physical_address: "",
      teams_link: "",
    });
  };

  const handleCreate = async () => {
    if (!formData.group_id || !formData.scheduled_date || !formData.tutor_id) {
      toast({
        title: "Errore",
        description: "Seleziona gruppo, tutor e data",
        variant: "destructive",
      });
      return;
    }

    if (formData.location_type === "physical" && !formData.physical_address) {
      toast({
        title: "Errore",
        description: "Inserisci l'indirizzo del luogo fisico",
        variant: "destructive",
      });
      return;
    }

    setIsSaving(true);

    try {
      const dateTime = new Date(formData.scheduled_date);
      const [hours, minutes] = formData.scheduled_time.split(':').map(Number);
      dateTime.setHours(hours, minutes, 0, 0);

      // Create session
      const { data: newSession, error } = await supabase.from('egoless_roleplay_sessions').insert({
        group_id: formData.group_id,
        tutor_id: formData.tutor_id,
        month_number: formData.month_number,
        year: formData.year,
        scheduled_date: dateTime.toISOString(),
        session_time: formData.scheduled_time,
        location_type: formData.location_type,
        physical_address: formData.location_type === "physical" ? formData.physical_address : null,
        teams_link: formData.location_type === "teams" ? formData.teams_link || null : null,
        status: 'scheduled',
        initial_notification_sent: false,
        reminder_7d_sent: false,
        reminder_1d_sent: false,
        link_request_sent: false,
      }).select().single();

      if (error) throw error;

      // Get group users for notifications
      const { data: userIds } = await supabase.rpc('get_group_user_ids', {
        p_group_id: formData.group_id
      });

      // Get tutor info
      const tutor = tutors?.find(t => t.id === formData.tutor_id);
      const tutorName = tutor ? `${tutor.first_name} ${tutor.last_name}` : "Tutor";
      const group = groups?.find(g => g.id === formData.group_id);
      const groupName = group?.name || "Gruppo";

      // Format date for email
      const dateFormatted = format(dateTime, "EEEE d MMMM yyyy", { locale: it });
      const timeFormatted = formData.scheduled_time;

      // Determine location text
      let locationText = "";
      if (formData.location_type === "teams") {
        locationText = "Riunione Microsoft Teams";
      } else {
        locationText = formData.physical_address;
      }

      // Send initial invitation email + push to all group users
      if (userIds && userIds.length > 0) {
        // Get user emails
        const { data: userProfiles } = await supabase
          .from('profiles')
          .select('id, email, first_name, last_name')
          .in('id', userIds);

        if (userProfiles && userProfiles.length > 0) {
          // Send emails to all participants
          await supabase.functions.invoke('send-email', {
            body: {
              action: 'send-roleplay-invitation',
              roleplay_data: {
                date: dateFormatted,
                time: timeFormatted,
                location_type: formData.location_type,
                location: locationText,
                tutor_name: tutorName,
                group_name: groupName,
                month_name: MONTHS[formData.month_number - 1],
                has_teams_link: formData.location_type === "teams" && !!formData.teams_link,
              },
              participants: userProfiles.map(p => ({
                email: p.email,
                name: `${p.first_name} ${p.last_name}`,
              })),
            }
          });
        }

        // Send push notification
        await supabase.functions.invoke('send-push-notification', {
          body: {
            event_type: 'roleplay_invitation',
            title: '🎭 Convocazione Role Play',
            body: `Sei convocato per il Role Play del ${dateFormatted} alle ${timeFormatted}`,
            url: '/egoless',
            user_ids: userIds,
          }
        });

        // Update session to mark initial notification sent
        await supabase
          .from('egoless_roleplay_sessions')
          .update({ initial_notification_sent: true })
          .eq('id', newSession.id);
      }

      // If Teams without link, send request to admin
      if (formData.location_type === "teams" && !formData.teams_link) {
        // Get admin emails
        const { data: adminRoles } = await supabase
          .from('user_roles')
          .select('user_id')
          .eq('role', 'admin');

        if (adminRoles && adminRoles.length > 0) {
          const adminIds = adminRoles.map(r => r.user_id);
          const { data: adminProfiles } = await supabase
            .from('profiles')
            .select('email, first_name, last_name')
            .in('id', adminIds);

          if (adminProfiles && adminProfiles.length > 0) {
            await supabase.functions.invoke('send-email', {
              body: {
                action: 'send-roleplay-teams-request',
                roleplay_data: {
                  date: dateFormatted,
                  time: timeFormatted,
                  group_name: groupName,
                  tutor_name: tutorName,
                  month_name: MONTHS[formData.month_number - 1],
                },
                admin_emails: adminProfiles.map(a => a.email),
              }
            });

            // Update session to mark link request sent
            await supabase
              .from('egoless_roleplay_sessions')
              .update({ 
                link_request_sent: true,
                link_requested_at: new Date().toISOString()
              })
              .eq('id', newSession.id);
          }
        }
      }

      toast({ title: "Sessione creata", description: "Notifiche inviate ai partecipanti" });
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

  const handleSaveTeamsLink = async (sessionId: string) => {
    try {
      const { error } = await supabase
        .from('egoless_roleplay_sessions')
        .update({ teams_link: editLinkValue })
        .eq('id', sessionId);

      if (error) throw error;

      toast({ title: "Link Teams salvato", description: "Il link sarà incluso nei reminder" });
      setEditLinkSessionId(null);
      setEditLinkValue("");
      queryClient.invalidateQueries({ queryKey: ['egoless-roleplay-sessions'] });
    } catch (error) {
      toast({
        title: "Errore",
        description: "Impossibile salvare il link",
        variant: "destructive",
      });
    }
  };

  const filteredSessions = filterGroup && filterGroup !== "__all__"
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
              <SelectItem value="__all__">Tutti</SelectItem>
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
                  <TableHead>Tutor</TableHead>
                  <TableHead>Mese</TableHead>
                  <TableHead>Data/Ora</TableHead>
                  <TableHead>Luogo</TableHead>
                  <TableHead>Link Teams</TableHead>
                  <TableHead>Stato</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredSessions.map((session) => {
                  const group = groups?.find(g => g.id === session.group_id);
                  const statusInfo = STATUS_LABELS[session.status] || STATUS_LABELS.scheduled;
                  const sessionTutor = tutors?.find(t => t.id === session.tutor_id);
                  const locationType = (session as any).location_type || 'teams';
                  const physicalAddress = (session as any).physical_address;

                  return (
                    <TableRow key={session.id}>
                      <TableCell className="font-medium">
                        {group?.name || 'Gruppo'}
                      </TableCell>
                      <TableCell>
                        {sessionTutor 
                          ? `${sessionTutor.first_name} ${sessionTutor.last_name}` 
                          : '—'}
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
                        {locationType === 'physical' ? (
                          <div className="flex items-center gap-1 text-sm">
                            <MapPin className="w-3 h-3" />
                            <span className="truncate max-w-32" title={physicalAddress}>
                              {physicalAddress || 'Luogo fisico'}
                            </span>
                          </div>
                        ) : (
                          <Badge variant="outline" className="gap-1">
                            <Video className="w-3 h-3" />
                            Teams
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell>
                        {locationType === 'teams' ? (
                          session.teams_link ? (
                            <div className="flex items-center gap-2">
                              <a 
                                href={session.teams_link} 
                                target="_blank" 
                                rel="noopener noreferrer"
                                className="text-primary hover:underline flex items-center gap-1"
                              >
                                Teams <ExternalLink className="w-3 h-3" />
                              </a>
                              <Button
                                variant="ghost"
                                size="sm"
                                className="h-6 w-6 p-0"
                                onClick={() => {
                                  setEditLinkSessionId(session.id);
                                  setEditLinkValue(session.teams_link || "");
                                }}
                              >
                                <Edit2 className="w-3 h-3" />
                              </Button>
                            </div>
                          ) : editLinkSessionId === session.id ? (
                            <div className="flex items-center gap-2">
                              <Input
                                value={editLinkValue}
                                onChange={(e) => setEditLinkValue(e.target.value)}
                                placeholder="https://teams..."
                                className="h-8 w-40 text-xs"
                              />
                              <Button
                                size="sm"
                                className="h-8"
                                onClick={() => handleSaveTeamsLink(session.id)}
                              >
                                <Send className="w-3 h-3" />
                              </Button>
                            </div>
                          ) : (
                            <Button
                              variant="outline"
                              size="sm"
                              className="h-7 text-xs gap-1"
                              onClick={() => {
                                setEditLinkSessionId(session.id);
                                setEditLinkValue("");
                              }}
                            >
                              <LinkIcon className="w-3 h-3" />
                              Inserisci Link
                            </Button>
                          )
                        ) : (
                          <span className="text-muted-foreground text-sm">N/A</span>
                        )}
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
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Nuova Sessione Role Play</DialogTitle>
          </DialogHeader>

          <div className="space-y-4">
            {/* Group Selection */}
            <div className="space-y-2">
              <Label>Gruppo *</Label>
              <Select
                value={formData.group_id}
                onValueChange={(v) => {
                  const group = groups?.find(g => g.id === v);
                  setFormData({ 
                    ...formData, 
                    group_id: v,
                    tutor_id: group?.tutor_id || formData.tutor_id
                  });
                }}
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

            {/* Tutor Selection */}
            <div className="space-y-2">
              <Label>Tutor *</Label>
              <Select
                value={formData.tutor_id}
                onValueChange={(v) => setFormData({ ...formData, tutor_id: v })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Seleziona tutor" />
                </SelectTrigger>
                <SelectContent>
                  {tutors?.map((t) => (
                    <SelectItem key={t.id} value={t.id}>
                      {t.first_name} {t.last_name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {selectedGroup?.tutor_id && (
                <p className="text-xs text-muted-foreground">
                  Tutor assegnato al gruppo: {tutors?.find(t => t.id === selectedGroup.tutor_id)?.first_name} {tutors?.find(t => t.id === selectedGroup.tutor_id)?.last_name}
                </p>
              )}
            </div>

            {/* Month & Year */}
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Mese Tema</Label>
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

            {/* Date & Time */}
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
                <Label>Ora *</Label>
                <Input
                  type="time"
                  value={formData.scheduled_time}
                  onChange={(e) => setFormData({ ...formData, scheduled_time: e.target.value })}
                />
              </div>
            </div>

            {/* Location Type */}
            <div className="space-y-3">
              <Label>Tipo di Luogo *</Label>
              <RadioGroup
                value={formData.location_type}
                onValueChange={(v) => setFormData({ ...formData, location_type: v as "teams" | "physical" })}
                className="flex gap-4"
              >
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="teams" id="teams" />
                  <Label htmlFor="teams" className="flex items-center gap-2 cursor-pointer">
                    <Video className="w-4 h-4" />
                    Riunione Teams
                  </Label>
                </div>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="physical" id="physical" />
                  <Label htmlFor="physical" className="flex items-center gap-2 cursor-pointer">
                    <MapPin className="w-4 h-4" />
                    Luogo Fisico
                  </Label>
                </div>
              </RadioGroup>
            </div>

            {/* Teams Link or Physical Address */}
            {formData.location_type === "teams" ? (
              <div className="space-y-2">
                <Label>Link Teams</Label>
                <Input
                  value={formData.teams_link}
                  onChange={(e) => setFormData({ ...formData, teams_link: e.target.value })}
                  placeholder="https://teams.microsoft.com/..."
                />
                <p className="text-xs text-muted-foreground">
                  💡 Se non hai ancora il link, lascia vuoto. Verrà inviata una richiesta all'admin per creare l'evento.
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                <Label>Indirizzo *</Label>
                <Input
                  value={formData.physical_address}
                  onChange={(e) => setFormData({ ...formData, physical_address: e.target.value })}
                  placeholder="Via Roma 1, Milano..."
                />
              </div>
            )}
          </div>

          <DialogFooter className="mt-4">
            <Button variant="outline" onClick={() => setIsDialogOpen(false)}>Annulla</Button>
            <Button onClick={handleCreate} disabled={isSaving}>
              {isSaving && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              Crea e Invia Convocazione
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default EgolessRoleplayTab;
