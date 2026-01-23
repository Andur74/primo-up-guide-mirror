import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Loader2, Save, Eye, Copy, RotateCcw, Mail } from 'lucide-react';
import { useEmailTemplates, EmailTemplate } from '@/hooks/useEmailTemplates';
import { toast } from '@/hooks/use-toast';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { ScrollArea } from '@/components/ui/scroll-area';

// Template type icons and labels
const TEMPLATE_INFO: Record<string, { icon: string; label: string; description: string }> = {
  welcome: { icon: '🎯', label: 'Benvenuto Egoless', description: 'Email di benvenuto dopo la registrazione' },
  roleplay_invitation: { icon: '🎭', label: 'Convocazione Role Play', description: 'Email di convocazione per sessione Role Play' },
  roleplay_reminder_7d: { icon: '⏰', label: 'Promemoria 7 giorni', description: 'Reminder 7 giorni prima del Role Play' },
  roleplay_reminder_1d: { icon: '🚨', label: 'Promemoria 1 giorno', description: 'Reminder 1 giorno prima del Role Play' },
  training_invitation: { icon: '🎓', label: 'Convocazione Formazione', description: 'Convocazione per sessione formativa' },
  training_cancellation: { icon: '❌', label: 'Annullamento Formazione', description: 'Notifica di cancellazione formazione' },
  training_date_changed: { icon: '📅', label: 'Cambio Data', description: 'Notifica modifica data formazione' },
  new_theme: { icon: '📚', label: 'Nuovo Tema', description: 'Annuncio nuovo tema del mese' },
  kpi_updated: { icon: '📊', label: 'Nuovi KPI', description: 'Notifica nuovi dati KPI disponibili' },
  account_activated: { icon: '✅', label: 'Account Attivato', description: 'Notifica attivazione account' },
  newsletter: { icon: '📧', label: 'Newsletter', description: 'Template generico per newsletter' },
};

