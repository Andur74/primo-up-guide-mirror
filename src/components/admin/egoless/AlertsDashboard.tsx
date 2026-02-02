import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  AlertTriangle,
  Clock,
  CheckCircle2,
  Eye,
  TrendingDown,
  MessageSquare,
  Brain,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { format } from "date-fns";
import { it } from "date-fns/locale";

interface PerformanceReport {
  id: string;
  clinic_id: string;
  cm_id: string;
  week_number: number;
  year: number;
  delta_ticket_pct: number | null;
  delta_accept_pct: number | null;
  status: string;
  created_at: string;
  submitted_at: string | null;
  q1_main_cause: string | null;
  q2_specific_moment: string | null;
  q3_patient_objections: string | null;
  q4_self_evaluation: number | null;
  q5_support_needed: string | null;
  ai_summary: string | null;
  ai_suggestions: string[] | null;
  tutor_action_taken: string | null;
  clinic: { name: string } | null;
  cm: { first_name: string | null; last_name: string | null; email: string | null } | null;
}

const AlertsDashboard = () => {
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [selectedReport, setSelectedReport] = useState<PerformanceReport | null>(null);

  const { data: reports, isLoading } = useQuery({
    queryKey: ['admin-performance-reports', statusFilter],
    queryFn: async () => {
      let query = supabase
        .from('kpi_performance_reports')
        .select(`
          *,
          clinic:clinics(name),
          cm:profiles!kpi_performance_reports_cm_id_fkey(first_name, last_name, email)
        `)
        .order('created_at', { ascending: false });

      if (statusFilter !== 'all') {
        query = query.eq('status', statusFilter);
      }

      const { data, error } = await query;
      if (error) throw error;
      return data as PerformanceReport[];
    }
  });

  const pendingCount = reports?.filter(r => r.status === 'pending').length || 0;
  const submittedCount = reports?.filter(r => r.status === 'submitted').length || 0;
  const reviewedCount = reports?.filter(r => r.status === 'reviewed').length || 0;

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'pending':
        return <Badge variant="outline" className="bg-amber-500/10 text-amber-600 border-amber-500/30"><Clock className="w-3 h-3 mr-1" />In attesa CM</Badge>;
      case 'submitted':
        return <Badge variant="outline" className="bg-blue-500/10 text-blue-600 border-blue-500/30"><MessageSquare className="w-3 h-3 mr-1" />Da gestire</Badge>;
      case 'reviewed':
        return <Badge variant="outline" className="bg-emerald-500/10 text-emerald-600 border-emerald-500/30"><CheckCircle2 className="w-3 h-3 mr-1" />Gestito</Badge>;
      default:
        return <Badge variant="secondary">{status}</Badge>;
    }
  };

  const getSeverityIndicator = (deltaTicket: number | null, deltaAccept: number | null) => {
    const isCritical = (deltaTicket !== null && deltaTicket <= -10) || (deltaAccept !== null && deltaAccept <= -7);
    return isCritical ? (
      <Badge variant="destructive" className="gap-1"><AlertTriangle className="w-3 h-3" />Critico</Badge>
    ) : (
      <Badge variant="outline" className="bg-orange-500/10 text-orange-600 border-orange-500/30"><TrendingDown className="w-3 h-3 mr-1" />Warning</Badge>
    );
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-3 gap-4">
          <Skeleton className="h-24" />
          <Skeleton className="h-24" />
          <Skeleton className="h-24" />
        </div>
        <Skeleton className="h-96" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="cursor-pointer hover:border-amber-500/50 transition-colors" onClick={() => setStatusFilter('pending')}>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">In attesa CM</p>
                <p className="text-3xl font-bold text-amber-600">{pendingCount}</p>
              </div>
              <Clock className="w-10 h-10 text-amber-500/30" />
            </div>
          </CardContent>
        </Card>

        <Card className="cursor-pointer hover:border-blue-500/50 transition-colors" onClick={() => setStatusFilter('submitted')}>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Da gestire</p>
                <p className="text-3xl font-bold text-blue-600">{submittedCount}</p>
              </div>
              <MessageSquare className="w-10 h-10 text-blue-500/30" />
            </div>
          </CardContent>
        </Card>

        <Card className="cursor-pointer hover:border-emerald-500/50 transition-colors" onClick={() => setStatusFilter('reviewed')}>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Gestiti</p>
                <p className="text-3xl font-bold text-emerald-600">{reviewedCount}</p>
              </div>
              <CheckCircle2 className="w-10 h-10 text-emerald-500/30" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <div className="flex items-center gap-4">
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-48">
            <SelectValue placeholder="Filtra per stato" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Tutti gli alert</SelectItem>
            <SelectItem value="pending">In attesa CM</SelectItem>
            <SelectItem value="submitted">Da gestire</SelectItem>
            <SelectItem value="reviewed">Gestiti</SelectItem>
          </SelectContent>
        </Select>
        <Button variant="outline" onClick={() => setStatusFilter('all')}>
          Mostra tutti
        </Button>
      </div>

      {/* Reports Table */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Alert Performance ({reports?.length || 0})</CardTitle>
        </CardHeader>
        <CardContent>
          <ScrollArea className="h-[500px]">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Clinica</TableHead>
                  <TableHead>CM</TableHead>
                  <TableHead>Settimana</TableHead>
                  <TableHead>Delta Ticket</TableHead>
                  <TableHead>Delta Accept</TableHead>
                  <TableHead>Severità</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {reports?.map((report) => (
                  <TableRow key={report.id}>
                    <TableCell className="font-medium">{report.clinic?.name || '-'}</TableCell>
                    <TableCell>
                      {report.cm ? `${report.cm.first_name} ${report.cm.last_name}` : '-'}
                    </TableCell>
                    <TableCell>W{report.week_number} {report.year}</TableCell>
                    <TableCell>
                      <span className={cn(
                        "font-medium",
                        (report.delta_ticket_pct ?? 0) < 0 && "text-destructive"
                      )}>
                        {report.delta_ticket_pct !== null ? `${report.delta_ticket_pct.toFixed(1)}%` : '-'}
                      </span>
                    </TableCell>
                    <TableCell>
                      <span className={cn(
                        "font-medium",
                        (report.delta_accept_pct ?? 0) < 0 && "text-destructive"
                      )}>
                        {report.delta_accept_pct !== null ? `${report.delta_accept_pct.toFixed(1)}%` : '-'}
                      </span>
                    </TableCell>
                    <TableCell>{getSeverityIndicator(report.delta_ticket_pct, report.delta_accept_pct)}</TableCell>
                    <TableCell>{getStatusBadge(report.status)}</TableCell>
                    <TableCell>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setSelectedReport(report)}
                      >
                        <Eye className="w-4 h-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
                {(!reports || reports.length === 0) && (
                  <TableRow>
                    <TableCell colSpan={8} className="text-center text-muted-foreground py-8">
                      Nessun alert trovato
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </ScrollArea>
        </CardContent>
      </Card>

      {/* Report Detail Dialog */}
      <Dialog open={!!selectedReport} onOpenChange={() => setSelectedReport(null)}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-amber-500" />
              Dettaglio Alert - {selectedReport?.clinic?.name}
            </DialogTitle>
          </DialogHeader>

          {selectedReport && (
            <div className="space-y-6">
              {/* Performance Summary */}
              <div className="grid grid-cols-2 gap-4">
                <Card>
                  <CardContent className="pt-4">
                    <p className="text-sm text-muted-foreground">Delta Ticket Medio</p>
                    <p className={cn(
                      "text-2xl font-bold",
                      (selectedReport.delta_ticket_pct ?? 0) < 0 ? "text-destructive" : "text-emerald-600"
                    )}>
                      {selectedReport.delta_ticket_pct !== null ? `${selectedReport.delta_ticket_pct.toFixed(1)}%` : '-'}
                    </p>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="pt-4">
                    <p className="text-sm text-muted-foreground">Delta Accept PV</p>
                    <p className={cn(
                      "text-2xl font-bold",
                      (selectedReport.delta_accept_pct ?? 0) < 0 ? "text-destructive" : "text-emerald-600"
                    )}>
                      {selectedReport.delta_accept_pct !== null ? `${selectedReport.delta_accept_pct.toFixed(1)}%` : '-'}
                    </p>
                  </CardContent>
                </Card>
              </div>

              {/* Status */}
              <div className="flex items-center gap-2">
                <span className="text-sm text-muted-foreground">Status:</span>
                {getStatusBadge(selectedReport.status)}
                {selectedReport.submitted_at && (
                  <span className="text-xs text-muted-foreground">
                    (Inviato il {format(new Date(selectedReport.submitted_at), 'dd MMM yyyy HH:mm', { locale: it })})
                  </span>
                )}
              </div>

              {/* CM Responses */}
              {selectedReport.status !== 'pending' && (
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-base flex items-center gap-2">
                      <MessageSquare className="w-4 h-4" />
                      Risposte CM
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">1. Causa principale del calo</p>
                      <p className="text-sm mt-1">{selectedReport.q1_main_cause || '-'}</p>
                    </div>
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">2. Momento specifico di difficoltà</p>
                      <p className="text-sm mt-1">{selectedReport.q2_specific_moment || '-'}</p>
                    </div>
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">3. Obiezioni dei pazienti</p>
                      <p className="text-sm mt-1">{selectedReport.q3_patient_objections || '-'}</p>
                    </div>
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">4. Autovalutazione (1-10)</p>
                      <p className="text-sm mt-1">{selectedReport.q4_self_evaluation || '-'}</p>
                    </div>
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">5. Supporto richiesto</p>
                      <p className="text-sm mt-1">{selectedReport.q5_support_needed || '-'}</p>
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* AI Analysis */}
              {selectedReport.ai_summary && (
                <Card className="border-purple-500/30 bg-purple-500/5">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-base flex items-center gap-2">
                      <Brain className="w-4 h-4 text-purple-600" />
                      Analisi AI
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <p className="text-sm">{selectedReport.ai_summary}</p>
                    
                    {selectedReport.ai_suggestions && selectedReport.ai_suggestions.length > 0 && (
                      <div>
                        <p className="text-sm font-medium text-muted-foreground mb-2">Suggerimenti:</p>
                        <ul className="space-y-1">
                          {selectedReport.ai_suggestions.map((suggestion, idx) => (
                            <li key={idx} className="text-sm flex items-start gap-2">
                              <span className="text-purple-600">•</span>
                              {suggestion}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </CardContent>
                </Card>
              )}

              {/* Tutor Action */}
              {selectedReport.tutor_action_taken && (
                <Card className="border-emerald-500/30 bg-emerald-500/5">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-base flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      Azione Tutor
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm">{selectedReport.tutor_action_taken}</p>
                  </CardContent>
                </Card>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AlertsDashboard;
