import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Loader2, Save, Eye, Copy, RotateCcw } from 'lucide-react';
import { useEmailTemplates, EmailTemplate } from '@/hooks/useEmailTemplates';
import { toast } from '@/hooks/use-toast';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';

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

  const getPreviewHtml = () => {
    let preview = htmlContent;
    // Replace variables with sample data
    // Username format: iniziale_nome.cognome@centrides.it (es: m.rossi@centrides.it)
    // Password format: prime 3 lettere nome + ultime 3 cognome maiuscole (es: MARSSI)
    const sampleData: Record<string, string> = {
      recipient_name: 'Mario Rossi',
      clinic_name: 'Clinica Demo',
      migration_date: '15 gennaio 2026',
      event_date: '20 gennaio 2026',
      start_time: '09:00',
      end_time: '13:00',
      location: 'Sala Formazione Milano',
      trainer: 'Dr. Bianchi',
      event_type: 'Formazione Base',
      content: '<p>Questo è un esempio di contenuto newsletter.</p>',
      primoup_username: 'm.rossi@centrides.it',
      primoup_password: 'MARSSI',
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
      {/* Template Selector */}
      <div className="space-y-2">
        <Label>Seleziona Template</Label>
        <Select value={selectedTemplateId} onValueChange={setSelectedTemplateId}>
          <SelectTrigger>
            <SelectValue placeholder="Scegli un template da modificare" />
          </SelectTrigger>
          <SelectContent>
            {templates?.map(template => (
              <SelectItem key={template.id} value={template.id}>
                {template.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {selectedTemplate && (
        <>
          {/* Variables */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium">Variabili Disponibili</CardTitle>
              <CardDescription className="text-xs">
                Clicca per copiare. Usa queste variabili nel template per personalizzare le email.
              </CardDescription>
            </CardHeader>
            <CardContent>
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
            </CardContent>
          </Card>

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
          <div className="flex flex-wrap gap-3">
            <Dialog open={showPreview} onOpenChange={setShowPreview}>
              <DialogTrigger asChild>
                <Button variant="outline">
                  <Eye className="h-4 w-4 mr-2" />
                  Anteprima
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-3xl max-h-[80vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle>Anteprima Email</DialogTitle>
                </DialogHeader>
                <div className="border rounded-lg overflow-hidden">
                  <div className="bg-muted px-4 py-2 border-b">
                    <p className="text-sm"><strong>Oggetto:</strong> {subject.replace(/\{\{(\w+)\}\}/g, (_, key) => {
                      const samples: Record<string, string> = { recipient_name: 'Mario Rossi', clinic_name: 'Clinica Demo', migration_date: '15 gennaio 2026' };
                      return samples[key] || `[${key}]`;
                    })}</p>
                  </div>
                  <div 
                    className="p-4 bg-white"
                    dangerouslySetInnerHTML={{ __html: getPreviewHtml() }}
                  />
                </div>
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
        </>
      )}
    </div>
  );
};

export default TemplateEditor;
