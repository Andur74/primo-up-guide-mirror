import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Pencil, Trash2, BarChart3 } from "lucide-react";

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

interface KpiMonthTableProps {
  kpis: KpiData[];
  monthNumber: number;
  year: number;
  isBaseline?: boolean;
  onEdit: (kpi: KpiData) => void;
  onDelete: (id: string) => void;
}

export const KpiMonthTable = ({ 
  kpis, 
  monthNumber, 
  year, 
  isBaseline = false,
  onEdit, 
  onDelete 
}: KpiMonthTableProps) => {
  // Filter KPIs for this specific month/year (or baseline)
  const filteredKpis = kpis.filter(kpi => {
    if (isBaseline) {
      return kpi.is_baseline;
    }
    return kpi.month_number === monthNumber && kpi.year === year && !kpi.is_baseline;
  });

  // Sort by clinic name
  const sortedKpis = [...filteredKpis].sort((a, b) => {
    const nameA = a.clinic?.name || '';
    const nameB = b.clinic?.name || '';
    return nameA.localeCompare(nameB);
  });

  if (sortedKpis.length === 0) {
    return (
      <div className="text-center py-12 text-muted-foreground">
        <BarChart3 className="w-12 h-12 mx-auto mb-4 opacity-50" />
        <p>Nessun KPI per questo periodo.</p>
        <p className="text-sm mt-2">Importa i dati da Excel o aggiungili manualmente.</p>
      </div>
    );
  }

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Clinica</TableHead>
          <TableHead className="text-right">Ticket Fatturato</TableHead>
          <TableHead className="text-right">Accept PV %</TableHead>
          <TableHead>Tipo</TableHead>
          <TableHead className="text-right">Azioni</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {sortedKpis.map((kpi) => (
          <TableRow key={kpi.id}>
            <TableCell className="font-medium">
              {kpi.clinic?.name || 'Clinica'}
            </TableCell>
            <TableCell className="text-right">
              {kpi.ticket_medio_accettato ? `€${kpi.ticket_medio_accettato.toFixed(2)}` : '—'}
            </TableCell>
            <TableCell className="text-right">
              {kpi.accept_pv_percentage ? `${kpi.accept_pv_percentage.toFixed(1)}%` : '—'}
            </TableCell>
            <TableCell>
              {kpi.is_baseline ? (
                <Badge variant="outline" className="bg-amber-50 text-amber-700 border-amber-200">
                  Baseline
                </Badge>
              ) : (
                <Badge variant="secondary">Mensile</Badge>
              )}
            </TableCell>
            <TableCell className="text-right">
              <div className="flex justify-end gap-1">
                <Button variant="ghost" size="sm" onClick={() => onEdit(kpi)}>
                  <Pencil className="w-4 h-4" />
                </Button>
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button variant="ghost" size="sm" className="text-destructive hover:text-destructive">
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
                      <AlertDialogAction onClick={() => onDelete(kpi.id)}>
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
  );
};
