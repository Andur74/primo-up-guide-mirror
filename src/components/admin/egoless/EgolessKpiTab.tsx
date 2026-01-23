import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { useAllKpis, useCreateKpi, useUpdateKpi, KpiWithClinic } from "@/hooks/useEgolessProgram";
import { useClinicsData } from "@/hooks/useClinicsData";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";
import { Plus, Pencil, Trash2, BarChart3, Loader2 } from "lucide-react";

const MONTHS = [
  "Gennaio", "Febbraio", "Marzo", "Aprile", "Maggio", "Giugno",
  "Luglio", "Agosto", "Settembre", "Ottobre", "Novembre", "Dicembre"
];

const EgolessKpiTab = () => {
  const { data: kpis, isLoading } = useAllKpis();
  const { clinics } = useClinicsData();
  const createKpi = useCreateKpi();
  const updateKpi = useUpdateKpi();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const [filterClinic, setFilterClinic] = useState<string>("all");
  const [filterBaseline, setFilterBaseline] = useState<boolean>(false);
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
        await updateKpi.mutateAsync({ id: editingId, ...payload });
        toast({ title: "KPI aggiornato" });
      } else {
        await createKpi.mutateAsync(payload);
        toast({ title: "KPI creato" });
      }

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
      {/* Filters */}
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

        <Button onClick={openCreateDialog} className="ml-auto">
          <Plus className="w-4 h-4 mr-2" />
          Nuovo KPI
        </Button>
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
            <Button onClick={handleSave} disabled={createKpi.isPending || updateKpi.isPending}>
              {(createKpi.isPending || updateKpi.isPending) && (
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              )}
              {editingId ? "Salva" : "Crea"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default EgolessKpiTab;
