import { useState, useRef } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useAllKpis, useCreateKpi } from "@/hooks/useEgolessProgram";
import { useClinicsData } from "@/hooks/useClinicsData";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";
import { Plus, Pencil, Trash2, BarChart3, Loader2, Upload, Download, FileSpreadsheet, AlertTriangle, CheckCircle2, XCircle } from "lucide-react";
import { parseKpiExcel, generateKpiTemplate, matchClinicsWithDatabase, ImportedKpi } from "@/lib/kpiExcelImport";

const MONTHS = [
  "Gennaio", "Febbraio", "Marzo", "Aprile", "Maggio", "Giugno",
  "Luglio", "Agosto", "Settembre", "Ottobre", "Novembre", "Dicembre"
];

const EgolessKpiTab = () => {
  const { data: kpis, isLoading } = useAllKpis();
  const { clinics } = useClinicsData();
  const createKpi = useCreateKpi();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Filters
  const [filterClinic, setFilterClinic] = useState<string>("all");
  const [filterBaseline, setFilterBaseline] = useState<boolean>(false);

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

  const openEditDialog = (kpi: NonNullable<typeof kpis>[number]) => {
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

    // Match with database clinics
    const dbClinics = clinics.map(c => ({ id: c.id, name: c.clinic }));
    const { matched, unmatched } = matchClinicsWithDatabase(result.data, dbClinics);

    setImportData({
      matched,
      unmatched,
      warnings: result.warnings,
      errors: result.errors,
    });
    setImportStep("preview");
    
    // Reset file input
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleImportConfirm = async () => {
    if (!importData || importData.matched.length === 0) return;

    setImportStep("importing");
    setImportProgress({ current: 0, total: importData.matched.length, errors: 0 });

    let errorCount = 0;

    for (let i = 0; i < importData.matched.length; i++) {
      const item = importData.matched[i];
      
      try {
        const { error } = await supabase.from('egoless_clinic_kpi').insert({
          clinic_id: item.clinicId,
          month_number: importSettings.month_number,
          year: importSettings.year,
          ticket_medio_accettato: item.kpi.ticketMedio,
          accept_pv_percentage: item.kpi.acceptPv,
          is_baseline: importSettings.is_baseline,
          created_by: user?.id,
        });

        if (error) {
          console.error('Error inserting KPI:', error);
          errorCount++;
        }
      } catch (err) {
        console.error('Error inserting KPI:', err);
        errorCount++;
      }

      setImportProgress({ current: i + 1, total: importData.matched.length, errors: errorCount });
    }

    queryClient.invalidateQueries({ queryKey: ['egoless-all-kpis'] });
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

  const filteredKpis = kpis?.filter(kpi => {
    if (filterClinic && filterClinic !== "all" && kpi.clinic_id !== filterClinic) return false;
    if (filterBaseline && !kpi.is_baseline) return false;
    return true;
  });

  if (isLoading) {
    return <Skeleton className="h-64 w-full" />;
  }

  return (
    <div className="space-y-4">
      {/* Filters and Actions */}
      <div className="flex flex-wrap gap-4 items-end">
        <div className="space-y-2">
          <Label>Filtra per Clinica</Label>
          <Select value={filterClinic} onValueChange={setFilterClinic}>
            <SelectTrigger className="w-48">
              <SelectValue placeholder="Tutte le cliniche" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Tutte</SelectItem>
              {clinics.map((c) => (
                <SelectItem key={c.id} value={c.id}>{c.clinic}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="flex items-center gap-2">
          <Checkbox
            id="filter-baseline"
            checked={filterBaseline}
            onCheckedChange={(checked) => setFilterBaseline(checked === true)}
          />
          <Label htmlFor="filter-baseline">Solo baseline</Label>
        </div>

        <div className="ml-auto flex gap-2">
          <Button variant="outline" onClick={() => setIsImportDialogOpen(true)}>
            <Upload className="w-4 h-4 mr-2" />
            Import Excel
          </Button>
          <Button onClick={openCreateDialog}>
            <Plus className="w-4 h-4 mr-2" />
            Nuovo KPI
          </Button>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BarChart3 className="w-5 h-5" />
            KPI Cliniche ({filteredKpis?.length || 0})
          </CardTitle>
        </CardHeader>
        <CardContent>
          {!filteredKpis || filteredKpis.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <BarChart3 className="w-12 h-12 mx-auto mb-4 opacity-50" />
              <p>Nessun KPI trovato. Aggiungi i dati delle cliniche.</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Clinica</TableHead>
                  <TableHead>Periodo</TableHead>
                  <TableHead>Ticket Medio</TableHead>
                  <TableHead>Accept PV %</TableHead>
                  <TableHead>Tipo</TableHead>
                  <TableHead className="text-right">Azioni</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredKpis.map((kpi) => (
                  <TableRow key={kpi.id}>
                    <TableCell className="font-medium">
                      {kpi.clinic?.name || 'Clinica'}
                    </TableCell>
                    <TableCell>
                      {MONTHS[kpi.month_number - 1]} {kpi.year}
                    </TableCell>
                    <TableCell>
                      {kpi.ticket_medio_accettato ? `€${kpi.ticket_medio_accettato.toFixed(2)}` : '—'}
                    </TableCell>
                    <TableCell>
                      {kpi.accept_pv_percentage ? `${kpi.accept_pv_percentage.toFixed(1)}%` : '—'}
                    </TableCell>
                    <TableCell>
                      {kpi.is_baseline ? (
                        <Badge variant="outline">Baseline</Badge>
                      ) : (
                        <Badge variant="secondary">Mensile</Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1">
                        <Button variant="ghost" size="sm" onClick={() => openEditDialog(kpi)}>
                          <Pencil className="w-4 h-4" />
                        </Button>
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button variant="ghost" size="sm" className="text-destructive">
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>Eliminare questo KPI?</AlertDialogTitle>
                              <AlertDialogDescription>
                                I dati verranno eliminati permanentemente.
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>Annulla</AlertDialogCancel>
                              <AlertDialogAction onClick={() => handleDelete(kpi.id)}>
                                Elimina
                              </AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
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
                <Label>Mese</Label>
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
              <Label htmlFor="is-baseline">È un valore baseline (riferimento iniziale)</Label>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setIsDialogOpen(false)}>Annulla</Button>
            <Button onClick={handleSave} disabled={createKpi.isPending}>
              {createKpi.isPending && (
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              )}
              {editingId ? "Salva" : "Crea"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Import Excel Dialog */}
      <Dialog open={isImportDialogOpen} onOpenChange={(open) => {
        if (!open) closeImportDialog();
        else setIsImportDialogOpen(true);
      }}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <FileSpreadsheet className="w-5 h-5" />
              Import KPI da Excel
            </DialogTitle>
            <DialogDescription>
              Importa i KPI di tutte le cliniche da un file Excel
            </DialogDescription>
          </DialogHeader>

          {importStep === "upload" && (
            <div className="space-y-4">
              <Alert>
                <AlertDescription>
                  <p className="mb-2">Il file Excel deve avere le colonne:</p>
                  <ul className="list-disc list-inside text-sm space-y-1">
                    <li><strong>Nome Clinica</strong> - deve corrispondere esattamente ai nomi nel sistema</li>
                    <li><strong>Ticket Medio (€)</strong> - valore numerico</li>
                    <li><strong>Accept PV (%)</strong> - percentuale (0-100)</li>
                  </ul>
                </AlertDescription>
              </Alert>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Mese di riferimento</Label>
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
                  id="import-baseline"
                  checked={importSettings.is_baseline}
                  onCheckedChange={(checked) => setImportSettings({ ...importSettings, is_baseline: checked === true })}
                />
                <Label htmlFor="import-baseline">Importa come valori baseline</Label>
              </div>

              <div className="flex gap-2">
                <Button variant="outline" onClick={handleDownloadTemplate}>
                  <Download className="w-4 h-4 mr-2" />
                  Scarica Template
                </Button>
                
                <Button onClick={() => fileInputRef.current?.click()}>
                  <Upload className="w-4 h-4 mr-2" />
                  Seleziona File Excel
                </Button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".xlsx,.xls,.csv"
                  className="hidden"
                  onChange={handleFileSelect}
                />
              </div>
            </div>
          )}

          {importStep === "preview" && importData && (
            <div className="space-y-4">
              {importData.errors.length > 0 && (
                <Alert variant="destructive">
                  <XCircle className="w-4 h-4" />
                  <AlertDescription>
                    <ul className="list-disc list-inside">
                      {importData.errors.map((err, i) => (
                        <li key={i}>{err}</li>
                      ))}
                    </ul>
                  </AlertDescription>
                </Alert>
              )}

              {importData.warnings.length > 0 && (
                <Alert>
                  <AlertTriangle className="w-4 h-4" />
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

              {importData.matched.length > 0 && (
                <div>
                  <p className="text-sm font-medium mb-2 flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-green-500" />
                    {importData.matched.length} cliniche riconosciute
                  </p>
                  <ScrollArea className="h-48 border rounded-md">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Clinica</TableHead>
                          <TableHead>Ticket Medio</TableHead>
                          <TableHead>Accept PV</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {importData.matched.map((item, i) => (
                          <TableRow key={i}>
                            <TableCell>{item.clinicName}</TableCell>
                            <TableCell>{item.kpi.ticketMedio ? `€${item.kpi.ticketMedio.toFixed(2)}` : '—'}</TableCell>
                            <TableCell>{item.kpi.acceptPv ? `${item.kpi.acceptPv.toFixed(1)}%` : '—'}</TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </ScrollArea>
                </div>
              )}

              {importData.unmatched.length > 0 && (
                <div>
                  <p className="text-sm font-medium mb-2 flex items-center gap-2 text-amber-600">
                    <AlertTriangle className="w-4 h-4" />
                    {importData.unmatched.length} cliniche non riconosciute (saranno ignorate)
                  </p>
                  <ScrollArea className="h-24 border rounded-md border-amber-200 bg-amber-50">
                    <div className="p-2 text-sm">
                      {importData.unmatched.map((item, i) => (
                        <span key={i} className="inline-block mr-2 mb-1 px-2 py-0.5 bg-amber-100 rounded text-amber-700">
                          {item.clinicName}
                        </span>
                      ))}
                    </div>
                  </ScrollArea>
                </div>
              )}

              <div className="flex gap-2 justify-end">
                <Button variant="outline" onClick={resetImportDialog}>
                  Indietro
                </Button>
                <Button 
                  onClick={handleImportConfirm} 
                  disabled={importData.matched.length === 0}
                >
                  Importa {importData.matched.length} KPI
                </Button>
              </div>
            </div>
          )}

          {importStep === "importing" && (
            <div className="py-8 text-center space-y-4">
              <Loader2 className="w-12 h-12 animate-spin mx-auto text-primary" />
              <p className="text-lg font-medium">Importazione in corso...</p>
              <p className="text-sm text-muted-foreground">
                {importProgress.current} / {importProgress.total} KPI importati
                {importProgress.errors > 0 && (
                  <span className="text-destructive ml-2">({importProgress.errors} errori)</span>
                )}
              </p>
            </div>
          )}

          {importStep === "done" && (
            <div className="py-8 text-center space-y-4">
              <CheckCircle2 className="w-12 h-12 mx-auto text-green-500" />
              <p className="text-lg font-medium">Importazione completata!</p>
              <p className="text-sm text-muted-foreground">
                {importProgress.current - importProgress.errors} KPI importati con successo
                {importProgress.errors > 0 && (
                  <span className="text-destructive block">{importProgress.errors} errori</span>
                )}
              </p>
              <Button onClick={closeImportDialog}>
                Chiudi
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default EgolessKpiTab;
