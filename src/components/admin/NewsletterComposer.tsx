import React, { useState, useMemo } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Checkbox } from '@/components/ui/checkbox';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Loader2, Send, Eye, Users, Building2, UserCheck, UserX, Shield, GraduationCap, UsersRound } from 'lucide-react';
import { useNewsletterSends, useRecipients, Recipient, RecipientFilter } from '@/hooks/useNewsletterSends';
import { useEmailTemplates } from '@/hooks/useEmailTemplates';
import { useClinicUsers } from '@/hooks/useClinicUsers';
import { toast } from '@/hooks/use-toast';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { ScrollArea } from '@/components/ui/scroll-area';

interface ClinicDB {
  id: string;
  name: string;
  area: string | null;
}

interface EgolessGroup {
  id: string;
  name: string;
  tutor_id: string | null;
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
        .select('id, name, area')
        .order('name');
      if (error) throw error;
      return data as ClinicDB[];
    },
  });

  // Fetch Egoless groups
  const { data: egolessGroups } = useQuery({
    queryKey: ['egoless-groups-list'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('egoless_groups')
        .select('id, name, tutor_id')
        .order('name');
      if (error) throw error;
      return data as EgolessGroup[];
    },
  });
  
  const [subject, setSubject] = useState('');
  const [content, setContent] = useState('');
  const [recipientFilter, setRecipientFilter] = useState<RecipientFilter>('all');
  const [selectedClinics, setSelectedClinics] = useState<string[]>([]);
  const [selectedGroups, setSelectedGroups] = useState<string[]>([]);
  const [customEmails, setCustomEmails] = useState('');
  const [showPreview, setShowPreview] = useState(false);

  const { data: autoRecipients, isLoading: loadingRecipients } = useRecipients(
    recipientFilter, 
    recipientFilter === 'by_group' ? selectedGroups : undefined
  );
  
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
    html = html.replace('{{subject}}', subject);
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
    fullHtml = fullHtml.replace('{{subject}}', subject);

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

  const toggleGroup = (groupId: string) => {
    setSelectedGroups(prev => 
      prev.includes(groupId) 
        ? prev.filter(id => id !== groupId)
        : [...prev, groupId]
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
          placeholder="es. Novità Egoless - Gennaio 2026"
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
            {/* All users */}
            <div className="flex items-start space-x-3">
              <RadioGroupItem value="all" id="all" className="mt-1" />
              <div className="flex-1">
                <Label htmlFor="all" className="font-medium cursor-pointer flex items-center gap-2">
                  <Users className="h-4 w-4 text-muted-foreground" />
                  Tutti gli utenti registrati
                </Label>
                <p className="text-xs text-muted-foreground">
                  Invia a tutti gli utenti con un account
                </p>
              </div>
            </div>

            {/* Active users */}
            <div className="flex items-start space-x-3">
              <RadioGroupItem value="active_users" id="active_users" className="mt-1" />
              <div className="flex-1">
                <Label htmlFor="active_users" className="font-medium cursor-pointer flex items-center gap-2">
                  <UserCheck className="h-4 w-4 text-green-600" />
                  Solo utenti attivi
                </Label>
                <p className="text-xs text-muted-foreground">
                  Utenti con account attivato e abilitato
                </p>
              </div>
            </div>

            {/* Pending users */}
            <div className="flex items-start space-x-3">
              <RadioGroupItem value="pending_users" id="pending_users" className="mt-1" />
              <div className="flex-1">
                <Label htmlFor="pending_users" className="font-medium cursor-pointer flex items-center gap-2">
                  <UserX className="h-4 w-4 text-amber-600" />
                  Solo utenti in attesa
                </Label>
                <p className="text-xs text-muted-foreground">
                  Utenti registrati ma non ancora attivati
                </p>
              </div>
            </div>

            {/* By Egoless Group */}
            <div className="flex items-start space-x-3">
              <RadioGroupItem value="by_group" id="by_group" className="mt-1" />
              <div className="flex-1">
                <Label htmlFor="by_group" className="font-medium cursor-pointer flex items-center gap-2">
                  <UsersRound className="h-4 w-4 text-blue-600" />
                  Per Gruppo Egoless
                </Label>
                <p className="text-xs text-muted-foreground">
                  Seleziona uno o più gruppi Egoless
                </p>
              </div>
            </div>

            {/* Tutors only */}
            <div className="flex items-start space-x-3">
              <RadioGroupItem value="tutors" id="tutors" className="mt-1" />
              <div className="flex-1">
                <Label htmlFor="tutors" className="font-medium cursor-pointer flex items-center gap-2">
                  <GraduationCap className="h-4 w-4 text-purple-600" />
                  Solo Tutor
                </Label>
                <p className="text-xs text-muted-foreground">
                  Invia solo ai tutor del programma
                </p>
              </div>
            </div>

            {/* Admins only */}
            <div className="flex items-start space-x-3">
              <RadioGroupItem value="admins" id="admins" className="mt-1" />
              <div className="flex-1">
                <Label htmlFor="admins" className="font-medium cursor-pointer flex items-center gap-2">
                  <Shield className="h-4 w-4 text-red-600" />
                  Solo Admin/HQ
                </Label>
                <p className="text-xs text-muted-foreground">
                  Invia solo agli amministratori
                </p>
              </div>
            </div>

            {/* Manual clinic selection */}
            <div className="flex items-start space-x-3">
              <RadioGroupItem value="manual" id="manual" className="mt-1" />
              <div className="flex-1">
                <Label htmlFor="manual" className="font-medium cursor-pointer flex items-center gap-2">
                  <Building2 className="h-4 w-4 text-muted-foreground" />
                  Selezione manuale cliniche
                </Label>
                <p className="text-xs text-muted-foreground">
                  Scegli specifiche cliniche dall'elenco
                </p>
              </div>
            </div>

            {/* Custom emails */}
            <div className="flex items-start space-x-3">
              <RadioGroupItem value="custom_emails" id="custom_emails" className="mt-1" />
              <div className="flex-1">
                <Label htmlFor="custom_emails" className="font-medium cursor-pointer flex items-center gap-2">
                  ✉️ Inserimento libero email
                </Label>
                <p className="text-xs text-muted-foreground">
                  Inserisci manualmente gli indirizzi email
                </p>
              </div>
            </div>
          </RadioGroup>

          {/* Group selection */}
          {recipientFilter === 'by_group' && (
            <div className="mt-4 space-y-3">
              <Label className="text-sm font-medium">Seleziona Gruppi Egoless</Label>
              <ScrollArea className="h-48 border rounded-lg p-4">
                {!egolessGroups || egolessGroups.length === 0 ? (
                  <p className="text-sm text-muted-foreground">
                    Nessun gruppo Egoless configurato
                  </p>
                ) : (
                  <div className="space-y-2">
                    {egolessGroups.map(group => (
                      <div key={group.id} className="flex items-center space-x-3">
                        <Checkbox
                          id={`group-${group.id}`}
                          checked={selectedGroups.includes(group.id)}
                          onCheckedChange={() => toggleGroup(group.id)}
                        />
                        <Label htmlFor={`group-${group.id}`} className="flex items-center gap-2 cursor-pointer flex-1">
                          <UsersRound className="h-4 w-4 text-blue-600" />
                          <span>{group.name}</span>
                        </Label>
                      </div>
                    ))}
                  </div>
                )}
              </ScrollArea>
              {selectedGroups.length > 0 && (
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Users className="h-4 w-4" />
                  {loadingRecipients ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <span>{autoRecipients?.length || 0} utenti nei gruppi selezionati</span>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Manual clinic selection */}
          {recipientFilter === 'manual' && (
            <div className="mt-4 space-y-3">
              <Label className="text-sm font-medium">Seleziona Cliniche</Label>
              <ScrollArea className="h-48 border rounded-lg p-4">
                {allClinicsSorted.length === 0 ? (
                  <p className="text-sm text-muted-foreground">
                    Nessuna clinica disponibile
                  </p>
                ) : (
                  <div className="space-y-2">
                    {allClinicsSorted.map(clinic => (
                      <div key={clinic.id} className="flex items-center space-x-3">
                        <Checkbox
                          id={clinic.id}
                          checked={selectedClinics.includes(clinic.id)}
                          onCheckedChange={() => toggleClinic(clinic.id)}
                        />
                        <Label htmlFor={clinic.id} className="flex items-center gap-2 cursor-pointer flex-1">
                          <Building2 className="h-4 w-4 text-muted-foreground" />
                          <span>{clinic.name}</span>
                          {clinic.area && (
                            <Badge variant="outline" className="ml-auto text-xs">
                              {clinic.area}
                            </Badge>
                          )}
                        </Label>
                      </div>
                    ))}
                  </div>
                )}
              </ScrollArea>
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
                `${recipientCount} email`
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
          <DialogContent className="max-w-3xl max-h-[80vh]">
            <DialogHeader>
              <DialogTitle>Anteprima Newsletter</DialogTitle>
            </DialogHeader>
            <ScrollArea className="max-h-[60vh]">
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
            </ScrollArea>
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