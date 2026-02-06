import { useState, useMemo, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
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
import { ScrollArea } from "@/components/ui/scroll-area";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { useRoleplaySessions, useEgolessGroups } from "@/hooks/useEgolessProgram";
import { useAllAMBlocks, useCheckDateBlocked } from "@/hooks/useAMCalendar";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient, useQuery } from "@tanstack/react-query";
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameDay, addMonths, subMonths, parseISO, isToday } from "date-fns";
import { it } from "date-fns/locale";
import { Plus, Calendar as CalendarIcon, Video, ExternalLink, Loader2, MapPin, Link as LinkIcon, Send, Edit2, ChevronLeft, ChevronRight, Trash2, Ban } from "lucide-react";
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

interface RoleplaySession {
  id: string;
  group_id: string;
  tutor_id: string | null;
  month_number: number;
  year: number;
  scheduled_date: string | null;
  session_time: string | null;
  location_type: string | null;
  physical_address: string | null;
  teams_link: string | null;
  status: string;
  initial_notification_sent: boolean | null;
  reminder_7d_sent: boolean | null;
  reminder_1d_sent: boolean | null;
  link_request_sent: boolean | null;
}

// Component to show selected day's sessions
interface AMBlock {
  id: string;
  am_user_id: string;
  am_name?: string;
  blocked_date: string;
  start_time: string | null;
  end_time: string | null;
  reason: string | null;
}

interface DaySessionsProps {
  date: Date;
  sessions: RoleplaySession[];
  groups: { id: string; name: string; tutor_id: string | null }[];
  tutors: { id: string; first_name: string | null; last_name: string | null }[];
  amBlocks?: AMBlock[];
  onAddClick: () => void;
  onEditSession: (session: RoleplaySession) => void;
  onDeleteSession: (session: RoleplaySession) => void;
}

