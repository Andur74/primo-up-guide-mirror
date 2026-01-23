import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { useEmailSettings, EmailSetting } from '@/hooks/useEmailSettings';

// Event labels per email (in italiano)
const EMAIL_EVENT_LABELS: Record<string, { label: string; description: string; icon: string }> = {
  welcome_egoless: {
    label: 'Benvenuto Egoless',
    description: 'Email di benvenuto dopo la registrazione',
    icon: '🎯',
  },
  account_activated: {
    label: 'Account Attivato',
    description: 'Quando l\'account viene attivato dall\'admin',
    icon: '✅',
  },
  roleplay_invite: {
    label: 'Convocazione Role Play',
    description: 'Email di convocazione per sessione Role Play',
    icon: '🎭',
  },
  roleplay_reminder_24h: {
    label: 'Promemoria Role Play',
    description: 'Promemoria 24h prima del Role Play (opzionale)',
    icon: '⏰',
  },
  new_theme: {
    label: 'Tema del Mese',
    description: 'Annuncio del nuovo tema mensile',
    icon: '📚',
  },
  new_course: {
    label: 'Nuovo Corso',
    description: 'Quando viene pubblicato un nuovo corso',
    icon: '🎓',
  },
  kpi_updated: {
    label: 'Nuovi KPI',
    description: 'Quando vengono caricati nuovi dati KPI',
    icon: '📊',
  },
};

export default function EmailSettingsTab() {
  const { settings, isLoading, updateSetting, isUpdating } = useEmailSettings();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editSubject, setEditSubject] = useState('');
  const [editBody, setEditBody] = useState('');

  const handleEdit = (setting: EmailSetting) => {
    setEditingId(setting.id);
    setEditSubject(setting.subject_template);
    setEditBody(setting.body_template);
  };

  const handleSave = (id: string) => {
    updateSetting({
      id,
      subject_template: editSubject,
      body_template: editBody,
    });
    setEditingId(null);
  };

  const handleToggle = (id: string, is_enabled: boolean) => {
    updateSetting({ id, is_enabled });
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
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold">Configurazione Email Automatiche</h3>
          <p className="text-sm text-muted-foreground">
            Configura quali eventi inviano email e personalizza i template.
            Usa <code className="bg-muted px-1 rounded">{'{{variabile}}'}</code> per valori dinamici.
          </p>
        </div>
        <Badge variant="outline" className="gap-1">
          📧 Via Resend
        </Badge>
      </div>

      <div className="text-sm text-muted-foreground bg-muted/50 rounded-lg p-3 mb-4">
        <strong>Variabili disponibili:</strong> {`{{name}}`}, {`{{email}}`}, {`{{date}}`}, {`{{time}}`}, {`{{month}}`}, {`{{year}}`}, {`{{title}}`}, {`{{teams_link}}`}, {`{{app_url}}`}
      </div>

      {settings?.map((setting) => {
        const eventInfo = EMAIL_EVENT_LABELS[setting.event_type] || {
          label: setting.event_type,
          description: '',
          icon: '📧',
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
                  <Label htmlFor={`email-${setting.id}`} className="text-sm">
                    Attivo
                  </Label>
                  <Switch
                    id={`email-${setting.id}`}
                    checked={setting.is_enabled}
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
                    <Label>Oggetto Email</Label>
                    <Input
                      value={editSubject}
                      onChange={(e) => setEditSubject(e.target.value)}
                      placeholder="Oggetto email"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Corpo Email (testo)</Label>
                    <Textarea
                      value={editBody}
                      onChange={(e) => setEditBody(e.target.value)}
                      placeholder="Contenuto dell'email..."
                      rows={6}
                      className="font-mono text-sm"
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
                  <div className="bg-muted rounded-lg p-3 space-y-2">
                    <div>
                      <span className="text-xs text-muted-foreground">Oggetto:</span>
                      <p className="font-medium">{setting.subject_template}</p>
                    </div>
                    <div>
                      <span className="text-xs text-muted-foreground">Corpo:</span>
                      <pre className="text-sm text-muted-foreground whitespace-pre-wrap font-sans">
                        {setting.body_template.substring(0, 200)}
                        {setting.body_template.length > 200 ? '...' : ''}
                      </pre>
                    </div>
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

      {(!settings || settings.length === 0) && (
        <Card>
          <CardContent className="pt-6 text-center text-muted-foreground">
            Nessuna configurazione email disponibile.
          </CardContent>
        </Card>
      )}
    </div>
  );
}
