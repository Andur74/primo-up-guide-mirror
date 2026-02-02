import { useState, useCallback } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Separator } from "@/components/ui/separator";
import { useTutorGroup, useTutorRoleplaySessions, useTutorReports, useTutorGroupUsers } from "@/hooks/useTutorData";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import { it } from "date-fns/locale";
import { FileText, Plus, Eye, Loader2, Star } from "lucide-react";
import AttendanceChecklist from "./AttendanceChecklist";
import { AttendanceInput } from "@/hooks/useRoleplayAttendance";
import RatingSlider from "./RatingSlider";

const MONTHS = [
  "Gennaio", "Febbraio", "Marzo", "Aprile", "Maggio", "Giugno",
  "Luglio", "Agosto", "Settembre", "Ottobre", "Novembre", "Dicembre"
];

type QualityType = 'effective' | 'ok' | 'not_effective';

const QUALITY_LABELS: Record<QualityType, string> = {
  effective: 'Efficace',
  ok: 'Nella norma',
  not_effective: 'Non efficace',
};

const TutorReportsTab = () => {
  const { user } = useAuth();
  const { data: tutorGroup, isLoading: groupLoading } = useTutorGroup();
  const { data: sessions } = useTutorRoleplaySessions(tutorGroup?.id);
  const { data: reports, isLoading: reportsLoading } = useTutorReports(user?.id);
  const { data: groupUsers, isLoading: usersLoading } = useTutorGroupUsers(tutorGroup?.id);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [selectedSessionId, setSelectedSessionId] = useState<string>("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [viewingReport, setViewingReport] = useState<typeof reports[number] | null>(null);
  const [attendances, setAttendances] = useState<AttendanceInput[]>([]);
  const [formData, setFormData] = useState({
    quality: "" as QualityType | "",
    theme_coverage: 0,
    participant_engagement: 0,
    method_adherence: 0,
    improvement_vs_previous: 0,
    common_errors: "",
    issues_found: "",
    general_notes: "",
  });

  // Get sessions without reports
  const sessionsWithoutReports = sessions?.filter(
    session => !reports?.some(r => r.session_id === session.id)
  ) || [];

  const handleAttendanceChange = useCallback((newAttendances: AttendanceInput[]) => {
    setAttendances(newAttendances);
  }, []);

  const handleCreateReport = async () => {
    if (!selectedSessionId || !user?.id) {
      toast({
        title: "Errore",
        description: "Seleziona una sessione",
        variant: "destructive",
      });
      return;
    }

    if (!formData.quality) {
      toast({
        title: "Errore",
        description: "Seleziona la qualità della sessione",
        variant: "destructive",
      });
      return;
    }

    setIsSubmitting(true);
    try {
      // 1. Save the tutor report with new structured fields
      const { error: reportError } = await supabase
        .from('egoless_tutor_reports')
        .insert({
          session_id: selectedSessionId,
          tutor_id: user.id,
          quality: formData.quality,
          theme_coverage: formData.theme_coverage > 0 ? formData.theme_coverage : null,
          participant_engagement: formData.participant_engagement > 0 ? formData.participant_engagement : null,
          method_adherence: formData.method_adherence > 0 ? formData.method_adherence : null,
          improvement_vs_previous: formData.improvement_vs_previous > 0 ? formData.improvement_vs_previous : null,
          common_errors: formData.common_errors || null,
          issues_found: formData.issues_found || null,
          general_notes: formData.general_notes || null,
        });

      if (reportError) throw reportError;

      // 2. Save attendance records
      if (attendances.length > 0) {
        const attendanceRecords = attendances.map(a => ({
          session_id: a.session_id,
          user_id: a.user_id,
          status: a.status,
          recorded_by: user.id,
        }));

        const { error: attendanceError } = await supabase
          .from('egoless_roleplay_attendance')
          .upsert(attendanceRecords, { 
            onConflict: 'session_id,user_id',
            ignoreDuplicates: false 
          });

        if (attendanceError) throw attendanceError;
      }

      // 3. Mark session as completed
      await supabase
        .from('egoless_roleplay_sessions')
        .update({ status: 'completed' })
        .eq('id', selectedSessionId);

      toast({ title: "Report salvato con successo" });
      queryClient.invalidateQueries({ queryKey: ['tutor-reports'] });
      queryClient.invalidateQueries({ queryKey: ['tutor-roleplay-sessions'] });
      queryClient.invalidateQueries({ queryKey: ['roleplay-attendance'] });
      
      // Reset form
      setIsDialogOpen(false);
      setFormData({
        quality: "",
        theme_coverage: 0,
        participant_engagement: 0,
        method_adherence: 0,
        improvement_vs_previous: 0,
        common_errors: "",
        issues_found: "",
        general_notes: "",
      });
      setAttendances([]);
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
                  <TableHead>Qualità</TableHead>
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
                      <Badge variant={
                        report.quality === 'effective' ? 'default' : 
                        report.quality === 'ok' ? 'secondary' : 
                        report.quality === 'not_effective' ? 'outline' : 'secondary'
                      }>
                        {report.quality ? QUALITY_LABELS[report.quality as QualityType] : 'N/A'}
                      </Badge>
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
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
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

            {/* Attendance Checklist */}
            {selectedSessionId && (
              <AttendanceChecklist
                sessionId={selectedSessionId}
                groupUsers={groupUsers || []}
                isLoading={usersLoading}
                onChange={handleAttendanceChange}
              />
            )}

            {/* Quality Dropdown */}
            <div className="space-y-2">
              <Label>Qualità Sessione *</Label>
              <Select
                value={formData.quality}
                onValueChange={(v) => setFormData({ ...formData, quality: v as QualityType })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Seleziona qualità..." />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="effective">Efficace</SelectItem>
                  <SelectItem value="ok">Nella norma</SelectItem>
                  <SelectItem value="not_effective">Non efficace</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <Separator className="my-2" />
            
            {/* Structured Rating Fields */}
            <div className="space-y-3">
              <Label className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">
                Valutazione Dettagliata (per analytics OKR)
              </Label>
              
              <RatingSlider
                label="Copertura Tema del Mese"
                description="Quanto il tema mensile è stato trattato durante la sessione"
                value={formData.theme_coverage}
                onChange={(v) => setFormData({ ...formData, theme_coverage: v })}
              />
              
              <RatingSlider
                label="Engagement Partecipanti"
                description="Livello di coinvolgimento attivo dei partecipanti"
                value={formData.participant_engagement}
                onChange={(v) => setFormData({ ...formData, participant_engagement: v })}
              />
              
              <RatingSlider
                label="Aderenza al Metodo Egoless"
                description="Quanto la sessione ha seguito il metodo Egoless Sales"
                value={formData.method_adherence}
                onChange={(v) => setFormData({ ...formData, method_adherence: v })}
              />
              
              <RatingSlider
                label="Miglioramento vs Mese Precedente"
                description="Evoluzione rispetto alla sessione del mese scorso"
                value={formData.improvement_vs_previous}
                onChange={(v) => setFormData({ ...formData, improvement_vs_previous: v })}
              />
            </div>

            <Separator className="my-2" />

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
              {viewingReport.quality && (
                <div>
                  <Label className="text-muted-foreground">Qualità Sessione</Label>
                  <p className="mt-1">
                    <Badge variant={
                      viewingReport.quality === 'effective' ? 'default' : 
                      viewingReport.quality === 'ok' ? 'secondary' : 'outline'
                    }>
                      {QUALITY_LABELS[viewingReport.quality as QualityType]}
                    </Badge>
                  </p>
                </div>
              )}

              {/* Show structured ratings if available */}
              {((viewingReport as any).theme_coverage || (viewingReport as any).participant_engagement || 
                (viewingReport as any).method_adherence || (viewingReport as any).improvement_vs_previous) && (
                <div className="p-3 bg-muted/30 rounded-lg">
                  <Label className="text-muted-foreground text-sm">Valutazione Dettagliata</Label>
                  <div className="grid grid-cols-2 gap-3 mt-2">
                    {(viewingReport as any).theme_coverage && (
                      <div className="flex items-center gap-2">
                        <span className="text-sm">Copertura Tema:</span>
                        <div className="flex">
                          {Array.from({ length: 5 }, (_, i) => (
                            <Star
                              key={i}
                              className={`w-3 h-3 ${
                                i < (viewingReport as any).theme_coverage
                                  ? 'text-primary fill-primary'
                                  : 'text-muted-foreground/30'
                              }`}
                            />
                          ))}
                        </div>
                      </div>
                    )}
                    {(viewingReport as any).participant_engagement && (
                      <div className="flex items-center gap-2">
                        <span className="text-sm">Engagement:</span>
                        <div className="flex">
                          {Array.from({ length: 5 }, (_, i) => (
                            <Star
                              key={i}
                              className={`w-3 h-3 ${
                                i < (viewingReport as any).participant_engagement
                                  ? 'text-primary fill-primary'
                                  : 'text-muted-foreground/30'
                              }`}
                            />
                          ))}
                        </div>
                      </div>
                    )}
                    {(viewingReport as any).method_adherence && (
                      <div className="flex items-center gap-2">
                        <span className="text-sm">Aderenza Metodo:</span>
                        <div className="flex">
                          {Array.from({ length: 5 }, (_, i) => (
                            <Star
                              key={i}
                              className={`w-3 h-3 ${
                                i < (viewingReport as any).method_adherence
                                  ? 'text-primary fill-primary'
                                  : 'text-muted-foreground/30'
                              }`}
                            />
                          ))}
                        </div>
                      </div>
                    )}
                    {(viewingReport as any).improvement_vs_previous && (
                      <div className="flex items-center gap-2">
                        <span className="text-sm">Miglioramento:</span>
                        <div className="flex">
                          {Array.from({ length: 5 }, (_, i) => (
                            <Star
                              key={i}
                              className={`w-3 h-3 ${
                                i < (viewingReport as any).improvement_vs_previous
                                  ? 'text-primary fill-primary'
                                  : 'text-muted-foreground/30'
                              }`}
                            />
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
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
