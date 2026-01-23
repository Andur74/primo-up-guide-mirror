import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { useTutorGroup, useTutorRoleplaySessions, useTutorReports } from "@/hooks/useTutorData";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import { it } from "date-fns/locale";
import { FileText, Plus, Eye, Loader2 } from "lucide-react";

const MONTHS = [
  "Gennaio", "Febbraio", "Marzo", "Aprile", "Maggio", "Giugno",
  "Luglio", "Agosto", "Settembre", "Ottobre", "Novembre", "Dicembre"
];

const TutorReportsTab = () => {
  const { user } = useAuth();
  const { data: tutorGroup, isLoading: groupLoading } = useTutorGroup();
  const { data: sessions } = useTutorRoleplaySessions(tutorGroup?.id);
  const { data: reports, isLoading: reportsLoading } = useTutorReports(user?.id);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [selectedSessionId, setSelectedSessionId] = useState<string>("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [viewingReport, setViewingReport] = useState<typeof reports[number] | null>(null);
  const [formData, setFormData] = useState({
    attendance_notes: "",
    common_errors: "",
    issues_found: "",
    general_notes: "",
  });

  // Get sessions without reports
  const sessionsWithoutReports = sessions?.filter(
    session => !reports?.some(r => r.session_id === session.id)
  ) || [];

  const handleCreateReport = async () => {
    if (!selectedSessionId || !user?.id) {
      toast({
        title: "Errore",
        description: "Seleziona una sessione",
        variant: "destructive",
      });
      return;
    }

    setIsSubmitting(true);
    try {
      const { error } = await supabase
        .from('egoless_tutor_reports')
        .insert({
          session_id: selectedSessionId,
          tutor_id: user.id,
          attendance_notes: formData.attendance_notes || null,
          common_errors: formData.common_errors || null,
          issues_found: formData.issues_found || null,
          general_notes: formData.general_notes || null,
        });

      if (error) throw error;

      // Mark session as completed
      await supabase
        .from('egoless_roleplay_sessions')
        .update({ status: 'completed' })
        .eq('id', selectedSessionId);

      toast({ title: "Report salvato con successo" });
      queryClient.invalidateQueries({ queryKey: ['tutor-reports'] });
      queryClient.invalidateQueries({ queryKey: ['tutor-roleplay-sessions'] });
      setIsDialogOpen(false);
      setFormData({
        attendance_notes: "",
        common_errors: "",
        issues_found: "",
        general_notes: "",
      });
      setSelectedSessionId("");
    } catch (error) {
      console.error("Error creating report:", error);
      toast({
        title: "Errore",
        description: "Impossibile salvare il report",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  if (groupLoading || reportsLoading) {
    return <Skeleton className="h-64 w-full" />;
  }

  if (!tutorGroup) {
    return (
      <Card>
        <CardContent className="py-12 text-center">
          <FileText className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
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
          <h3 className="text-lg font-semibold">Report Sessioni</h3>
          <p className="text-sm text-muted-foreground">
            Compila i report dopo ogni sessione Role Play
          </p>
        </div>
        {sessionsWithoutReports.length > 0 && (
          <Button onClick={() => setIsDialogOpen(true)}>
            <Plus className="w-4 h-4 mr-2" />
            Nuovo Report
          </Button>
        )}
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="w-5 h-5" />
            I Tuoi Report ({reports?.length || 0})
          </CardTitle>
          <CardDescription>
            Storico dei report delle sessioni completate
          </CardDescription>
        </CardHeader>
        <CardContent>
          {!reports?.length ? (
            <div className="text-center py-8 text-muted-foreground">
              <FileText className="w-12 h-12 mx-auto mb-4 opacity-50" />
              <p>Nessun report compilato. Compila il primo dopo una sessione.</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Sessione</TableHead>
                  <TableHead>Data Invio</TableHead>
                  <TableHead>Stato Sessione</TableHead>
                  <TableHead className="text-right">Azioni</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {reports.map((report) => (
                  <TableRow key={report.id}>
                    <TableCell className="font-medium">
                      {report.session && MONTHS[(report.session as any).month_number - 1]} {(report.session as any)?.year}
                    </TableCell>
                    <TableCell>
                      {report.submitted_at 
                        ? format(new Date(report.submitted_at), 'dd MMM yyyy', { locale: it })
                        : '—'
                      }
                    </TableCell>
                    <TableCell>
                      <Badge variant="default">Completata</Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <Button 
                        variant="ghost" 
                        size="sm"
                        onClick={() => setViewingReport(report)}
                      >
                        <Eye className="w-4 h-4 mr-1" />
                        Visualizza
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Create Report Dialog */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Nuovo Report Sessione</DialogTitle>
          </DialogHeader>

          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Sessione *</Label>
              <select
                className="w-full h-10 rounded-md border border-input bg-background px-3"
                value={selectedSessionId}
                onChange={(e) => setSelectedSessionId(e.target.value)}
              >
                <option value="">Seleziona sessione...</option>
                {sessionsWithoutReports.map((session) => (
                  <option key={session.id} value={session.id}>
                    {MONTHS[session.month_number - 1]} {session.year} - {
                      session.scheduled_date 
                        ? format(new Date(session.scheduled_date), 'dd/MM/yyyy', { locale: it })
                        : 'Data TBD'
                    }
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-2">
              <Label>Note Presenze</Label>
              <Textarea
                placeholder="Chi era presente, chi assente, note particolari..."
                value={formData.attendance_notes}
                onChange={(e) => setFormData({ ...formData, attendance_notes: e.target.value })}
                rows={3}
              />
            </div>

            <div className="space-y-2">
              <Label>Errori Comuni Riscontrati</Label>
              <Textarea
                placeholder="Errori ricorrenti osservati durante la sessione..."
                value={formData.common_errors}
                onChange={(e) => setFormData({ ...formData, common_errors: e.target.value })}
                rows={3}
              />
            </div>

            <div className="space-y-2">
              <Label>Problematiche Emerse</Label>
              <Textarea
                placeholder="Difficoltà, resistenze, argomenti da approfondire..."
                value={formData.issues_found}
                onChange={(e) => setFormData({ ...formData, issues_found: e.target.value })}
                rows={3}
              />
            </div>

            <div className="space-y-2">
              <Label>Note Generali</Label>
              <Textarea
                placeholder="Valutazione complessiva, suggerimenti, prossimi passi..."
                value={formData.general_notes}
                onChange={(e) => setFormData({ ...formData, general_notes: e.target.value })}
                rows={3}
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setIsDialogOpen(false)}>
              Annulla
            </Button>
            <Button onClick={handleCreateReport} disabled={isSubmitting}>
              {isSubmitting && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              Salva Report
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* View Report Dialog */}
      <Dialog open={!!viewingReport} onOpenChange={() => setViewingReport(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Dettaglio Report</DialogTitle>
          </DialogHeader>

          {viewingReport && (
            <div className="space-y-4">
              {viewingReport.attendance_notes && (
                <div>
                  <Label className="text-muted-foreground">Note Presenze</Label>
                  <p className="mt-1">{viewingReport.attendance_notes}</p>
                </div>
              )}
              
              {viewingReport.common_errors && (
                <div>
                  <Label className="text-muted-foreground">Errori Comuni</Label>
                  <p className="mt-1">{viewingReport.common_errors}</p>
                </div>
              )}
              
              {viewingReport.issues_found && (
                <div>
                  <Label className="text-muted-foreground">Problematiche</Label>
                  <p className="mt-1">{viewingReport.issues_found}</p>
                </div>
              )}
              
              {viewingReport.general_notes && (
                <div>
                  <Label className="text-muted-foreground">Note Generali</Label>
                  <p className="mt-1">{viewingReport.general_notes}</p>
                </div>
              )}
            </div>
          )}

          <DialogFooter>
            <Button onClick={() => setViewingReport(null)}>Chiudi</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default TutorReportsTab;
