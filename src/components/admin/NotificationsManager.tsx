import { useState, useMemo } from 'react';
import { Bell, Send, Settings, History, Users, Building2, UserCog, Calendar, Loader2, Mail } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Checkbox } from '@/components/ui/checkbox';
import { useNotificationSettings, useNotificationLogs, useSubscriptionStats, useSendNotification, usePushEnabledUsers } from '@/hooks/useNotificationSettings';
import { useClinicUsers } from '@/hooks/useClinicUsers';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { format } from 'date-fns';
import { it } from 'date-fns/locale';
import EmailSettingsTab from './EmailSettingsTab';

// Event labels aggiornati per Egoless 2026
const EVENT_LABELS: Record<string, { label: string; description: string; icon: string }> = {
  welcome_egoless: {
    label: 'Benvenuto Egoless',
    description: 'Messaggio di benvenuto dopo la registrazione',
    icon: '🎯',
  },
  account_activated: {
    label: 'Account Attivato',
    description: 'Quando l\'account viene attivato dall\'admin',
    icon: '✅',
  },
  roleplay_invite: {
    label: 'Convocazione Role Play',
    description: 'Quando il tutor convoca una sessione Role Play',
    icon: '🎭',
  },
  roleplay_reminder_24h: {
    label: 'Promemoria Role Play',
    description: 'Promemoria automatico 24h prima del Role Play',
    icon: '⏰',
  },
  new_theme: {
    label: 'Tema del Mese',
    description: 'Annuncio del nuovo tema mensile (1° del mese)',
    icon: '📚',
  },
  new_course: {
    label: 'Nuovo Corso',
    description: 'Quando viene pubblicato un nuovo corso',
    icon: '🎓',
  },
  new_announcement: {
    label: 'Nuovo Annuncio',
    description: 'Annunci importanti dalla piattaforma',
    icon: '📢',
  },
  kpi_updated: {
    label: 'Nuovi KPI',
    description: 'Quando vengono caricati nuovi dati KPI',
    icon: '📊',
  },
  tutor_message: {
    label: 'Messaggio dal Tutor',
    description: 'Messaggi inviati dal tutor al gruppo',
    icon: '💬',
  },
  group_message: {
    label: 'Messaggio di Gruppo',
    description: 'Nuovi messaggi nella chat di gruppo',
    icon: '💬',
  },
};

export default function NotificationsManager() {
  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2">
        <Bell className="h-6 w-6 text-primary" />
        <h2 className="text-2xl font-bold">Gestione Notifiche Push</h2>
      </div>

      <SubscriptionStats />

      <Tabs defaultValue="settings" className="space-y-4">
        <TabsList className="flex-wrap">
          <TabsTrigger value="settings" className="gap-2">
            <Settings className="h-4 w-4" />
            Push
          </TabsTrigger>
          <TabsTrigger value="email" className="gap-2">
            <Mail className="h-4 w-4" />
            Email
          </TabsTrigger>
          <TabsTrigger value="send" className="gap-2">
            <Send className="h-4 w-4" />
            Invio Manuale
          </TabsTrigger>
          <TabsTrigger value="history" className="gap-2">
            <History className="h-4 w-4" />
            Storico
          </TabsTrigger>
        </TabsList>

        <TabsContent value="settings">
          <NotificationSettingsTab />
        </TabsContent>

        <TabsContent value="email">
          <EmailSettingsTab />
        </TabsContent>

        <TabsContent value="send">
          <ManualSendTab />
        </TabsContent>

        <TabsContent value="history">
          <NotificationHistoryTab />
        </TabsContent>
      </Tabs>
    </div>
  );
}