const TemplateEditor: React.FC = () => {
  const { templates, isLoading, updateTemplate } = useEmailTemplates();
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>('');
  const [subject, setSubject] = useState('');
  const [htmlContent, setHtmlContent] = useState('');
  const [showPreview, setShowPreview] = useState(false);

  const selectedTemplate = templates?.find(t => t.id === selectedTemplateId);

  useEffect(() => {
    if (selectedTemplate) {
      setSubject(selectedTemplate.subject);
      setHtmlContent(selectedTemplate.html_content);
    }
  }, [selectedTemplate]);

  const handleSave = () => {
    if (!selectedTemplateId) return;
    updateTemplate.mutate({ id: selectedTemplateId, subject, html_content: htmlContent });
  };

  const handleCopyVariable = (variable: string) => {
    navigator.clipboard.writeText(`{{${variable}}}`);
    toast({ title: 'Copiato!', description: `{{${variable}}} copiato negli appunti` });
  };

  const getTemplateInfo = (templateType: string) => {
    return TEMPLATE_INFO[templateType] || { icon: '📧', label: templateType, description: '' };
  };

  const getPreviewHtml = () => {
    let preview = htmlContent;
    const sampleData: Record<string, string> = {
      recipient_name: 'Mario Rossi',
      clinic_name: 'Clinica Demo',
      event_date: '20 gennaio 2026',
      start_time: '09:00',
      end_time: '13:00',
      location: 'Sala Formazione Milano',
      trainer: 'Dr. Bianchi',
      tutor_name: 'Lucia Verdi',
      month: 'Gennaio',
      year: '2026',
      date: '20/01/2026',
      time: '10:00',
      location_type: 'Teams',
      teams_link: 'https://teams.microsoft.com/...',
      theme_title: 'La Comunicazione Efficace',
      theme_description: 'Impara le tecniche di comunicazione per migliorare le relazioni con i clienti.',
      old_date: '15 gennaio 2026',
      new_date: '20 gennaio 2026',
      subject: 'Oggetto Newsletter di Esempio',
      content: '<p>Questo è un esempio di contenuto newsletter.</p>',
    };

    for (const [key, value] of Object.entries(sampleData)) {
      preview = preview.replace(new RegExp(`\\{\\{${key}\\}\\}`, 'g'), value);
    }
    return preview;
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-8">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Info Banner */}
      <div className="bg-muted/50 rounded-lg p-4 flex items-start gap-3">
        <Mail className="h-5 w-5 text-primary mt-0.5" />
        <div>
          <p className="font-medium text-sm">Template Email Automatiche</p>
          <p className="text-sm text-muted-foreground">
            Seleziona un template per modificarne l'oggetto e il contenuto HTML. 
            Le modifiche saranno applicate a tutte le email future di quel tipo.
          </p>
        </div>
      </div>

      {/* Template Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {templates?.map(template => {
          const info = getTemplateInfo(template.template_type);
          const isSelected = template.id === selectedTemplateId;
          return (
            <Card 
              key={template.id} 
              className={`cursor-pointer transition-all hover:border-primary/50 ${
                isSelected ? 'border-primary ring-2 ring-primary/20' : ''
              }`}
              onClick={() => setSelectedTemplateId(template.id)}
            >
              <CardHeader className="pb-2">
                <div className="flex items-center gap-2">
                  <span className="text-2xl">{info.icon}</span>
                  <div className="flex-1 min-w-0">
                    <CardTitle className="text-sm font-medium truncate">{template.name}</CardTitle>
                    <CardDescription className="text-xs truncate">{info.description}</CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="pt-0">
                <p className="text-xs text-muted-foreground truncate">
                  Oggetto: {template.subject}
                </p>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Editor Section */}
      {selectedTemplate && (
        <Card className="border-2 border-primary/20">
          <CardHeader>
            <div className="flex items-center gap-3">
              <span className="text-3xl">{getTemplateInfo(selectedTemplate.template_type).icon}</span>
              <div>
                <CardTitle>{selectedTemplate.name}</CardTitle>
                <CardDescription>{getTemplateInfo(selectedTemplate.template_type).description}</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Variables */}
            {selectedTemplate.variables && selectedTemplate.variables.length > 0 && (
              <div className="space-y-2">
                <Label className="text-sm font-medium">Variabili Disponibili</Label>
                <p className="text-xs text-muted-foreground">Clicca per copiare e inserire nel template</p>
                <div className="flex flex-wrap gap-2">
                  {selectedTemplate.variables.map((variable: string) => (
                    <Badge
                      key={variable}
                      variant="secondary"
                      className="cursor-pointer hover:bg-primary hover:text-primary-foreground transition-colors"
                      onClick={() => handleCopyVariable(variable)}
                    >
                      <Copy className="h-3 w-3 mr-1" />
                      {`{{${variable}}}`}
                    </Badge>
                  ))}
                </div>
              </div>
            )}

            {/* Subject */}
            <div className="space-y-2">
              <Label htmlFor="subject">Oggetto Email</Label>
              <Input
                id="subject"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Oggetto dell'email"
              />
            </div>

            {/* HTML Content */}
            <div className="space-y-2">
              <Label htmlFor="html-content">Contenuto HTML</Label>
              <Textarea
                id="html-content"
                value={htmlContent}
                onChange={(e) => setHtmlContent(e.target.value)}
                placeholder="<div>...</div>"
                className="font-mono text-sm min-h-[400px]"
              />
            </div>

            {/* Actions */}
            <div className="flex flex-wrap gap-3 pt-4 border-t">
              <Dialog open={showPreview} onOpenChange={setShowPreview}>
                <DialogTrigger asChild>
                  <Button variant="outline">
                    <Eye className="h-4 w-4 mr-2" />
                    Anteprima
                  </Button>
                </DialogTrigger>
                <DialogContent className="max-w-3xl max-h-[80vh]">
                  <DialogHeader>
                    <DialogTitle>Anteprima Email</DialogTitle>
                  </DialogHeader>
                  <ScrollArea className="max-h-[60vh]">
                    <div className="border rounded-lg overflow-hidden">
                      <div className="bg-muted px-4 py-2 border-b">
                        <p className="text-sm"><strong>Oggetto:</strong> {subject.replace(/\{\{(\w+)\}\}/g, (_, key) => {
                          const samples: Record<string, string> = { 
                            recipient_name: 'Mario Rossi', 
                            month: 'Gennaio', 
                            year: '2026',
                            event_date: '20 gennaio 2026',
                            theme_title: 'La Comunicazione Efficace',
                            subject: 'Oggetto Newsletter',
                          };
                          return samples[key] || `[${key}]`;
                        })}</p>
                      </div>
                      <div 
                        className="p-4 bg-white"
                        dangerouslySetInnerHTML={{ __html: getPreviewHtml() }}
                      />
                    </div>
                  </ScrollArea>
                </DialogContent>
              </Dialog>

              <Button
                variant="outline"
                onClick={() => {
                  if (selectedTemplate) {
                    setSubject(selectedTemplate.subject);
                    setHtmlContent(selectedTemplate.html_content);
                    toast({ title: 'Reset effettuato', description: 'Template ripristinato alla versione salvata' });
                  }
                }}
              >
                <RotateCcw className="h-4 w-4 mr-2" />
                Ripristina
              </Button>

              <Button 
                onClick={handleSave}
                disabled={updateTemplate.isPending}
              >
                {updateTemplate.isPending ? (
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                  <Save className="h-4 w-4 mr-2" />
                )}
                Salva Template
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {!selectedTemplate && templates && templates.length > 0 && (
        <Card className="border-dashed">
          <CardContent className="py-8 text-center text-muted-foreground">
            <Mail className="h-12 w-12 mx-auto mb-4 opacity-20" />
            <p>Seleziona un template dalla griglia per modificarlo</p>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default TemplateEditor;