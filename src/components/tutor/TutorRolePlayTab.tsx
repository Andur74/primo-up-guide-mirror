import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { useTutorGroup, useTutorRoleplaySessions, useTutorGroupUsers } from "@/hooks/useTutorData";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import { it } from "date-fns/locale";
import { Plus, Calendar, Users, Video, Loader2, Send } from "lucide-react";

const MONTHS = [
  "Gennaio", "Febbraio", "Marzo", "Aprile", "Maggio", "Giugno",
  "Luglio", "Agosto", "Settembre", "Ottobre", "Novembre", "Dicembre"
];

const TutorRolePlayTab = () => {
  const { data: tutorGroup, isLoading: groupLoading } = useTutorGroup();
  const { data: sessions, isLoading: sessionsLoading } = useTutorRoleplaySessions(tutorGroup?.id);
  const { data: groupUsers } = useTutorGroupUsers(tutorGroup?.id);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [formData, setFormData] = useState({
    scheduled_date: "",
    teams_link: "",
    month_number: new Date().getMonth() + 1,
    year: 2026,
  });

  const handleCreateSession = async () => {
    if (!tutorGroup?.id || !formData.scheduled_date) {
      toast({
        title: "Errore",
        description: "Compila tutti i campi obbligatori",
        variant: "destructive",
      });
      return;
    }

    try {
      const { error } = await supabase
        .from('egoless_roleplay_sessions')
        .insert({
          group_id: tutorGroup.id,
          scheduled_date: formData.scheduled_date,
          teams_link: formData.teams_link || null,
          month_number: formData.month_number,
          year: formData.year,
          status: 'scheduled',
        });

      if (error) throw error;

      toast({ title: "Sessione Role Play creata" });
      queryClient.invalidateQueries({ queryKey: ['tutor-roleplay-sessions'] });
      setIsDialogOpen(false);
      setFormData({
        scheduled_date: "",
        teams_link: "",
        month_number: new Date().getMonth() + 1,
        year: 2026,
      });
    } catch (error) {
      console.error("Error creating session:", error);
      toast({
        title: "Errore",
        description: "Impossibile creare la sessione",
        variant: "destructive",
      });
    }
  };

  const handleSendInvites = async (sessionId: string, scheduledDate: string) => {
    if (!groupUsers?.length) {
      toast({
        title: "Nessun partecipante",
        description: "Non ci sono utenti nel gruppo",
        variant: "destructive",
      });
      return;
    }

    setIsSending(true);
    try {
      // Send push notification to all group users
      const userIds = groupUsers.map(u => u.id);
      
      const { error } = await supabase.functions.invoke('send-push-notification', {
        body: {
          event_type: 'roleplay_invite',
          title: '🎭 Role Play Egoless',
          body: `Sei convocato per il Role Play del ${format(new Date(scheduledDate), 'dd MMMM yyyy HH:mm', { locale: it })}`,
          url: '/roleplay',
          user_ids: userIds,
        },
      });

      if (error) throw error;

      toast({ 
        title: "Convocazioni inviate",
        description: `Inviata notifica a ${userIds.length} partecipanti`,
      });
    } catch (error) {
      console.error("Error sending invites:", error);
      toast({
        title: "Errore",
        description: "Impossibile inviare le convocazioni",
        variant: "destructive",
      });
    } finally {
      setIsSending(false);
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
            <Calendar className="w-5 h-5" />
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
                  <TableHead>Data</TableHead>
                  <TableHead>Mese Tema</TableHead>
                  <TableHead>Link Teams</TableHead>
                  <TableHead>Stato</TableHead>
                  <TableHead className="text-right">Azioni</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {sessions.map((session) => (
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
                      {session.teams_link ? (
                        <a 
                          href={session.teams_link} 
                          target="_blank" 
                          rel="noopener noreferrer"
                          className="text-primary hover:underline"
                        >
                          Apri Teams
                        </a>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <Badge variant={
                        session.status === 'completed' ? 'default' :
                        session.status === 'scheduled' ? 'secondary' : 'outline'
                      }>
                        {session.status === 'completed' ? 'Completata' :
                         session.status === 'scheduled' ? 'Programmata' : session.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <Button 
                        variant="outline" 
                        size="sm"
                        onClick={() => handleSendInvites(session.id, session.scheduled_date!)}
                        disabled={isSending || !session.scheduled_date}
                      >
                        {isSending ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <>
                            <Send className="w-4 h-4 mr-1" />
                            Convoca
                          </>
                        )}
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Create Session Dialog */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Nuova Sessione Role Play</DialogTitle>
          </DialogHeader>

          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Data e Ora *</Label>
              <Input
                type="datetime-local"
                value={formData.scheduled_date}
                onChange={(e) => setFormData({ ...formData, scheduled_date: e.target.value })}
              />
            </div>

            <div className="space-y-2">
              <Label>Link Microsoft Teams</Label>
              <Input
                type="url"
                placeholder="https://teams.microsoft.com/..."
                value={formData.teams_link}
                onChange={(e) => setFormData({ ...formData, teams_link: e.target.value })}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Mese Tema</Label>
                <select
                  className="w-full h-10 rounded-md border border-input bg-background px-3"
                  value={formData.month_number}
                  onChange={(e) => setFormData({ ...formData, month_number: parseInt(e.target.value) })}
                >
                  {MONTHS.map((month, i) => (
                    <option key={i + 1} value={i + 1}>{month}</option>
                  ))}
                </select>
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
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setIsDialogOpen(false)}>
              Annulla
            </Button>
            <Button onClick={handleCreateSession}>
              Crea Sessione
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default TutorRolePlayTab;
