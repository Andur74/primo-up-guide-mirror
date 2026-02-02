import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  Target, 
  FileText, 
  RefreshCw, 
  Calendar,
  BarChart3,
  Users,
  TrendingUp,
  Loader2
} from "lucide-react";
import { 
  useOkrReports, 
  useOkrReportDetail, 
  useGenerateOkrReport,
  getMonthName,
  OkrMonthlyReport,
  GroupDetail
} from "@/hooks/useOkrReports";
import OkrReportCard from "./OkrReportCard";
import OkrGroupDetailTable from "./OkrGroupDetailTable";
import { format } from "date-fns";
import { it } from "date-fns/locale";

const MONTHS = Array.from({ length: 12 }, (_, i) => ({
  value: i + 1,
  label: getMonthName(i + 1)
}));

const EgolessOkrTab = () => {
  const { data: reports, isLoading } = useOkrReports();
  const generateReport = useGenerateOkrReport();
  
  const [selectedReportId, setSelectedReportId] = useState<string | null>(null);
  const [showGenerateDialog, setShowGenerateDialog] = useState(false);
  const [generateMonth, setGenerateMonth] = useState<number>(new Date().getMonth()); // Previous month
  const [generateYear, setGenerateYear] = useState<number>(new Date().getFullYear());

  const { data: selectedReport, isLoading: loadingDetail } = useOkrReportDetail(selectedReportId || undefined);

  const handleGenerateReport = async () => {
    await generateReport.mutateAsync({ 
      year: generateYear, 
      month: generateMonth 
    });
    setShowGenerateDialog(false);
  };

  const latestReport = reports?.[0];

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-48 w-full" />
        <Skeleton className="h-32 w-full" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="text-lg font-semibold flex items-center gap-2">
            <Target className="w-5 h-5 text-primary" />
            Report OKR Mensili
          </h3>
          <p className="text-sm text-muted-foreground">
            Generati automaticamente il 5 di ogni mese
          </p>
        </div>
        
        <Button onClick={() => setShowGenerateDialog(true)}>
          <RefreshCw className="w-4 h-4 mr-2" />
          Genera Report
        </Button>
      </div>

      {/* Latest Report Summary */}
      {latestReport && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              <FileText className="w-4 h-4" />
              Ultimo Report
            </CardTitle>
          </CardHeader>
          <CardContent>
            <OkrReportCard 
              report={latestReport} 
              onClick={() => setSelectedReportId(latestReport.id)}
            />
          </CardContent>
        </Card>
      )}

      {/* Reports List */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Calendar className="w-5 h-5" />
            Storico Report
          </CardTitle>
          <CardDescription>
            {reports?.length || 0} report disponibili
          </CardDescription>
        </CardHeader>
        <CardContent>
          {!reports || reports.length === 0 ? (
            <div className="text-center py-12">
              <Target className="w-12 h-12 mx-auto mb-4 text-muted-foreground opacity-50" />
              <p className="text-muted-foreground">
                Nessun report OKR generato
              </p>
              <Button 
                className="mt-4" 
                variant="outline"
                onClick={() => setShowGenerateDialog(true)}
              >
                Genera il primo report
              </Button>
            </div>
          ) : (
            <div className="space-y-3">
              {reports.map((report) => (
                <OkrReportCard
                  key={report.id}
                  report={report}
                  compact
                  onClick={() => setSelectedReportId(report.id)}
                />
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Report Detail Dialog */}
      <Dialog open={!!selectedReportId} onOpenChange={() => setSelectedReportId(null)}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Target className="w-5 h-5 text-primary" />
              Report OKR - {selectedReport && `${getMonthName(selectedReport.month_number)} ${selectedReport.year}`}
            </DialogTitle>
          </DialogHeader>

          {loadingDetail ? (
            <div className="space-y-4 py-8">
              <Skeleton className="h-32 w-full" />
              <Skeleton className="h-48 w-full" />
            </div>
          ) : selectedReport && (
            <Tabs defaultValue="overview" className="mt-4">
              <TabsList className="grid w-full grid-cols-3">
                <TabsTrigger value="overview">Panoramica</TabsTrigger>
                <TabsTrigger value="groups">Dettaglio Gruppi</TabsTrigger>
                <TabsTrigger value="info">Info</TabsTrigger>
              </TabsList>

              <TabsContent value="overview" className="space-y-4 mt-4">
                <OkrReportCard report={selectedReport} />
              </TabsContent>

              <TabsContent value="groups" className="mt-4">
                <Card>
                  <CardHeader>
                    <CardTitle className="text-base flex items-center gap-2">
                      <Users className="w-4 h-4" />
                      Dettaglio per Gruppo
                    </CardTitle>
                    <CardDescription>
                      Include KR3 - Coerenza Metodo (visibile solo qui)
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <OkrGroupDetailTable 
                      groups={(selectedReport.group_details || []) as GroupDetail[]} 
                    />
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="info" className="mt-4">
                <Card>
                  <CardContent className="pt-6 space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <p className="text-sm text-muted-foreground">Generato il</p>
                        <p className="font-medium">
                          {selectedReport.generated_at 
                            ? format(new Date(selectedReport.generated_at), 'dd MMM yyyy HH:mm', { locale: it })
                            : '—'}
                        </p>
                      </div>
                      <div>
                        <p className="text-sm text-muted-foreground">Email inviata</p>
                        <p className="font-medium">
                          {selectedReport.email_sent_at 
                            ? format(new Date(selectedReport.email_sent_at), 'dd MMM yyyy HH:mm', { locale: it })
                            : 'Non inviata'}
                        </p>
                      </div>
                      <div>
                        <p className="text-sm text-muted-foreground">Stato</p>
                        <Badge variant={selectedReport.report_status === 'sent' ? 'default' : 'secondary'}>
                          {selectedReport.report_status === 'sent' ? 'Inviato' : 
                           selectedReport.report_status === 'failed' ? 'Errore' : 'Generato'}
                        </Badge>
                      </div>
                      <div>
                        <p className="text-sm text-muted-foreground">Sessioni</p>
                        <p className="font-medium">
                          {selectedReport.kr2_sessions_completed} / {selectedReport.kr2_sessions_total}
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>
            </Tabs>
          )}
        </DialogContent>
      </Dialog>

      {/* Generate Report Dialog */}
      <Dialog open={showGenerateDialog} onOpenChange={setShowGenerateDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Genera Report OKR</DialogTitle>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">Mese</label>
                <Select
                  value={generateMonth.toString()}
                  onValueChange={(v) => setGenerateMonth(parseInt(v))}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {MONTHS.map((m) => (
                      <SelectItem key={m.value} value={m.value.toString()}>
                        {m.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">Anno</label>
                <Select
                  value={generateYear.toString()}
                  onValueChange={(v) => setGenerateYear(parseInt(v))}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="2025">2025</SelectItem>
                    <SelectItem value="2026">2026</SelectItem>
                    <SelectItem value="2027">2027</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <p className="text-sm text-muted-foreground">
              Il report verrà generato per {getMonthName(generateMonth)} {generateYear}.
              Se esiste già un report per questo mese, verrà sovrascritto.
            </p>
          </div>

          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setShowGenerateDialog(false)}>
              Annulla
            </Button>
            <Button 
              onClick={handleGenerateReport}
              disabled={generateReport.isPending}
            >
              {generateReport.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              Genera
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default EgolessOkrTab;