const DaySessions = ({ date, sessions, groups, tutors, amBlocks, onAddClick, onEditSession, onDeleteSession }: DaySessionsProps) => {
  const daySessions = sessions.filter((s) => s.scheduled_date && isSameDay(parseISO(s.scheduled_date), date));
  const dayBlocks = amBlocks?.filter((b) => isSameDay(parseISO(b.blocked_date), date)) || [];

  if (daySessions.length === 0 && dayBlocks.length === 0) {
    return (
      <div className="text-center py-8 text-muted-foreground">
        <CalendarIcon className="w-8 h-8 mx-auto mb-2 opacity-50" />
        <p className="text-sm">Nessun Role Play per questo giorno</p>
        <Button size="sm" className="mt-4" onClick={onAddClick}>
          <Plus className="w-4 h-4 mr-1" />
          Aggiungi Role Play
        </Button>
      </div>
    );
  }

  return (
    <ScrollArea className="h-[300px]">
      <div className="space-y-3 p-1">
        {/* AM Blocks section */}
        {dayBlocks.length > 0 && (
          <div className="space-y-2">
            <p className="text-xs font-medium text-destructive flex items-center gap-1">
              <Ban className="w-3 h-3" />
              Blocchi Area Manager
            </p>
            {dayBlocks.map((block) => (
              <div
                key={block.id}
                className="p-3 rounded-lg border bg-destructive/10 border-destructive/30"
              >
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-destructive" />
                  <span className="font-medium text-foreground">
                    {block.am_name || 'Area Manager'}
                  </span>
                </div>
                <div className="mt-2 space-y-1 text-sm">
                  {(block.start_time || block.end_time) && (
                    <p className="text-foreground">
                      ⏰ {block.start_time?.slice(0, 5) || '00:00'} - {block.end_time?.slice(0, 5) || '23:59'}
                    </p>
                  )}
                  {!block.start_time && !block.end_time && (
                    <p className="text-foreground">⏰ Giornata intera</p>
                  )}
                  {block.reason && (
                    <p className="text-muted-foreground">📝 {block.reason}</p>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Sessions */}
        {daySessions.map((session) => {
          const group = groups.find(g => g.id === session.group_id);
          const tutor = tutors.find(t => t.id === session.tutor_id);
          const statusInfo = STATUS_LABELS[session.status] || STATUS_LABELS.scheduled;
          const locationType = session.location_type || 'teams';

          return (
            <div
              key={session.id}
              className={cn(
                "p-3 rounded-lg border cursor-pointer transition-colors hover:bg-muted/50",
                locationType === "teams"
                  ? "bg-blue-500/10 border-blue-500/30"
                  : "bg-emerald-500/10 border-emerald-500/30"
              )}
              onClick={() => onEditSession(session)}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div
                    className={cn(
                      "w-3 h-3 rounded-full",
                      locationType === "teams" ? "bg-blue-500" : "bg-emerald-500"
                    )}
                  />
                  <span className="font-medium text-foreground">
                    {group?.name || 'Gruppo'}
                  </span>
                  <Badge variant={statusInfo.variant} className="text-xs">
                    {statusInfo.label}
                  </Badge>
                </div>
                <div className="flex items-center gap-1">
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button 
                        size="icon" 
                        variant="ghost" 
                        className="h-7 w-7 text-destructive"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>Eliminare questa sessione?</AlertDialogTitle>
                        <AlertDialogDescription>
                          La sessione Role Play verrà eliminata permanentemente.
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>Annulla</AlertDialogCancel>
                        <AlertDialogAction onClick={() => onDeleteSession(session)}>
                          Elimina
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </div>
              </div>

              <div className="mt-2 space-y-1 text-sm">
                <p className="text-foreground">
                  ⏰ {session.session_time?.slice(0, 5) || '—'}
                </p>
                {locationType === "teams" ? (
                  <p className="text-foreground flex items-center gap-1">
                    <Video className="w-3 h-3" /> Riunione Teams
                    {session.teams_link && (
                      <a 
                        href={session.teams_link} 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="text-primary hover:underline ml-1"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </p>
                ) : (
                  <p className="text-foreground flex items-center gap-1">
                    <MapPin className="w-3 h-3" /> {session.physical_address || 'Luogo fisico'}
                  </p>
                )}
                {tutor && (
                  <p className="text-muted-foreground">
                    👨‍🏫 {tutor.first_name} {tutor.last_name}
                  </p>
                )}
                <p className="text-muted-foreground">
                  📅 Tema: {MONTHS[session.month_number - 1]} {session.year}
                </p>
              </div>
            </div>
          );
        })}

        <Button size="sm" variant="outline" className="w-full mt-2" onClick={onAddClick}>
          <Plus className="w-4 h-4 mr-1" />
          Aggiungi Role Play
        </Button>
      </div>
    </ScrollArea>
  );
};

const EgolessRoleplayTab = () => {
  const { data: sessions, isLoading: sessionsLoading } = useRoleplaySessions();
  const { data: groups, isLoading: groupsLoading } = useEgolessGroups();
  const { data: amBlocks } = useAllAMBlocks();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const checkDateBlocked = useCheckDateBlocked();

  // Calendar state
  const [currentMonth, setCurrentMonth] = useState(() => new Date());
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);

  // Dialog state
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [editingSession, setEditingSession] = useState<RoleplaySession | null>(null);
  const [editLinkSessionId, setEditLinkSessionId] = useState<string | null>(null);
  const [editLinkValue, setEditLinkValue] = useState("");
  const [dateBlockInfo, setDateBlockInfo] = useState<{ blocked: boolean; blocks: any[] } | null>(null);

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

  // Check for AM blocks when date or group changes
  useEffect(() => {
    const checkBlocks = async () => {
      if (formData.scheduled_date && formData.group_id) {
        const result = await checkDateBlocked.mutateAsync({
          date: formData.scheduled_date,
          groupId: formData.group_id,
        });
        setDateBlockInfo(result);
      } else {
        setDateBlockInfo(null);
      }
    };
    checkBlocks();
  }, [formData.scheduled_date, formData.group_id]);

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

  // Calendar days
  const days = useMemo(() => {
    const start = startOfMonth(currentMonth);
    const end = endOfMonth(currentMonth);
    return eachDayOfInterval({ start, end });
  }, [currentMonth]);

  // Get first day of week offset (Monday = 0)
  const firstDayOffset = useMemo(() => {
    const firstDay = startOfMonth(currentMonth).getDay();
    return firstDay === 0 ? 6 : firstDay - 1;
  }, [currentMonth]);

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
    setEditingSession(null);
    setDateBlockInfo(null);
  };

  const handleDayClick = (day: Date) => {
    setSelectedDate(day);
  };

  const handleAddClick = () => {
    if (selectedDate) {
      setFormData(prev => ({
        ...prev,
        scheduled_date: selectedDate,
      }));
      setEditingSession(null);
      setIsDialogOpen(true);
    }
  };

  const handleEditSession = (session: RoleplaySession) => {
    setEditingSession(session);
    setFormData({
      group_id: session.group_id,
      tutor_id: session.tutor_id || "",
      month_number: session.month_number,
      year: session.year,
      scheduled_date: session.scheduled_date ? new Date(session.scheduled_date) : undefined,
      scheduled_time: session.session_time?.slice(0, 5) || "10:00",
      location_type: (session.location_type as "teams" | "physical") || "teams",
      physical_address: session.physical_address || "",
      teams_link: session.teams_link || "",
    });
    setIsDialogOpen(true);
  };

  const handleDeleteSession = async (session: RoleplaySession) => {
    try {
      const { error } = await supabase
        .from('egoless_roleplay_sessions')
        .delete()
        .eq('id', session.id);

      if (error) throw error;

      toast({ title: "Sessione eliminata" });
      queryClient.invalidateQueries({ queryKey: ['egoless-roleplay-sessions'] });
    } catch (error) {
      toast({
        title: "Errore",
        description: "Impossibile eliminare la sessione",
        variant: "destructive",
      });
    }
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

    // Warn about AM blocks (admin can still proceed)
    if (dateBlockInfo?.blocked && !editingSession) {
      // Admin gets a warning but can still create
      console.log('Warning: Date is blocked by AM, but admin can proceed');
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

      if (editingSession) {
        // Update existing session
        const { error } = await supabase.from('egoless_roleplay_sessions').update({
          group_id: formData.group_id,
          tutor_id: formData.tutor_id,
          month_number: formData.month_number,
          year: formData.year,
          scheduled_date: dateTime.toISOString(),
          session_time: formData.scheduled_time,
          location_type: formData.location_type,
          physical_address: formData.location_type === "physical" ? formData.physical_address : null,
          teams_link: formData.location_type === "teams" ? formData.teams_link || null : null,
        }).eq('id', editingSession.id);

        if (error) throw error;
        
        toast({ title: "Sessione aggiornata" });
      } else {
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
      }

      setIsDialogOpen(false);
      resetForm();
      queryClient.invalidateQueries({ queryKey: ['egoless-roleplay-sessions'] });
    } catch (error) {
      console.error('Error saving session:', error);
      toast({
        title: "Errore",
        description: "Impossibile salvare la sessione",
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

  // Get day indicators for calendar
  const getDayIndicators = (day: Date) => {
    if (!sessions) return { hasTeams: false, hasPhysical: false, hasBlock: false };
    const daySessions = sessions.filter((s) => s.scheduled_date && isSameDay(parseISO(s.scheduled_date), day));
    const hasTeams = daySessions.some((s) => s.location_type === "teams" || !s.location_type);
    const hasPhysical = daySessions.some((s) => s.location_type === "physical");
    const hasBlock = amBlocks?.some(b => isSameDay(parseISO(b.blocked_date), day)) || false;
    return { hasTeams, hasPhysical, hasBlock };
  };

  const isLoading = sessionsLoading || groupsLoading;

  if (isLoading) {
    return <Skeleton className="h-64 w-full" />;
  }

  return (
    <div className="space-y-6">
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
              <span className="text-sm">Bloccato da AM</span>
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
                Calendario Role Play Egoless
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
                  const { hasTeams, hasPhysical, hasBlock } = getDayIndicators(day);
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
                        hasBlock && "bg-destructive/10 border-destructive/30",
                      )}
                      onClick={() => handleDayClick(day)}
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
                          {hasTeams && (
                            <div className="w-2 h-2 rounded-full bg-blue-500" />
                          )}
                          {hasPhysical && (
                            <div className="w-2 h-2 rounded-full bg-emerald-500" />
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
              <DaySessions
                date={selectedDate}
                sessions={(sessions as RoleplaySession[]) || []}
                groups={groups || []}
                tutors={tutors || []}
                amBlocks={amBlocks}
                onAddClick={handleAddClick}
                onEditSession={handleEditSession}
                onDeleteSession={handleDeleteSession}
              />
            ) : (
              <div className="text-center py-8 text-muted-foreground">
                <CalendarIcon className="w-8 h-8 mx-auto mb-2 opacity-50" />
                <p className="text-sm">Clicca su un giorno per vedere o aggiungere sessioni</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Sessions Table */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Video className="w-5 h-5" />
            Tutte le Sessioni ({sessions?.length || 0})
          </CardTitle>
        </CardHeader>
        <CardContent>
          {!sessions || sessions.length === 0 ? (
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
                {sessions.map((session) => {
                  const group = groups?.find(g => g.id === session.group_id);
                  const statusInfo = STATUS_LABELS[session.status] || STATUS_LABELS.scheduled;
                  const sessionTutor = tutors?.find(t => t.id === session.tutor_id);
                  const locationType = session.location_type || 'teams';
                  const physicalAddress = session.physical_address;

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
                            <span className="truncate max-w-32" title={physicalAddress || undefined}>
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

      {/* Create/Edit Dialog */}
      <Dialog open={isDialogOpen} onOpenChange={(open) => {
        setIsDialogOpen(open);
        if (!open) resetForm();
      }}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editingSession ? "Modifica Sessione Role Play" : "Nuova Sessione Role Play"}
            </DialogTitle>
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

            {/* AM Block Warning */}
            {dateBlockInfo?.blocked && formData.group_id && (
              <Alert className="border-amber-500 bg-amber-500/10">
                <Ban className="h-4 w-4 text-amber-600" />
                <AlertDescription className="text-amber-800">
                  <strong>Attenzione:</strong> L'Area Manager ha bloccato questa data
                  {dateBlockInfo.blocks[0]?.am_name && (
                    <span className="block text-xs mt-1">
                      Bloccato da: {dateBlockInfo.blocks[0].am_name}
                      {dateBlockInfo.blocks[0].reason && ` - ${dateBlockInfo.blocks[0].reason}`}
                    </span>
                  )}
                  <span className="block text-xs mt-1 italic">
                    Come admin puoi comunque procedere.
                  </span>
                </AlertDescription>
              </Alert>
            )}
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
              {editingSession ? "Salva Modifiche" : "Crea e Invia Convocazione"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default EgolessRoleplayTab;
