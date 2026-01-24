import { useState, useRef, useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAllKpis, useCreateKpi } from "@/hooks/useEgolessProgram";
import { useClinicsData } from "@/hooks/useClinicsData";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";
import { Plus, Loader2, Upload, Download, FileSpreadsheet, AlertTriangle, CheckCircle2, XCircle, TrendingUp, Star, Calendar, Trash2 } from "lucide-react";
import { parseKpiExcel, generateKpiTemplate, matchClinicsWithDatabase, ImportedKpi } from "@/lib/kpiExcelImport";
import { KpiScostamentoTable } from "./KpiScostamentoTable";
import { KpiMonthTable } from "./KpiMonthTable";
import CompanyKpiBanner from "@/components/kpi/CompanyKpiBanner";

const MONTHS = [
  "Gennaio", "Febbraio", "Marzo", "Aprile", "Maggio", "Giugno",
  "Luglio", "Agosto", "Settembre", "Ottobre", "Novembre", "Dicembre"
];

const SHORT_MONTHS = [
  "Gen", "Feb", "Mar", "Apr", "Mag", "Giu",
  "Lug", "Ago", "Set", "Ott", "Nov", "Dic"
];

interface KpiData {
  id: string;
  clinic_id: string;
  month_number: number;
  year: number;
  ticket_medio_accettato: number | null;
  accept_pv_percentage: number | null;
  is_baseline: boolean;
  clinic?: { name: string } | null;
}

