import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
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
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useTutorGroup, useTutorRoleplaySessions, useTutorGroupUsers } from "@/hooks/useTutorData";
import { useCheckDateBlocked } from "@/hooks/useAMCalendar";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/contexts/AuthContext";
import { format } from "date-fns";
import { it } from "date-fns/locale";
import { Plus, Calendar as CalendarIcon, Users, Video, Loader2, Send, MapPin, ExternalLink, Edit2, Ban } from "lucide-react";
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
  month_number: number;
  year: number;
  scheduled_date: Date | undefined;
  scheduled_time: string;
  location_type: "teams" | "physical";
  physical_address: string;
  teams_link: string;
}

const TutorRolePlayTab = () => {
  const { profile } = useAuth();
  const { data: tutorGroup, isLoading: groupLoading } = useTutorGroup();
  const { data: sessions, isLoading: sessionsLoading } = useTutorRoleplaySessions(tutorGroup?.id);
  const { data: groupUsers } = useTutorGroupUsers(tutorGroup?.id);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [editLinkSessionId, setEditLinkSessionId] = useState<string | null>(null);
  const [editLinkValue, setEditLinkValue] = useState("");
  const [dateBlockInfo, setDateBlockInfo] = useState<{ blocked: boolean; blocks: any[] } | null>(null);

  const checkDateBlocked = useCheckDateBlocked();

  const [formData, setFormData] = useState<FormData>({
    month_number: new Date().getMonth() + 1,
    year: 2026,
    scheduled_date: undefined,
    scheduled_time: "10:00",
    location_type: "teams",
    physical_address: "",
    teams_link: "",
  });

  const resetForm = () => {
    setFormData({
      month_number: new Date().getMonth() + 1,
      year: 2026,
      scheduled_date: undefined,
      scheduled_time: "10:00",
      location_type: "teams",
      physical_address: "",
      teams_link: "",
    });
    setDateBlockInfo(null);
  };

  // Check for AM blocks when date changes
  useEffect(() => {
    const checkBlocks = async () => {
      if (formData.scheduled_date && tutorGroup?.id) {
        const result = await checkDateBlocked.mutateAsync({
          date: formData.scheduled_date,
          groupId: tutorGroup.id,
        });
        setDateBlockInfo(result);
      } else {
        setDateBlockInfo(null);
      }
    };
    checkBlocks();
  }, [formData.scheduled_date, tutorGroup?.id]);

  const handleCreateSession = async () => {
    if (!tutorGroup?.id || !formData.scheduled_date || !profile?.id) {
      toast({
        title: "Errore",
        description: "Seleziona una data",
        variant: "destructive",
      });
      return;
    }

    // Check if date is blocked by AM
    if (dateBlockInfo?.blocked) {
      toast({
        title: "Data bloccata",
        description: "L'Area Manager ha bloccato questa data",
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
        group_id: tutorGroup.id,
        tutor_id: profile.id,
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
        p_group_id: tutorGroup.id
      });

      const tutorName = profile ? `${profile.first_name} ${profile.last_name}` : "Tutor";
      const groupName = tutorGroup.name || "Gruppo";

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

      toast({ title: "Sessione Role Play creata", description: "Notifiche inviate ai partecipanti" });
      setIsDialogOpen(false);
      resetForm();
      queryClient.invalidateQueries({ queryKey: ['tutor-roleplay-sessions'] });
    } catch (error) {
      console.error("Error creating session:", error);
      toast({
        title: "Errore",
        description: "Impossibile creare la sessione",
        variant: "destructive",
      });
    } finally {
      setIsSaving(false);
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
      queryClient.invalidateQueries({ queryKey: ['tutor-roleplay-sessions'] });
    } catch (error) {
      toast({
        title: "Errore",
        description: "Impossibile salvare il link",
        variant: "destructive",
      });
    }
  };

  if (groupLoading || sessionsLoading) {
    return <Skeleton className="h-64 w-full" />;
  }

  if (!tutorGroup) {
    return (
      <Card>
        <CardContent className="py-12 text-center">
          <Users className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
          <p className="text-muted-foreground">
            Non sei assegnato a nessun gruppo come tutor.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold">Gruppo: {tutorGroup.name}</h3>
          <p className="text-sm text-muted-foreground">
            {groupUsers?.length || 0} partecipanti
          </p>
        </div>
        <Button onClick={() => setIsDialogOpen(true)}>
          <Plus className="w-4 h-4 mr-2" />
          Nuova Sessione
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <CalendarIcon className="w-5 h-5" />
            Sessioni Role Play
          </CardTitle>
          <CardDescription>
            Gestisci le sessioni Role Play del tuo gruppo
          </CardDescription>
        </CardHeader>
        <CardContent>
          {!sessions?.length ? (
            <div className="text-center py-8 text-muted-foreground">
              <Video className="w-12 h-12 mx-auto mb-4 opacity-50" />
              <p>Nessuna sessione programmata. Crea la prima sessione.</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Data/Ora</TableHead>
                  <TableHead>Mese Tema</TableHead>
                  <TableHead>Luogo</TableHead>
                  <TableHead>Link Teams</TableHead>
                  <TableHead>Stato</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {sessions.map((session) => {
                  const statusInfo = STATUS_LABELS[session.status] || STATUS_LABELS.scheduled;
                  const locationType = (session as any).location_type || 'teams';
                  const physicalAddress = (session as any).physical_address;

                  return (
                    <TableRow key={session.id}>
                      <TableCell className="font-medium">
                        {session.scheduled_date 
                          ? format(new Date(session.scheduled_date), 'dd MMM yyyy HH:mm', { locale: it })
                          : 'Da definire'
                        }
                      </TableCell>
                      <TableCell>
                        {MONTHS[session.month_number - 1]} {session.year}
                      </TableCell>
                      <TableCell>
                        {locationType === 'physical' ? (
                          <div className="flex items-center gap-1 text-sm">
                            <MapPin className="w-3 h-3" />
                            <span className="truncate max-w-24" title={physicalAddress}>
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
                                className="h-8 w-32 text-xs"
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
                              variant="ghost"
                              size="sm"
                              className="h-7 text-xs"
                              onClick={() => {
                                setEditLinkSessionId(session.id);
                                setEditLinkValue("");
                              }}
                            >
                              + Aggiungi link
                            </Button>
                          )
                        ) : (
                          <span className="text-muted-foreground">—</span>
                        )}
                      </TableCell>
                      <TableCell>
                        <Badge variant={statusInfo.variant}>
                          {statusInfo.label}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Create Session Dialog */}
      <Dialog open={isDialogOpen} onOpenChange={(open) => {
        // Prevent closing when interacting with native time/date pickers
        if (!open && document.activeElement?.tagName === "INPUT") {
          return;
        }
        setIsDialogOpen(open);
      }}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Nuova Sessione Role Play</DialogTitle>
          </DialogHeader>

          <div className="space-y-4">
            {/* Date Picker */}
            <div className="space-y-2">
              <Label>Data *</Label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    className={cn(
                      "w-full justify-start text-left font-normal",
                      !formData.scheduled_date && "text-muted-foreground"
                    )}
                  >
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {formData.scheduled_date 
                      ? format(formData.scheduled_date, "PPP", { locale: it })
                      : "Seleziona data"}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar
                    mode="single"
                    selected={formData.scheduled_date}
                    onSelect={(date) => setFormData({ ...formData, scheduled_date: date })}
                    initialFocus
                  />
                </PopoverContent>
              </Popover>
              
              {/* AM Block Warning */}
              {dateBlockInfo?.blocked && (
                <Alert variant="destructive">
                  <Ban className="h-4 w-4" />
                  <AlertDescription>
                    <strong>Data bloccata</strong> dall'Area Manager
                    {dateBlockInfo.blocks[0]?.reason && (
                      <span className="block text-xs mt-1">
                        Motivo: {dateBlockInfo.blocks[0].reason}
                      </span>
                    )}
                  </AlertDescription>
                </Alert>
              )}
            </div>

            {/* Time */}
            <div className="space-y-2">
              <Label>Orario *</Label>
              <Input
                type="time"
                value={formData.scheduled_time}
                onChange={(e) => setFormData({ ...formData, scheduled_time: e.target.value })}
              />
            </div>

            {/* Month/Year */}
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Mese Tema</Label>
                <Select
                  value={String(formData.month_number)}
                  onValueChange={(v) => setFormData({ ...formData, month_number: parseInt(v) })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {MONTHS.map((month, i) => (
                      <SelectItem key={i + 1} value={String(i + 1)}>{month}</SelectItem>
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

            {/* Location Type */}
            <div className="space-y-2">
              <Label>Tipo di luogo</Label>
              <RadioGroup
                value={formData.location_type}
                onValueChange={(v: "teams" | "physical") => setFormData({ ...formData, location_type: v })}
                className="flex gap-4"
              >
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="teams" id="teams" />
                  <Label htmlFor="teams" className="flex items-center gap-2 cursor-pointer">
                    <Video className="w-4 h-4" />
                    Microsoft Teams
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

            {/* Conditional Fields */}
            {formData.location_type === "physical" && (
              <div className="space-y-2">
                <Label>Indirizzo *</Label>
                <Input
                  value={formData.physical_address}
                  onChange={(e) => setFormData({ ...formData, physical_address: e.target.value })}
                  placeholder="Via Roma 123, Milano"
                />
              </div>
            )}

            {formData.location_type === "teams" && (
              <div className="space-y-2">
                <Label>Link Teams (opzionale)</Label>
                <Input
                  type="url"
                  placeholder="https://teams.microsoft.com/..."
                  value={formData.teams_link}
                  onChange={(e) => setFormData({ ...formData, teams_link: e.target.value })}
                />
                <p className="text-xs text-muted-foreground">
                  Se non hai il link, verrà inviata una richiesta all'admin. Potrai aggiungerlo in seguito.
                </p>
              </div>
            )}
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setIsDialogOpen(false)}>
              Annulla
            </Button>
            <Button onClick={handleCreateSession} disabled={isSaving}>
              {isSaving ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Creazione...
                </>
              ) : (
                "Crea Sessione"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default TutorRolePlayTab;
