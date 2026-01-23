import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useRoleplaySessions, useEgolessGroups } from "@/hooks/useEgolessProgram";
import { supabase } from "@/integrations/supabase/client";
import { useQuery } from "@tanstack/react-query";
import { format } from "date-fns";
import { it } from "date-fns/locale";
import { FileText, Eye, User } from "lucide-react";

const MONTHS = [
  "Gennaio", "Febbraio", "Marzo", "Aprile", "Maggio", "Giugno",
  "Luglio", "Agosto", "Settembre", "Ottobre", "Novembre", "Dicembre"
];

const EgolessReportsTab = () => {
  const { data: sessions } = useRoleplaySessions();
  const { data: groups } = useEgolessGroups();

  const [filterGroup, setFilterGroup] = useState<string>("");
  const [selectedReport, setSelectedReport] = useState<{
    id: string;
    attendance_notes: string | null;
    issues_found: string | null;
    common_errors: string | null;
    general_notes: string | null;
    submitted_at: string;
    tutor?: { first_name: string | null; last_name: string | null };
  } | null>(null);

  // Fetch tutor reports
  const { data: reports, isLoading } = useQuery({
    queryKey: ['egoless-tutor-reports'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('egoless_tutor_reports')
        .select(`
          *,
          tutor:profiles!egoless_tutor_reports_tutor_id_fkey (
            first_name,
            last_name
          ),
          session:egoless_roleplay_sessions!egoless_tutor_reports_session_id_fkey (
            id,
            group_id,
            month_number,
            year,
            scheduled_date
          )
        `)
        .order('submitted_at', { ascending: false });

      if (error) throw error;
      return data;
    }
  });

  const filteredReports = filterGroup 
    ? reports?.filter(r => (r.session as { group_id: string })?.group_id === filterGroup)
    : reports;

  if (isLoading) {
    return <Skeleton className="h-64 w-full" />;
  }

  return (
    <div className="space-y-4">
      {/* Filter */}
      <div className="flex items-end gap-4">
        <div className="space-y-2">
          <Label>Filtra per Gruppo</Label>
          <Select value={filterGroup || "__all__"} onValueChange={(v) => setFilterGroup(v === "__all__" ? "" : v)}>
            <SelectTrigger className="w-48">
              <SelectValue placeholder="Tutti i gruppi" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="__all__">Tutti</SelectItem>
              {groups?.map((g) => (
                <SelectItem key={g.id} value={g.id}>{g.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="w-5 h-5" />
            Report Tutor ({filteredReports?.length || 0})
          </CardTitle>
        </CardHeader>
        <CardContent>
          {!filteredReports || filteredReports.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <FileText className="w-12 h-12 mx-auto mb-4 opacity-50" />
              <p>Nessun report disponibile.</p>
              <p className="text-sm mt-1">I tutor possono inviare report dopo le sessioni di role play.</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Gruppo</TableHead>
                  <TableHead>Sessione</TableHead>
                  <TableHead>Tutor</TableHead>
                  <TableHead>Data Report</TableHead>
                  <TableHead className="text-right">Azioni</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredReports.map((report) => {
                  const session = report.session as { group_id: string; month_number: number; year: number; scheduled_date: string };
                  const tutor = report.tutor as { first_name: string | null; last_name: string | null };
                  const group = groups?.find(g => g.id === session?.group_id);

                  return (
                    <TableRow key={report.id}>
                      <TableCell className="font-medium">
                        {group?.name || 'Gruppo'}
                      </TableCell>
                      <TableCell>
                        {session ? `${MONTHS[session.month_number - 1]} ${session.year}` : '—'}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <User className="w-4 h-4 text-muted-foreground" />
                          {tutor ? `${tutor.first_name} ${tutor.last_name}` : '—'}
                        </div>
                      </TableCell>
                      <TableCell>
                        {format(new Date(report.submitted_at), "dd/MM/yyyy HH:mm", { locale: it })}
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setSelectedReport({
                            ...report,
                            tutor: tutor
                          })}
                        >
                          <Eye className="w-4 h-4 mr-1" />
                          Vedi
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Report Detail Dialog */}
      <Dialog open={!!selectedReport} onOpenChange={() => setSelectedReport(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <FileText className="w-5 h-5" />
              Dettaglio Report
            </DialogTitle>
          </DialogHeader>

          {selectedReport && (
            <div className="space-y-4">
              <div className="flex items-center justify-between text-sm text-muted-foreground">
                <span>
                  Compilato da: {selectedReport.tutor?.first_name} {selectedReport.tutor?.last_name}
                </span>
                <span>
                  {format(new Date(selectedReport.submitted_at), "dd MMMM yyyy, HH:mm", { locale: it })}
                </span>
              </div>

              {selectedReport.attendance_notes && (
                <div className="space-y-1">
                  <h4 className="font-medium text-sm">📋 Note Presenze</h4>
                  <p className="text-sm bg-muted p-3 rounded-lg whitespace-pre-wrap">
                    {selectedReport.attendance_notes}
                  </p>
                </div>
              )}

              {selectedReport.issues_found && (
                <div className="space-y-1">
                  <h4 className="font-medium text-sm">⚠️ Problematiche Riscontrate</h4>
                  <p className="text-sm bg-muted p-3 rounded-lg whitespace-pre-wrap">
                    {selectedReport.issues_found}
                  </p>
                </div>
              )}

              {selectedReport.common_errors && (
                <div className="space-y-1">
                  <h4 className="font-medium text-sm">❌ Errori Comuni</h4>
                  <p className="text-sm bg-muted p-3 rounded-lg whitespace-pre-wrap">
                    {selectedReport.common_errors}
                  </p>
                </div>
              )}

              {selectedReport.general_notes && (
                <div className="space-y-1">
                  <h4 className="font-medium text-sm">📝 Note Generali</h4>
                  <p className="text-sm bg-muted p-3 rounded-lg whitespace-pre-wrap">
                    {selectedReport.general_notes}
                  </p>
                </div>
              )}

              {!selectedReport.attendance_notes && 
               !selectedReport.issues_found && 
               !selectedReport.common_errors && 
               !selectedReport.general_notes && (
                <p className="text-center text-muted-foreground py-4">
                  Nessun dettaglio disponibile in questo report.
                </p>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default EgolessReportsTab;