const EgolessKpiTab = () => {
  const { data: kpis, isLoading } = useAllKpis();
  const { clinics } = useClinicsData();
  const createKpi = useCreateKpi();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [activeTab, setActiveTab] = useState("scostamento");
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteMode, setDeleteMode] = useState<"all" | "period">("all");
  const [deletePeriod, setDeletePeriod] = useState<{ month: number; year: number; isBaseline: boolean }>({
    month: 1,
    year: 2026,
    isBaseline: false,
  });

  // Single KPI Dialog
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    clinic_id: "",
    month_number: 1,
    year: 2026,
    ticket_medio_accettato: "",
    accept_pv_percentage: "",
    is_baseline: false,
  });

  // Import Dialog State
  const [isImportDialogOpen, setIsImportDialogOpen] = useState(false);
  const [importStep, setImportStep] = useState<"upload" | "preview" | "importing" | "done">("upload");
  const [importSettings, setImportSettings] = useState({
    month_number: new Date().getMonth() + 1,
    year: 2026,
    is_baseline: false,
  });
  const [importData, setImportData] = useState<{
    matched: { kpi: ImportedKpi; clinicId: string; clinicName: string }[];
    unmatched: ImportedKpi[];
    warnings: string[];
    errors: string[];
  } | null>(null);
  const [importProgress, setImportProgress] = useState({ current: 0, total: 0, errors: 0 });

  // Compute available periods from KPIs
  const periods = useMemo(() => {
    if (!kpis) return [];
    
    const periodSet = new Set<string>();
    const hasBaseline = kpis.some(k => k.is_baseline);
    
    kpis.forEach(k => {
      if (!k.is_baseline) {
        periodSet.add(`${k.year}-${String(k.month_number).padStart(2, '0')}`);
      }
    });

    const sorted = Array.from(periodSet).sort();
    
    return sorted.map(p => {
      const [year, month] = p.split('-');
      return {
        key: p,
        year: parseInt(year),
        month: parseInt(month),
        label: `${SHORT_MONTHS[parseInt(month) - 1]} ${year}`,
      };
    });
  }, [kpis]);

  const hasBaseline = useMemo(() => {
    return kpis?.some(k => k.is_baseline) ?? false;
  }, [kpis]);

  const resetForm = () => {
    setFormData({
      clinic_id: "",
      month_number: 1,
      year: 2026,
      ticket_medio_accettato: "",
      accept_pv_percentage: "",
      is_baseline: false,
    });
    setEditingId(null);
  };

  const openCreateDialog = () => {
    resetForm();
    setIsDialogOpen(true);
  };

  const openEditDialog = (kpi: KpiData) => {
    setFormData({
      clinic_id: kpi.clinic_id,
      month_number: kpi.month_number,
      year: kpi.year,
      ticket_medio_accettato: kpi.ticket_medio_accettato?.toString() || "",
      accept_pv_percentage: kpi.accept_pv_percentage?.toString() || "",
      is_baseline: kpi.is_baseline || false,
    });
    setEditingId(kpi.id);
    setIsDialogOpen(true);
  };

  const handleSave = async () => {
    if (!formData.clinic_id) {
      toast({
        title: "Errore",
        description: "Seleziona una clinica",
        variant: "destructive",
      });
      return;
    }

    try {
      const payload = {
        clinic_id: formData.clinic_id,
        month_number: formData.month_number,
        year: formData.year,
        ticket_medio_accettato: formData.ticket_medio_accettato ? parseFloat(formData.ticket_medio_accettato) : null,
        accept_pv_percentage: formData.accept_pv_percentage ? parseFloat(formData.accept_pv_percentage) : null,
        is_baseline: formData.is_baseline,
        created_by: user?.id,
      };

      if (editingId) {
        const { error } = await supabase
          .from('egoless_clinic_kpi')
          .update(payload)
          .eq('id', editingId);
        if (error) throw error;
        toast({ title: "KPI aggiornato" });
      } else {
        await createKpi.mutateAsync(payload);
        toast({ title: "KPI creato" });
      }

      queryClient.invalidateQueries({ queryKey: ['egoless-all-kpis'] });
      setIsDialogOpen(false);
      resetForm();
    } catch (error) {
      console.error("Error saving KPI:", error);
      toast({
        title: "Errore",
        description: "Impossibile salvare il KPI",
        variant: "destructive",
      });
    }
  };

  const handleDelete = async (id: string) => {
    try {
      const { error } = await supabase.from('egoless_clinic_kpi').delete().eq('id', id);
      if (error) throw error;
      toast({ title: "KPI eliminato" });
      queryClient.invalidateQueries({ queryKey: ['egoless-all-kpis'] });
    } catch (error) {
      toast({
        title: "Errore",
        description: "Impossibile eliminare il KPI",
        variant: "destructive",
      });
    }
  };

  // Import handlers
  const handleDownloadTemplate = () => {
    const blob = generateKpiTemplate();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'template_kpi.xlsx';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const result = await parseKpiExcel(file);
    
    if (!result.success) {
      setImportData({
        matched: [],
        unmatched: [],
        warnings: result.warnings,
        errors: result.errors,
      });
      setImportStep("preview");
      return;
    }

    const dbClinics = clinics.map(c => ({ id: c.id, name: c.clinic }));
    const { matched, unmatched } = matchClinicsWithDatabase(result.data, dbClinics);

    setImportData({
      matched,
      unmatched,
      warnings: result.warnings,
      errors: result.errors,
    });
    setImportStep("preview");
    
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleImportConfirm = async () => {
    if (!importData || importData.matched.length === 0) return;

    setImportStep("importing");
    setImportProgress({ current: 0, total: importData.matched.length, errors: 0 });

    let errorCount = 0;
    const importedClinicIds: string[] = [];

    for (let i = 0; i < importData.matched.length; i++) {
      const item = importData.matched[i];
      
       try {
         // NOTE: The table has a UNIQUE constraint on
         // (clinic_id, month_number, year, is_baseline).
         // Using upsert allows re-importing the same period/baseline to update values
         // instead of producing 1 error per clinic.
         const { error } = await supabase
           .from('egoless_clinic_kpi')
           .upsert(
             {
               clinic_id: item.clinicId,
               month_number: importSettings.month_number,
               year: importSettings.year,
               ticket_medio_accettato: item.kpi.ticketFatturato,
               accept_pv_percentage: item.kpi.acceptPv,
               is_baseline: importSettings.is_baseline,
               created_by: user?.id,
             },
             {
               onConflict: 'clinic_id,month_number,year,is_baseline',
             }
           );

        if (error) {
          console.error('Error inserting KPI:', error);
          errorCount++;
        } else {
          importedClinicIds.push(item.clinicId);
        }
      } catch (err) {
        console.error('Error inserting KPI:', err);
        errorCount++;
      }

      setImportProgress({ current: i + 1, total: importData.matched.length, errors: errorCount });
    }

    queryClient.invalidateQueries({ queryKey: ['egoless-all-kpis'] });

    // Send push notification for KPI update
    if (importedClinicIds.length > 0 && !importSettings.is_baseline) {
      const monthName = MONTHS[importSettings.month_number - 1];
      
      // Send push notification
      try {
        await supabase.functions.invoke('send-push-notification', {
          body: {
            event_type: 'kpi_updated',
            title: '📊 Nuovi KPI Disponibili',
            body: `Sono stati caricati i dati KPI di ${monthName} ${importSettings.year}`,
            url: '/leaderboard',
          }
        });
        console.log('KPI update notification sent');
      } catch (notifError) {
        console.error('Failed to send KPI notification:', notifError);
      }

      // Send email alerts to Area Managers for clinics with negative score
      try {
        const alertResult = await supabase.functions.invoke('send-kpi-alert', {
          body: {
            clinic_ids: importedClinicIds,
            month: importSettings.month_number,
            year: importSettings.year,
          }
        });
        console.log('KPI alert result:', alertResult.data);
        
        if (alertResult.data?.alerts_sent > 0) {
          toast({
            title: "Alert AM inviati",
            description: `${alertResult.data.alerts_sent} Area Manager notificati per cliniche sotto performance`,
          });
        }
      } catch (alertError) {
        console.error('Failed to send KPI alerts:', alertError);
      }
    }

    setImportStep("done");
  };

  const resetImportDialog = () => {
    setImportStep("upload");
    setImportData(null);
    setImportProgress({ current: 0, total: 0, errors: 0 });
  };

  const closeImportDialog = () => {
    setIsImportDialogOpen(false);
    setTimeout(resetImportDialog, 200);
  };

  const handleDeleteKpis = async () => {
    setIsDeleting(true);
    try {
      let query = supabase.from('egoless_clinic_kpi').delete();
      
      if (deleteMode === "all") {
        query = query.neq('id', '00000000-0000-0000-0000-000000000000');
      } else if (deletePeriod.isBaseline) {
        query = query.eq('is_baseline', true);
      } else {
        query = query
          .eq('month_number', deletePeriod.month)
          .eq('year', deletePeriod.year)
          .eq('is_baseline', false);
      }
      
      const { error } = await query;
      if (error) throw error;
      
      queryClient.invalidateQueries({ queryKey: ['egoless-all-kpis'] });
      
      const message = deleteMode === "all" 
        ? "Tutti i KPI eliminati" 
        : deletePeriod.isBaseline 
          ? "Baseline eliminata"
          : `KPI di ${MONTHS[deletePeriod.month - 1]} ${deletePeriod.year} eliminati`;
      
      toast({ title: message, description: "I dati sono stati cancellati con successo." });
      setIsDeleteDialogOpen(false);
    } catch (error) {
      console.error("Error deleting KPIs:", error);
      toast({
        title: "Errore",
        description: "Impossibile eliminare i KPI",
        variant: "destructive",
      });
    } finally {
      setIsDeleting(false);
    }
  };

  const openDeleteDialog = () => {
    setDeleteMode("all");
    setDeletePeriod({ month: 1, year: 2026, isBaseline: false });
    setIsDeleteDialogOpen(true);
  };

  if (isLoading) {
    return <Skeleton className="h-64 w-full" />;
  }

  return (
    <div className="space-y-4">
      {/* Company-wide KPI Summary */}
      <CompanyKpiBanner />

      {/* Actions */}
      <div className="flex flex-wrap gap-4 items-center justify-end">
        <Button variant="destructive" onClick={openDeleteDialog}>
          <Trash2 className="w-4 h-4 mr-2" />
          Elimina KPI
        </Button>
        <Button variant="outline" onClick={() => setIsImportDialogOpen(true)}>
          <Upload className="w-4 h-4 mr-2" />
          Import Excel
        </Button>
        <Button onClick={openCreateDialog}>
          <Plus className="w-4 h-4 mr-2" />
          Nuovo KPI
        </Button>
      </div>

      {/* Tabs */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="w-5 h-5" />
            KPI Cliniche
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <TabsList className="mb-4 flex-wrap h-auto gap-1">
              <TabsTrigger value="scostamento" className="gap-1">
                <TrendingUp className="w-4 h-4" />
                Scostamento
              </TabsTrigger>
              {hasBaseline && (
                <TabsTrigger value="baseline" className="gap-1">
                  <Star className="w-4 h-4" />
                  Baseline
                </TabsTrigger>
              )}
              {periods.map(period => (
                <TabsTrigger key={period.key} value={period.key} className="gap-1">
                  <Calendar className="w-4 h-4" />
                  {period.label}
                </TabsTrigger>
              ))}
            </TabsList>

            <TabsContent value="scostamento">
              <KpiScostamentoTable 
                kpis={(kpis || []) as KpiData[]} 
                months={SHORT_MONTHS}
              />
            </TabsContent>

            {hasBaseline && (
              <TabsContent value="baseline">
                <KpiMonthTable
                  kpis={(kpis || []) as KpiData[]}
                  monthNumber={0}
                  year={0}
                  isBaseline={true}
                  onEdit={openEditDialog}
                  onDelete={handleDelete}
                />
              </TabsContent>
            )}

            {periods.map(period => (
              <TabsContent key={period.key} value={period.key}>
                <KpiMonthTable
                  kpis={(kpis || []) as KpiData[]}
                  monthNumber={period.month}
                  year={period.year}
                  onEdit={openEditDialog}
                  onDelete={handleDelete}
                />
              </TabsContent>
            ))}
          </Tabs>
        </CardContent>
      </Card>

      {/* Create/Edit Dialog */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingId ? "Modifica KPI" : "Nuovo KPI"}</DialogTitle>
          </DialogHeader>

          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Clinica *</Label>
              <Select
                value={formData.clinic_id}
                onValueChange={(v) => setFormData({ ...formData, clinic_id: v })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Seleziona clinica" />
                </SelectTrigger>
                <SelectContent>
                  {clinics.map((c) => (
                    <SelectItem key={c.id} value={c.id}>{c.clinic}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Periodo finale finestra (5 mesi)</Label>
                <Select
                  value={formData.month_number.toString()}
                  onValueChange={(v) => setFormData({ ...formData, month_number: parseInt(v) })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {MONTHS.map((month, i) => (
                      <SelectItem key={i + 1} value={(i + 1).toString()}>
                        {month}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>Anno</Label>
                <Input
                  type="number"
                  value={formData.year}
                  onChange={(e) => setFormData({ ...formData, year: parseInt(e.target.value) || 2026 })}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Ticket Medio Accettato (€)</Label>
                <Input
                  type="number"
                  step="0.01"
                  value={formData.ticket_medio_accettato}
                  onChange={(e) => setFormData({ ...formData, ticket_medio_accettato: e.target.value })}
                  placeholder="0.00"
                />
              </div>

              <div className="space-y-2">
                <Label>Accept PV %</Label>
                <Input
                  type="number"
                  step="0.1"
                  value={formData.accept_pv_percentage}
                  onChange={(e) => setFormData({ ...formData, accept_pv_percentage: e.target.value })}
                  placeholder="0.0"
                />
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Checkbox
                id="is-baseline"
                checked={formData.is_baseline}
                onCheckedChange={(checked) => setFormData({ ...formData, is_baseline: checked === true })}
              />
              <Label htmlFor="is-baseline">È un valore baseline (finestra iniziale 5 mesi)</Label>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setIsDialogOpen(false)}>Annulla</Button>
            <Button onClick={handleSave} disabled={createKpi.isPending}>
              {createKpi.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              Salva
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Import Dialog */}
      <Dialog open={isImportDialogOpen} onOpenChange={(open) => !open && closeImportDialog()}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <FileSpreadsheet className="w-5 h-5" />
              Importa KPI da Excel
            </DialogTitle>
            <DialogDescription>
              Importa in massa i dati KPI delle cliniche da un file Excel.
            </DialogDescription>
          </DialogHeader>

          {importStep === "upload" && (
            <div className="space-y-6">
              {/* Settings */}
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Periodo finale finestra (5 mesi)</Label>
                  <Select
                    value={importSettings.month_number.toString()}
                    onValueChange={(v) => setImportSettings({ ...importSettings, month_number: parseInt(v) })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {MONTHS.map((month, i) => (
                        <SelectItem key={i + 1} value={(i + 1).toString()}>
                          {month}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>Anno</Label>
                  <Input
                    type="number"
                    value={importSettings.year}
                    onChange={(e) => setImportSettings({ ...importSettings, year: parseInt(e.target.value) || 2026 })}
                  />
                </div>
              </div>

              <div className="flex items-center gap-2">
                <Checkbox
                  id="import-is-baseline"
                  checked={importSettings.is_baseline}
                  onCheckedChange={(checked) => setImportSettings({ ...importSettings, is_baseline: checked === true })}
                />
                <Label htmlFor="import-is-baseline">Importa come dati baseline (finestra iniziale 5 mesi)</Label>
              </div>

              {/* Template download */}
              <Alert>
                <FileSpreadsheet className="h-4 w-4" />
                <AlertDescription className="flex items-center justify-between">
                  <span>Scarica il template Excel per l'importazione</span>
                  <Button variant="outline" size="sm" onClick={handleDownloadTemplate}>
                    <Download className="w-4 h-4 mr-2" />
                    Template
                  </Button>
                </AlertDescription>
              </Alert>

              {/* File upload */}
              <div className="border-2 border-dashed rounded-lg p-8 text-center">
                <Upload className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
                <p className="text-muted-foreground mb-4">
                  Trascina il file Excel qui o clicca per selezionarlo
                </p>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".xlsx,.xls"
                  className="hidden"
                  onChange={handleFileSelect}
                />
                <Button variant="outline" onClick={() => fileInputRef.current?.click()}>
                  Seleziona file
                </Button>
              </div>
            </div>
          )}

          {importStep === "preview" && importData && (
            <div className="space-y-4">
              {/* Errors */}
              {importData.errors.length > 0 && (
                <Alert variant="destructive">
                  <XCircle className="h-4 w-4" />
                  <AlertDescription>
                    <ul className="list-disc list-inside">
                      {importData.errors.map((err, i) => (
                        <li key={i}>{err}</li>
                      ))}
                    </ul>
                  </AlertDescription>
                </Alert>
              )}

              {/* Warnings */}
              {importData.warnings.length > 0 && (
                <Alert>
                  <AlertTriangle className="h-4 w-4" />
                  <AlertDescription>
                    <ul className="list-disc list-inside text-sm">
                      {importData.warnings.slice(0, 5).map((warn, i) => (
                        <li key={i}>{warn}</li>
                      ))}
                      {importData.warnings.length > 5 && (
                        <li>...e altri {importData.warnings.length - 5} avvisi</li>
                      )}
                    </ul>
                  </AlertDescription>
                </Alert>
              )}

              {/* Matched */}
              {importData.matched.length > 0 && (
                <div>
                  <div className="flex items-center gap-2 mb-2">
                    <CheckCircle2 className="w-4 h-4 text-green-600" />
                    <span className="font-medium">{importData.matched.length} cliniche trovate</span>
                  </div>
                  <ScrollArea className="h-48 border rounded-lg">
                    <div className="p-2 space-y-1">
                      {importData.matched.map((item, i) => (
                        <div key={i} className="flex justify-between text-sm p-2 bg-muted/50 rounded">
                          <span>{item.clinicName}</span>
                          <span className="text-muted-foreground">
                            €{item.kpi.ticketFatturato?.toFixed(0) || '—'} | {item.kpi.acceptPv?.toFixed(1) || '—'}%
                          </span>
                        </div>
                      ))}
                    </div>
                  </ScrollArea>
                </div>
              )}

              {/* Unmatched */}
              {importData.unmatched.length > 0 && (
                <div>
                  <div className="flex items-center gap-2 mb-2">
                    <AlertTriangle className="w-4 h-4 text-amber-600" />
                    <span className="font-medium text-amber-600">
                      {importData.unmatched.length} cliniche non trovate nel database
                    </span>
                  </div>
                  <ScrollArea className="h-32 border border-amber-200 rounded-lg bg-amber-50/50">
                    <div className="p-2 space-y-1">
                      {importData.unmatched.map((item, i) => (
                        <div key={i} className="text-sm p-2 text-amber-800">
                          {item.clinicName}
                        </div>
                      ))}
                    </div>
                  </ScrollArea>
                </div>
              )}

              <DialogFooter>
                <Button variant="outline" onClick={resetImportDialog}>Indietro</Button>
                <Button 
                  onClick={handleImportConfirm}
                  disabled={importData.matched.length === 0}
                >
                  Importa {importData.matched.length} KPI
                </Button>
              </DialogFooter>
            </div>
          )}

          {importStep === "importing" && (
            <div className="py-8 space-y-4">
              <div className="text-center">
                <Loader2 className="w-8 h-8 animate-spin mx-auto mb-4" />
                <p className="font-medium">Importazione in corso...</p>
                <p className="text-sm text-muted-foreground">
                  {importProgress.current} / {importProgress.total}
                </p>
              </div>
              <Progress value={(importProgress.current / importProgress.total) * 100} />
            </div>
          )}

          {importStep === "done" && (
            <div className="py-8 text-center space-y-4">
              <CheckCircle2 className="w-12 h-12 text-green-600 mx-auto" />
              <div>
                <p className="font-medium text-lg">Importazione completata!</p>
                 <p className="text-muted-foreground">
                   {importProgress.total - importProgress.errors} KPI importati/aggiornati con successo.
                 </p>
                {importProgress.errors > 0 && (
                  <p className="text-amber-600">
                    {importProgress.errors} errori durante l'importazione.
                  </p>
                )}
              </div>
              <Button onClick={closeImportDialog}>Chiudi</Button>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Elimina KPI</DialogTitle>
            <DialogDescription>
              Scegli se eliminare tutti i dati KPI o solo un periodo specifico.
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4">
            <div className="space-y-3">
              <div 
                className={`p-3 border rounded-lg cursor-pointer transition-colors ${deleteMode === "all" ? "border-destructive bg-destructive/10" : "border-border hover:border-muted-foreground"}`}
                onClick={() => setDeleteMode("all")}
              >
                <div className="flex items-center gap-2">
                  <div className={`w-4 h-4 rounded-full border-2 ${deleteMode === "all" ? "border-destructive bg-destructive" : "border-muted-foreground"}`}>
                    {deleteMode === "all" && <div className="w-full h-full rounded-full bg-destructive" />}
                  </div>
                  <span className="font-medium">Elimina tutti i KPI</span>
                </div>
                <p className="text-sm text-muted-foreground mt-1 ml-6">
                  Rimuove tutti i dati (baseline e mensili) per tutte le cliniche
                </p>
              </div>
              
              <div 
                className={`p-3 border rounded-lg cursor-pointer transition-colors ${deleteMode === "period" ? "border-destructive bg-destructive/10" : "border-border hover:border-muted-foreground"}`}
                onClick={() => setDeleteMode("period")}
              >
                <div className="flex items-center gap-2">
                  <div className={`w-4 h-4 rounded-full border-2 ${deleteMode === "period" ? "border-destructive bg-destructive" : "border-muted-foreground"}`}>
                    {deleteMode === "period" && <div className="w-full h-full rounded-full bg-destructive" />}
                  </div>
                  <span className="font-medium">Elimina un periodo specifico</span>
                </div>
                <p className="text-sm text-muted-foreground mt-1 ml-6">
                  Scegli quale mese o baseline eliminare
                </p>
              </div>
            </div>
            
            {deleteMode === "period" && (
              <div className="space-y-3 p-3 bg-muted/50 rounded-lg">
                <div className="flex items-center gap-2">
                  <Checkbox
                    id="delete-baseline"
                    checked={deletePeriod.isBaseline}
                    onCheckedChange={(checked) => setDeletePeriod({ ...deletePeriod, isBaseline: !!checked })}
                  />
                  <Label htmlFor="delete-baseline">Elimina Baseline</Label>
                </div>
                
                {!deletePeriod.isBaseline && (
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <Label className="text-xs">Mese</Label>
                      <Select
                        value={deletePeriod.month.toString()}
                        onValueChange={(v) => setDeletePeriod({ ...deletePeriod, month: parseInt(v) })}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {MONTHS.map((month, i) => (
                            <SelectItem key={i + 1} value={(i + 1).toString()}>
                              {month}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">Anno</Label>
                      <Select
                        value={deletePeriod.year.toString()}
                        onValueChange={(v) => setDeletePeriod({ ...deletePeriod, year: parseInt(v) })}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {[2025, 2026, 2027].map((year) => (
                            <SelectItem key={year} value={year.toString()}>
                              {year}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
          
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsDeleteDialogOpen(false)} disabled={isDeleting}>
              Annulla
            </Button>
            <Button 
              variant="destructive"
              onClick={handleDeleteKpis}
              disabled={isDeleting}
            >
              {isDeleting ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Eliminazione...
                </>
              ) : deleteMode === "all" ? (
                "Elimina Tutti"
              ) : deletePeriod.isBaseline ? (
                "Elimina Baseline"
              ) : (
                `Elimina ${MONTHS[deletePeriod.month - 1]} ${deletePeriod.year}`
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default EgolessKpiTab;
