import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Loader2, Calendar, Users, Mail, Eye, Send, CheckCircle2, AlertTriangle } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

interface ClinicPreview {
  id: string;
  name: string;
  migration_date: string;
  stopDate: string;
  users: Array<{ name: string; email: string }>;
}

interface SendResult {
  clinic: string;
  migration_date: string;
  users_found: number;
  sent: number;
  failed: number;
  emails: string[];
}

const MigrationReminderManager: React.FC = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [preview, setPreview] = useState<ClinicPreview[] | null>(null);
  const [sendResults, setSendResults] = useState<SendResult[] | null>(null);
  const [previewDate, setPreviewDate] = useState<string>(new Date().toISOString().split('T')[0]);

  const loadPreview = async () => {
    setIsLoading(true);
    setPreview(null);
    setSendResults(null);

    try {
      const { data, error } = await supabase.functions.invoke('send-migration-reminder', {
        body: { action: 'preview', test_date: previewDate },
      });

      if (error) throw error;

      setPreview(data.clinics || []);
      
      if (data.clinics?.length === 0) {
        toast.info('Nessuna clinica richiede promemoria per questa data');
      }
    } catch (error: any) {
      console.error('Error loading preview:', error);
      toast.error('Errore nel caricamento anteprima: ' + error.message);
    } finally {
      setIsLoading(false);
    }
  };

  const sendReminders = async () => {
    if (!preview || preview.length === 0) {
      toast.error('Nessuna clinica da notificare');
      return;
    }

    setIsSending(true);
    setSendResults(null);

    try {
      const { data, error } = await supabase.functions.invoke('send-migration-reminder', {
        body: { action: 'send', test_date: previewDate },
      });

      if (error) throw error;

      setSendResults(data.results || []);
      
      if (data.total_sent > 0) {
        toast.success(`${data.total_sent} email inviate con successo!`);
      }
      if (data.total_failed > 0) {
        toast.warning(`${data.total_failed} email non inviate`);
      }
    } catch (error: any) {
      console.error('Error sending reminders:', error);
      toast.error('Errore nell\'invio: ' + error.message);
    } finally {
      setIsSending(false);
    }
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('it-IT', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-amber-500" />
            Promemoria Stop Dentalware
          </CardTitle>
          <CardDescription>
            Invia promemoria agli utenti delle cliniche che devono fermare l'inserimento dati su Dentalware
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Info Box */}
          <Alert>
            <Calendar className="h-4 w-4" />
            <AlertDescription>
              <strong>Regole di invio:</strong>
              <ul className="mt-2 ml-4 list-disc text-sm">
                <li>Migrazione di <strong>Lunedì</strong> → Promemoria il <strong>Venerdì precedente</strong></li>
                <li>Migrazione in altro giorno → Promemoria il <strong>giorno precedente</strong></li>
              </ul>
            </AlertDescription>
          </Alert>

          {/* Date Selection */}
          <div className="flex items-center gap-4">
            <div className="flex-1">
              <label className="text-sm font-medium text-muted-foreground">
                Data di riferimento (per test)
              </label>
              <input
                type="date"
                value={previewDate}
                onChange={(e) => setPreviewDate(e.target.value)}
                className="mt-1 block w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
              />
            </div>
            <div className="flex gap-2 pt-6">
              <Button onClick={loadPreview} disabled={isLoading} variant="outline">
                {isLoading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Caricamento...
                  </>
                ) : (
                  <>
                    <Eye className="mr-2 h-4 w-4" />
                    Anteprima
                  </>
                )}
              </Button>
            </div>
          </div>

          {/* Preview Results */}
          {preview !== null && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-semibold">
                  Cliniche da notificare il {formatDate(previewDate)}
                </h3>
                {preview.length > 0 && (
                  <Button onClick={sendReminders} disabled={isSending}>
                    {isSending ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Invio in corso...
                      </>
                    ) : (
                      <>
                        <Send className="mr-2 h-4 w-4" />
                        Invia Promemoria
                      </>
                    )}
                  </Button>
                )}
              </div>

              {preview.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <Calendar className="mx-auto h-12 w-12 mb-4 opacity-50" />
                  <p>Nessuna clinica richiede promemoria per questa data</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {preview.map((clinic) => (
                    <Card key={clinic.id} className="border-l-4 border-l-amber-500">
                      <CardContent className="pt-4">
                        <div className="flex items-start justify-between">
                          <div>
                            <h4 className="font-semibold text-lg">{clinic.name}</h4>
                            <p className="text-sm text-muted-foreground">
                              Migrazione: {formatDate(clinic.migration_date)}
                            </p>
                          </div>
                          <Badge variant="outline" className="flex items-center gap-1">
                            <Users className="h-3 w-3" />
                            {clinic.users.length} utenti
                          </Badge>
                        </div>
                        
                        {clinic.users.length > 0 && (
                          <div className="mt-3">
                            <p className="text-sm font-medium text-muted-foreground mb-2">Destinatari:</p>
                            <div className="flex flex-wrap gap-2">
                              {clinic.users.map((user, idx) => (
                                <Badge key={idx} variant="secondary" className="text-xs">
                                  <Mail className="h-3 w-3 mr-1" />
                                  {user.name} ({user.email})
                                </Badge>
                              ))}
                            </div>
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Send Results */}
          {sendResults !== null && sendResults.length > 0 && (
            <div className="space-y-4 mt-6">
              <h3 className="font-semibold flex items-center gap-2">
                <CheckCircle2 className="h-5 w-5 text-green-500" />
                Risultati Invio
              </h3>
              
              {sendResults.map((result, idx) => (
                <Card key={idx} className="border-l-4 border-l-green-500">
                  <CardContent className="pt-4">
                    <div className="flex items-start justify-between">
                      <div>
                        <h4 className="font-semibold">{result.clinic}</h4>
                        <p className="text-sm text-muted-foreground">
                          Migrazione: {formatDate(result.migration_date)}
                        </p>
                      </div>
                      <div className="flex gap-2">
                        <Badge variant="default" className="bg-green-500">
                          {result.sent} inviate
                        </Badge>
                        {result.failed > 0 && (
                          <Badge variant="destructive">
                            {result.failed} fallite
                          </Badge>
                        )}
                      </div>
                    </div>
                    
                    {result.emails.length > 0 && (
                      <div className="mt-2 text-xs text-muted-foreground">
                        Inviate a: {result.emails.join(', ')}
                      </div>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default MigrationReminderManager;