function SubscriptionStats() {
  const { stats, isLoading } = useSubscriptionStats();

  return (
    <Card>
      <CardContent className="pt-6">
        <div className="flex items-center gap-4">
          <div className="bg-primary/10 rounded-full p-3">
            <Users className="h-6 w-6 text-primary" />
          </div>
          <div>
            <p className="text-sm text-muted-foreground">Dispositivi iscritti alle notifiche</p>
            {isLoading ? (
              <Skeleton className="h-8 w-16" />
            ) : (
              <p className="text-3xl font-bold">{stats?.total || 0}</p>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function NotificationSettingsTab() {
  const { settings, isLoading, updateSetting, isUpdating } = useNotificationSettings();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editBody, setEditBody] = useState('');

  const handleEdit = (setting: typeof settings extends (infer T)[] | undefined ? T : never) => {
    if (!setting) return;
    setEditingId(setting.id);
    setEditTitle(setting.title_template);
    setEditBody(setting.body_template);
  };

  const handleSave = (id: string) => {
    updateSetting({
      id,
      title_template: editTitle,
      body_template: editBody,
    });
    setEditingId(null);
  };

  const handleToggle = (id: string, is_automatic: boolean) => {
    updateSetting({ id, is_automatic });
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        {[1, 2, 3, 4].map((i) => (
          <Card key={i}>
            <CardContent className="pt-6">
              <Skeleton className="h-20 w-full" />
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">
        Configura quali eventi inviano notifiche automatiche e personalizza i messaggi.
        Usa <code className="bg-muted px-1 rounded">{'{{variabile}}'}</code> per inserire valori dinamici.
      </p>

      {settings?.map((setting) => {
        const eventInfo = EVENT_LABELS[setting.event_type] || {
          label: setting.event_type,
          description: '',
          icon: '📌',
        };
        const isEditing = editingId === setting.id;

        return (
          <Card key={setting.id}>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span className="text-2xl">{eventInfo.icon}</span>
                  <div>
                    <CardTitle className="text-lg">{eventInfo.label}</CardTitle>
                    <CardDescription>{eventInfo.description}</CardDescription>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Label htmlFor={`auto-${setting.id}`} className="text-sm">
                    Automatico
                  </Label>
                  <Switch
                    id={`auto-${setting.id}`}
                    checked={setting.is_automatic}
                    onCheckedChange={(checked) => handleToggle(setting.id, checked)}
                    disabled={isUpdating}
                  />
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              {isEditing ? (
                <>
                  <div className="space-y-2">
                    <Label>Titolo</Label>
                    <Input
                      value={editTitle}
                      onChange={(e) => setEditTitle(e.target.value)}
                      placeholder="Titolo notifica"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Messaggio</Label>
                    <Textarea
                      value={editBody}
                      onChange={(e) => setEditBody(e.target.value)}
                      placeholder="Corpo del messaggio"
                      rows={2}
                    />
                  </div>
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      onClick={() => handleSave(setting.id)}
                      disabled={isUpdating}
                    >
                      Salva
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setEditingId(null)}
                    >
                      Annulla
                    </Button>
                  </div>
                </>
              ) : (
                <>
                  <div className="bg-muted rounded-lg p-3 space-y-1">
                    <p className="font-medium">{setting.title_template}</p>
                    <p className="text-sm text-muted-foreground">{setting.body_template}</p>
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => handleEdit(setting)}
                  >
                    Modifica template
                  </Button>
                </>
              )}
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}

function ManualSendTab() {
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [url, setUrl] = useState('/');
  const [targetType, setTargetType] = useState<'all' | 'clinic'>('all');
  const [selectedClinics, setSelectedClinics] = useState<string[]>([]);
  
  const sendNotification = useSendNotification();

  // Fetch clinics
  const { data: clinics } = useQuery({
    queryKey: ['clinics-for-notifications'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('clinics')
        .select('*')
        .order('name');
      if (error) throw error;
      return data;
    },
  });

  // Fetch users for selected clinics
  const { data: clinicUsers, isLoading: loadingClinicUsers } = useClinicUsers(selectedClinics);

  // Get user IDs from clinic users
  const clinicUserIds = useMemo(() => {
    return (clinicUsers || []).map(u => u.user_id);
  }, [clinicUsers]);

  // Check how many of these users have push enabled
  const { data: pushEnabledData, isLoading: loadingPushEnabled } = usePushEnabledUsers(clinicUserIds);

  // All clinics sorted by name
  const allClinicsSorted = useMemo(() => {
    return [...(clinics || [])].sort((a, b) => a.name.localeCompare(b.name));
  }, [clinics]);

  const toggleClinic = (clinicId: string) => {
    setSelectedClinics(prev => 
      prev.includes(clinicId) 
        ? prev.filter(id => id !== clinicId)
        : [...prev, clinicId]
    );
  };

  const handleSend = () => {
    if (!title.trim() || !body.trim()) return;
    
    if (targetType === 'clinic' && pushEnabledData && pushEnabledData.userIds.length > 0) {
      // Send only to users who have push enabled
      sendNotification.mutate({
        title,
        body,
        url,
        event_type: 'manual',
        user_ids: pushEnabledData.userIds,
      });
    } else if (targetType === 'all') {
      // Send to all
      sendNotification.mutate({
        title,
        body,
        url,
        event_type: 'manual',
      });
    }
  };

  const isValid = title.trim() && body.trim() && 
    (targetType === 'all' || (targetType === 'clinic' && selectedClinics.length > 0 && (pushEnabledData?.count || 0) > 0));

  const recipientCount = targetType === 'clinic' ? (pushEnabledData?.count || 0) : null;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Invia Notifica Manuale</CardTitle>
        <CardDescription>
          Invia una notifica push a tutti i dispositivi registrati o a specifiche cliniche.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="title">Titolo *</Label>
          <Input
            id="title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Es: 📢 Nuovo aggiornamento!"
            maxLength={50}
          />
          <p className="text-xs text-muted-foreground">{title.length}/50 caratteri</p>
        </div>

        <div className="space-y-2">
          <Label htmlFor="body">Messaggio *</Label>
          <Textarea
            id="body"
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder="Descrivi il contenuto della notifica..."
            rows={3}
            maxLength={200}
          />
          <p className="text-xs text-muted-foreground">{body.length}/200 caratteri</p>
        </div>

        <div className="space-y-2">
          <Label htmlFor="url">URL di destinazione</Label>
          <Input
            id="url"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="/"
          />
          <p className="text-xs text-muted-foreground">
            Dove verrà portato l'utente cliccando sulla notifica
          </p>
        </div>

        <div className="space-y-2">
          <Label>Destinatari</Label>
          <Select value={targetType} onValueChange={(v) => {
            setTargetType(v as typeof targetType);
            if (v === 'all') setSelectedClinics([]);
          }}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">
                <div className="flex items-center gap-2">
                  <Users className="h-4 w-4" />
                  Tutti i dispositivi
                </div>
              </SelectItem>
              <SelectItem value="clinic">
                <div className="flex items-center gap-2">
                  <Building2 className="h-4 w-4" />
                  Per clinica
                </div>
              </SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Clinic selection */}
        {targetType === 'clinic' && (
          <div className="space-y-3">
            <Label>Seleziona cliniche</Label>
            <div className="border rounded-lg p-4 max-h-60 overflow-y-auto space-y-2">
              {allClinicsSorted.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  Nessuna clinica disponibile
                </p>
              ) : (
                allClinicsSorted.map(clinic => (
                  <div key={clinic.id} className="flex items-center space-x-3">
                    <Checkbox
                      id={`notif-${clinic.id}`}
                      checked={selectedClinics.includes(clinic.id)}
                      onCheckedChange={() => toggleClinic(clinic.id)}
                    />
                    <Label htmlFor={`notif-${clinic.id}`} className="flex items-center gap-2 cursor-pointer flex-1">
                      <Building2 className="h-4 w-4 text-muted-foreground" />
                      <span>{clinic.name}</span>
                      <Badge variant="outline" className="ml-auto">
                        <Calendar className="h-3 w-3 mr-1" />
                        {format(new Date(clinic.migration_date), 'd MMM', { locale: it })}
                      </Badge>
                    </Label>
                  </div>
                ))
              )}
            </div>
            {selectedClinics.length > 0 && (
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Users className="h-4 w-4" />
                  {loadingClinicUsers ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <span>{clinicUsers?.length || 0} utenti nelle cliniche selezionate</span>
                  )}
                </div>
                <div className="flex items-center gap-2 text-sm">
                  <Bell className="h-4 w-4 text-primary" />
                  {loadingPushEnabled ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <span className={pushEnabledData?.count === 0 ? 'text-destructive' : 'text-green-600'}>
                      {pushEnabledData?.count || 0} con notifiche push abilitate
                    </span>
                  )}
                </div>
                {!loadingPushEnabled && pushEnabledData?.count === 0 && (clinicUsers?.length || 0) > 0 && (
                  <p className="text-xs text-destructive">
                    ⚠️ Nessun utente delle cliniche selezionate ha le notifiche push abilitate
                  </p>
                )}
              </div>
            )}
          </div>
        )}

        {/* Preview */}
        {title.trim() && body.trim() && (
          <div className="border rounded-lg p-4 bg-muted/50">
            <p className="text-xs text-muted-foreground mb-2">
              Anteprima notifica{recipientCount !== null ? ` (${recipientCount} destinatari)` : ' (tutti i dispositivi)'}:
            </p>
            <div className="flex items-start gap-3">
              <div className="bg-primary rounded-lg p-2 flex-shrink-0">
                <Bell className="h-5 w-5 text-primary-foreground" />
              </div>
              <div>
                <p className="font-semibold">{title}</p>
                <p className="text-sm text-muted-foreground">{body}</p>
              </div>
            </div>
          </div>
        )}

        <Button
          onClick={handleSend}
          disabled={!isValid || sendNotification.isPending}
          className="w-full"
        >
          <Send className="h-4 w-4 mr-2" />
          {sendNotification.isPending ? 'Invio in corso...' : 'Invia Notifica'}
        </Button>
      </CardContent>
    </Card>
  );
}

function NotificationHistoryTab() {
  const { logs, isLoading } = useNotificationLogs();

  if (isLoading) {
    return (
      <div className="space-y-4">
        {[1, 2, 3].map((i) => (
          <Card key={i}>
            <CardContent className="pt-6">
              <Skeleton className="h-16 w-full" />
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  if (!logs?.length) {
    return (
      <Card>
        <CardContent className="pt-6 text-center text-muted-foreground">
          <History className="h-12 w-12 mx-auto mb-4 opacity-50" />
          <p>Nessuna notifica inviata</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {logs.map((log) => {
        const eventInfo = EVENT_LABELS[log.event_type] || {
          label: log.event_type === 'manual' ? 'Manuale' : log.event_type,
          icon: '📌',
        };

        return (
          <Card key={log.id}>
            <CardContent className="pt-6">
              <div className="flex items-start justify-between">
                <div className="flex items-start gap-3">
                  <span className="text-2xl">{eventInfo.icon}</span>
                  <div>
                    <p className="font-semibold">{log.title}</p>
                    <p className="text-sm text-muted-foreground">{log.body}</p>
                    <div className="flex items-center gap-2 mt-2">
                      <Badge variant="outline">
                        {eventInfo.label}
                      </Badge>
                      <span className="text-xs text-muted-foreground">
                        {format(new Date(log.created_at), "d MMM yyyy 'alle' HH:mm", { locale: it })}
                      </span>
                    </div>
                  </div>
                </div>
                <div className="text-right text-sm">
                  <p className="text-green-600">{log.success_count} inviate</p>
                  {log.failure_count > 0 && (
                    <p className="text-red-500">{log.failure_count} fallite</p>
                  )}
                  <p className="text-muted-foreground">su {log.recipients_count}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
