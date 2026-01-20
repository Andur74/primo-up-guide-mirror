import React, { useState, useMemo } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Checkbox } from '@/components/ui/checkbox';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Loader2, Send, Eye, Users, Calendar, Building2 } from 'lucide-react';
import { useNewsletterSends, useRecipients, Recipient } from '@/hooks/useNewsletterSends';
import { useEmailTemplates } from '@/hooks/useEmailTemplates';
import { useClinicUsers } from '@/hooks/useClinicUsers';
import { toast } from '@/hooks/use-toast';
import { format } from 'date-fns';
import { it } from 'date-fns/locale';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';

type RecipientFilter = 'all' | 'future_migration' | 'manual' | 'custom_emails';

interface ClinicDB {
  id: string;
  name: string;
  migration_date: string;
  area: string | null;
}

const NewsletterComposer: React.FC = () => {
  const { sendNewsletter, isSending } = useNewsletterSends();
  const { templates } = useEmailTemplates();
  
  // Fetch clinics from Supabase database
  const { data: clinics } = useQuery({
    queryKey: ['clinics-db'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('clinics')
        .select('*')
        .order('migration_date');
      if (error) throw error;
      return data as ClinicDB[];
    },
  });
  
  const [subject, setSubject] = useState('');
  const [content, setContent] = useState('');
  const [recipientFilter, setRecipientFilter] = useState<RecipientFilter>('future_migration');
  const [selectedClinics, setSelectedClinics] = useState<string[]>([]);
  const [customEmails, setCustomEmails] = useState('');
  const [showPreview, setShowPreview] = useState(false);

  const { data: autoRecipients, isLoading: loadingRecipients } = useRecipients(recipientFilter);
  
  // Fetch users for selected clinics
  const { data: clinicUsers, isLoading: loadingClinicUsers } = useClinicUsers(selectedClinics);

  // Get newsletter template for wrapper
  const newsletterTemplate = templates?.find(t => t.template_type === 'newsletter');

  // Get all clinics sorted by name for manual selection
  const allClinicsSorted = useMemo(() => {
    return [...(clinics || [])].sort((a, b) => a.name.localeCompare(b.name));
  }, [clinics]);

  // Parse custom emails into recipients
  const parseCustomEmails = (): Recipient[] => {
    if (!customEmails.trim()) return [];
    
    // Split by comma, semicolon, newline, or space
    const emails = customEmails
      .split(/[,;\n\s]+/)
      .map(e => e.trim().toLowerCase())
      .filter(e => e.length > 0 && e.includes('@'));
    
    // Remove duplicates
    const uniqueEmails = [...new Set(emails)];
    
    return uniqueEmails.map(email => ({
      email,
      name: email.split('@')[0], // Use part before @ as name
    }));
  };

  // Calculate recipients based on filter
  const getRecipients = (): Recipient[] => {
    if (recipientFilter === 'manual') {
      // Return users from selected clinics
      return (clinicUsers || []).map(u => ({
        email: u.email,
        name: u.name,
        clinic_name: u.clinic_name,
      }));
    }
    if (recipientFilter === 'custom_emails') {
      return parseCustomEmails();
    }
    return autoRecipients || [];
  };

  const recipients = getRecipients();
  const recipientCount = recipients.length;

  const getPreviewHtml = () => {
    if (!newsletterTemplate) return content;
    
    let html = newsletterTemplate.html_content;
    html = html.replace('{{recipient_name}}', 'Mario Rossi');
    html = html.replace('{{content}}', content);
    return html;
  };

  const handleSend = async () => {
    if (!subject.trim()) {
      toast({ title: 'Errore', description: 'Inserisci un oggetto', variant: 'destructive' });
      return;
    }
    if (!content.trim()) {
      toast({ title: 'Errore', description: 'Inserisci un contenuto', variant: 'destructive' });
      return;
    }
    if (recipients.length === 0) {
      toast({ title: 'Errore', description: 'Nessun destinatario selezionato', variant: 'destructive' });
      return;
    }

    // Wrap content in newsletter template
    let fullHtml = newsletterTemplate?.html_content || content;
    fullHtml = fullHtml.replace('{{content}}', content);

    try {
      await sendNewsletter(subject, fullHtml, recipients, recipientFilter);
      // Reset form
      setSubject('');
      setContent('');
    } catch (error) {
      // Error already handled in hook
    }
  };

  const toggleClinic = (clinicId: string) => {
    setSelectedClinics(prev => 
      prev.includes(clinicId) 
        ? prev.filter(id => id !== clinicId)
        : [...prev, clinicId]
    );
  };

  return (
    <div className="space-y-6">
      {/* Subject */}
      <div className="space-y-2">
        <Label htmlFor="newsletter-subject">Oggetto Email</Label>
        <Input
          id="newsletter-subject"
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          placeholder="es. Novità Primo Up - Gennaio 2026"
        />
      </div>

      {/* Content */}
      <div className="space-y-2">
        <Label htmlFor="newsletter-content">Contenuto (HTML supportato)</Label>
        <Textarea
          id="newsletter-content"
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder="<p>Caro team,</p><p>Siamo lieti di annunciare...</p>"
          className="min-h-[200px] font-mono text-sm"
        />
        <p className="text-xs text-muted-foreground">
          Puoi usare HTML per formattare il contenuto. Il contenuto sarà inserito nel template newsletter.
        </p>
      </div>

      {/* Recipients Selection */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Users className="h-4 w-4" />
            Destinatari
          </CardTitle>
          <CardDescription>
            Scegli a chi inviare la newsletter
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <RadioGroup 
            value={recipientFilter} 
            onValueChange={(value) => setRecipientFilter(value as RecipientFilter)}
          >
            <div className="flex items-start space-x-3">
              <RadioGroupItem value="all" id="all" className="mt-1" />
              <div>
                <Label htmlFor="all" className="font-medium cursor-pointer">
                  Tutti gli utenti registrati
                </Label>
                <p className="text-xs text-muted-foreground">
                  Invia a tutti gli utenti con un account attivo
                </p>
              </div>
            </div>

            <div className="flex items-start space-x-3">
              <RadioGroupItem value="future_migration" id="future" className="mt-1" />
              <div>
                <Label htmlFor="future" className="font-medium cursor-pointer">
                  Solo utenti con migrazione futura
                </Label>
                <p className="text-xs text-muted-foreground">
                  Invia solo agli utenti di cliniche che devono ancora migrare
                </p>
              </div>
            </div>

            <div className="flex items-start space-x-3">
              <RadioGroupItem value="manual" id="manual" className="mt-1" />
              <div>
                <Label htmlFor="manual" className="font-medium cursor-pointer">
                  Selezione manuale cliniche
                </Label>
                <p className="text-xs text-muted-foreground">
                  Scegli specifiche cliniche dall'elenco
                </p>
              </div>
            </div>

            <div className="flex items-start space-x-3">
              <RadioGroupItem value="custom_emails" id="custom_emails" className="mt-1" />
              <div>
                <Label htmlFor="custom_emails" className="font-medium cursor-pointer">
                  Inserimento libero email
                </Label>
                <p className="text-xs text-muted-foreground">
                  Inserisci manualmente gli indirizzi email dei destinatari
                </p>
              </div>
            </div>
          </RadioGroup>

          {/* Manual clinic selection */}
          {recipientFilter === 'manual' && (
            <div className="mt-4 space-y-3">
              <div className="border rounded-lg p-4 max-h-60 overflow-y-auto space-y-2">
                {allClinicsSorted.length === 0 ? (
                  <p className="text-sm text-muted-foreground">
                    Nessuna clinica disponibile
                  </p>
                ) : (
                  allClinicsSorted.map(clinic => (
                    <div key={clinic.id} className="flex items-center space-x-3">
                      <Checkbox
                        id={clinic.id}
                        checked={selectedClinics.includes(clinic.id)}
                        onCheckedChange={() => toggleClinic(clinic.id)}
                      />
                      <Label htmlFor={clinic.id} className="flex items-center gap-2 cursor-pointer flex-1">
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
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Users className="h-4 w-4" />
                  {loadingClinicUsers ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <span>{clinicUsers?.length || 0} utenti nelle cliniche selezionate</span>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Custom email input */}
          {recipientFilter === 'custom_emails' && (
            <div className="mt-4 space-y-2">
              <Textarea
                value={customEmails}
                onChange={(e) => setCustomEmails(e.target.value)}
                placeholder="Inserisci gli indirizzi email separati da virgola, punto e virgola o su righe separate&#10;&#10;Esempio:&#10;mario.rossi@email.com&#10;luigi.verdi@email.com, anna.bianchi@email.com"
                className="min-h-[120px] font-mono text-sm"
              />
              <p className="text-xs text-muted-foreground">
                Puoi separare gli indirizzi con virgola, punto e virgola, spazi o andando a capo.
                Gli indirizzi duplicati saranno rimossi automaticamente.
              </p>
              {parseCustomEmails().length > 0 && (
                <div className="flex flex-wrap gap-1 pt-2">
                  {parseCustomEmails().slice(0, 10).map((r, i) => (
                    <Badge key={i} variant="secondary" className="text-xs">
                      {r.email}
                    </Badge>
                  ))}
                  {parseCustomEmails().length > 10 && (
                    <Badge variant="outline" className="text-xs">
                      +{parseCustomEmails().length - 10} altri
                    </Badge>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Recipient count */}
          <div className="flex items-center justify-between pt-2 border-t">
            <span className="text-sm text-muted-foreground">
              Destinatari selezionati:
            </span>
            <Badge variant={recipientCount > 0 ? 'default' : 'secondary'}>
              {(loadingRecipients || (recipientFilter === 'manual' && loadingClinicUsers)) ? (
                <Loader2 className="h-3 w-3 animate-spin" />
              ) : (
                `${recipientCount} ${recipientCount === 1 ? 'email' : 'email'}`
              )}
            </Badge>
          </div>
        </CardContent>
      </Card>

      {/* Actions */}
      <div className="flex flex-wrap gap-3">
        <Dialog open={showPreview} onOpenChange={setShowPreview}>
          <DialogTrigger asChild>
            <Button variant="outline" disabled={!content.trim()}>
              <Eye className="h-4 w-4 mr-2" />
              Anteprima
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-3xl max-h-[80vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Anteprima Newsletter</DialogTitle>
            </DialogHeader>
            <div className="border rounded-lg overflow-hidden">
              <div className="bg-muted px-4 py-2 border-b">
                <p className="text-sm"><strong>Oggetto:</strong> {subject || '(nessun oggetto)'}</p>
                <p className="text-sm"><strong>Destinatari:</strong> {recipientCount} email</p>
              </div>
              <div 
                className="p-4 bg-white"
                dangerouslySetInnerHTML={{ __html: getPreviewHtml() }}
              />
            </div>
          </DialogContent>
        </Dialog>

        <Button 
          onClick={handleSend}
          disabled={isSending || recipientCount === 0 || !subject.trim() || !content.trim()}
          className="ml-auto"
        >
          {isSending ? (
            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
          ) : (
            <Send className="h-4 w-4 mr-2" />
          )}
          Invia Newsletter
        </Button>
      </div>
    </div>
  );
};

export default NewsletterComposer;
