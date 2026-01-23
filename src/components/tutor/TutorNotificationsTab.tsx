import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { useTutorGroup, useTutorGroupUsers } from "@/hooks/useTutorData";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Bell, Send, Users, Loader2 } from "lucide-react";

const TutorNotificationsTab = () => {
  const { data: tutorGroup, isLoading: groupLoading } = useTutorGroup();
  const { data: groupUsers, isLoading: usersLoading } = useTutorGroupUsers(tutorGroup?.id);
  const { toast } = useToast();

  const [isSending, setIsSending] = useState(false);
  const [formData, setFormData] = useState({
    title: "",
    body: "",
  });

  const handleSendNotification = async () => {
    if (!formData.title.trim() || !formData.body.trim()) {
      toast({
        title: "Errore",
        description: "Compila titolo e messaggio",
        variant: "destructive",
      });
      return;
    }

    if (!groupUsers?.length) {
      toast({
        title: "Nessun destinatario",
        description: "Non ci sono utenti nel tuo gruppo",
        variant: "destructive",
      });
      return;
    }

    setIsSending(true);
    try {
      const userIds = groupUsers.map(u => u.id);

      const { error } = await supabase.functions.invoke('send-push-notification', {
        body: {
          event_type: 'tutor_message',
          title: formData.title,
          body: formData.body,
          url: '/',
          user_ids: userIds,
        },
      });

      if (error) throw error;

      toast({
        title: "Notifica inviata",
        description: `Inviata a ${userIds.length} partecipanti del gruppo`,
      });

      setFormData({ title: "", body: "" });
    } catch (error) {
      console.error("Error sending notification:", error);
      toast({
        title: "Errore",
        description: "Impossibile inviare la notifica",
        variant: "destructive",
      });
    } finally {
      setIsSending(false);
    }
  };

  if (groupLoading || usersLoading) {
    return <Skeleton className="h-64 w-full" />;
  }

  if (!tutorGroup) {
    return (
      <Card>
        <CardContent className="py-12 text-center">
          <Bell className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
          <p className="text-muted-foreground">
            Non sei assegnato a nessun gruppo come tutor.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Bell className="w-5 h-5" />
            Notifiche al Gruppo
          </CardTitle>
          <CardDescription>
            Invia una notifica push a tutti i partecipanti del gruppo "{tutorGroup.name}"
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center gap-2 p-3 bg-muted rounded-lg">
            <Users className="w-5 h-5 text-muted-foreground" />
            <span className="text-sm">
              <strong>{groupUsers?.length || 0}</strong> partecipanti riceveranno la notifica
            </span>
          </div>

          <div className="space-y-2">
            <Label>Titolo *</Label>
            <Input
              placeholder="Es: Promemoria sessione"
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              maxLength={50}
            />
          </div>

          <div className="space-y-2">
            <Label>Messaggio *</Label>
            <Textarea
              placeholder="Scrivi il messaggio da inviare..."
              value={formData.body}
              onChange={(e) => setFormData({ ...formData, body: e.target.value })}
              rows={4}
              maxLength={200}
            />
            <p className="text-xs text-muted-foreground text-right">
              {formData.body.length}/200 caratteri
            </p>
          </div>

          <Button 
            onClick={handleSendNotification} 
            disabled={isSending || !groupUsers?.length}
            className="w-full"
          >
            {isSending ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Invio in corso...
              </>
            ) : (
              <>
                <Send className="w-4 h-4 mr-2" />
                Invia Notifica
              </>
            )}
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Partecipanti del Gruppo</CardTitle>
        </CardHeader>
        <CardContent>
          {!groupUsers?.length ? (
            <p className="text-muted-foreground text-center py-4">
              Nessun partecipante nel gruppo
            </p>
          ) : (
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {groupUsers.map((user) => (
                <div 
                  key={user.id} 
                  className="flex items-center justify-between p-2 rounded-lg bg-muted/50"
                >
                  <div>
                    <p className="font-medium">
                      {user.first_name} {user.last_name}
                    </p>
                    <p className="text-sm text-muted-foreground">{user.email}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default TutorNotificationsTab;
