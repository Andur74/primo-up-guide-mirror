import { useState, useCallback } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Upload, FileSpreadsheet, AlertTriangle, CheckCircle2, Download, Loader2 } from "lucide-react";
import { useWeeklyKpiImport } from "@/hooks/useWeeklyKpi";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import * as XLSX from "xlsx";

const MONTHS = [
  { value: 1, label: "Gennaio" },
  { value: 2, label: "Febbraio" },
  { value: 3, label: "Marzo" },
  { value: 4, label: "Aprile" },
  { value: 5, label: "Maggio" },
  { value: 6, label: "Giugno" },
  { value: 7, label: "Luglio" },
  { value: 8, label: "Agosto" },
  { value: 9, label: "Settembre" },
  { value: 10, label: "Ottobre" },
  { value: 11, label: "Novembre" },
  { value: 12, label: "Dicembre" },
];

interface ParsedClinicData {
  clinic_id: string;
  clinic_name: string;
  ticket_medio: number;
  accept_pv: number;
  found: boolean;
}

const WeeklyKpiImport = () => {
  const currentYear = new Date().getFullYear();
  const currentMonth = new Date().getMonth() + 1;
  
  const [year, setYear] = useState(currentYear);
  const [month, setMonth] = useState(currentMonth);
  const [weekInMonth, setWeekInMonth] = useState(1);
  const [isMonthEnd, setIsMonthEnd] = useState(false);
  const [sendNotifications, setSendNotifications] = useState(true);
  const [parsedData, setParsedData] = useState<ParsedClinicData[]>([]);
  const [parseError, setParseError] = useState<string | null>(null);

  const weeklyImport = useWeeklyKpiImport();

  // Fetch clinics for matching
  const { data: clinics } = useQuery({
    queryKey: ['all-clinics'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('clinics')
        .select('id, name')
        .order('name');
      if (error) throw error;
      return data;
    }
  });

  const normalizeClinicName = (name: string): string => {
    return name
      .toLowerCase()
      .replace(/\s+/g, '')
      .replace(/[àáâãäå]/g, 'a')
      .replace(/[èéêë]/g, 'e')
      .replace(/[ìíîï]/g, 'i')
      .replace(/[òóôõö]/g, 'o')
      .replace(/[ùúûü]/g, 'u')
      .replace(/[ç]/g, 'c')
      .replace(/[ñ]/g, 'n')
      .trim();
  };

  const findClinic = (name: string) => {
    if (!clinics) return null;
    const normalized = normalizeClinicName(name);
    return clinics.find(c => normalizeClinicName(c.name) === normalized);
  };

  // Parse European number format (1.234,56 -> 1234.56)
  const parseEuropeanNumber = (value: any): number => {
    if (typeof value === 'number') return value;
    if (!value) return 0;
    const str = String(value).trim();
    const cleaned = str.replace(/\./g, '').replace(',', '.');
    const num = parseFloat(cleaned);
    return isNaN(num) ? 0 : num;
  };

  const handleFileUpload = useCallback(async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setParseError(null);
    setParsedData([]);

    try {
      const data = await file.arrayBuffer();
      const workbook = XLSX.read(data);
      const worksheet = workbook.Sheets[workbook.SheetNames[0]];
      const jsonData = XLSX.utils.sheet_to_json(worksheet, { header: 1 }) as any[][];

      // Find header row
      let headerRowIndex = -1;
      let headers: string[] = [];
      
      for (let i = 0; i < Math.min(10, jsonData.length); i++) {
        const row = jsonData[i];
        if (!row) continue;
        const rowStr = row.map(c => String(c || '').toLowerCase()).join('|');
        if (rowStr.includes('clinica') || rowStr.includes('nome')) {
          headerRowIndex = i;
          headers = row.map(c => String(c || '').toLowerCase().trim());
          break;
        }
      }

      if (headerRowIndex === -1) {
        throw new Error('Intestazione non trovata. Assicurati che ci sia una colonna "Nome Clinica" o simile.');
      }

      // Find column indices
      const clinicColIndex = headers.findIndex(h => h.includes('clinica') || h.includes('nome'));
      const fttColIndex = headers.findIndex(h => h === 'ftt' || h.includes('fatturato'));
      const pvColIndex = headers.findIndex(h => h === '# pv' || h.includes('pv'));
      const acceptColIndex = headers.findIndex(h => h.includes('acc') && h.includes('pv'));

      if (clinicColIndex === -1) {
        throw new Error('Colonna "Nome Clinica" non trovata.');
      }

      // Parse data rows
      const parsed: ParsedClinicData[] = [];
      
      for (let i = headerRowIndex + 1; i < jsonData.length; i++) {
        const row = jsonData[i];
        if (!row || !row[clinicColIndex]) continue;
        
        const clinicName = String(row[clinicColIndex]).trim();
        if (!clinicName || clinicName.toLowerCase() === 'totale') continue;

        const matchedClinic = findClinic(clinicName);
        
        let ticketMedio = 0;
        let acceptPv = 0;

        // Calculate ticket_medio = ftt / # pv
        if (fttColIndex !== -1 && pvColIndex !== -1) {
          const ftt = parseEuropeanNumber(row[fttColIndex]);
          const pv = parseEuropeanNumber(row[pvColIndex]);
          ticketMedio = pv > 0 ? ftt / pv : 0;
        }

        // Get accept from column
        if (acceptColIndex !== -1) {
          acceptPv = parseEuropeanNumber(row[acceptColIndex]);
          // If value is < 1, it's likely a decimal (0.70 = 70%)
          if (acceptPv > 0 && acceptPv < 1) {
            acceptPv = acceptPv * 100;
          }
        }

        parsed.push({
          clinic_id: matchedClinic?.id || '',
          clinic_name: clinicName,
          ticket_medio: Math.round(ticketMedio * 100) / 100,
          accept_pv: Math.round(acceptPv * 100) / 100,
          found: !!matchedClinic
        });
      }

      if (parsed.length === 0) {
        throw new Error('Nessun dato valido trovato nel file.');
      }

      setParsedData(parsed);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Errore durante la lettura del file';
      setParseError(message);
    }

    // Reset input
    event.target.value = '';
  }, [clinics]);

  const handleImport = async () => {
    const validData = parsedData.filter(d => d.found);
    if (validData.length === 0) return;

    // Calculate week_number from year/month/week_in_month
    const firstDayOfMonth = new Date(year, month - 1, 1);
    const dayOfWeek = firstDayOfMonth.getDay();
    const firstMonday = dayOfWeek <= 1 ? 2 - dayOfWeek : 9 - dayOfWeek;
    const targetDate = new Date(year, month - 1, firstMonday + (weekInMonth - 1) * 7);
    
    // Get ISO week number
    const startOfYear = new Date(year, 0, 1);
    const days = Math.floor((targetDate.getTime() - startOfYear.getTime()) / (24 * 60 * 60 * 1000));
    const weekNumber = Math.ceil((days + startOfYear.getDay() + 1) / 7);

    const weeklyData = validData.map(d => ({
      clinic_id: d.clinic_id,
      clinic_name: d.clinic_name,
      week_number: weekNumber,
      year,
      month_number: month,
      week_in_month: weekInMonth,
      is_month_end: isMonthEnd,
      ticket_medio: d.ticket_medio,
      accept_pv: d.accept_pv
    }));

    await weeklyImport.mutateAsync({
      weeklyData,
      sendNotifications
    });

    // Clear parsed data after successful import
    setParsedData([]);
  };

  const downloadTemplate = () => {
    const headers = ['Nome Clinica', 'ftt', '# pv', 'Acc Medio PV Fatt'];
    const exampleData = [
      ['Clinica Milano Centro', '50000', '100', '65.5'],
      ['Clinica Roma Nord', '45000', '90', '62.3'],
    ];
    
    const ws = XLSX.utils.aoa_to_sheet([headers, ...exampleData]);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'KPI Settimanale');
    XLSX.writeFile(wb, 'template_kpi_settimanale.xlsx');
  };

  const foundCount = parsedData.filter(d => d.found).length;
  const notFoundCount = parsedData.filter(d => !d.found).length;

  return (
    <div className="space-y-6">
      {/* Import Settings */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Upload className="w-5 h-5" />
            Import KPI Settimanale
          </CardTitle>
          <CardDescription>
            Carica i dati cumulativi dall'inizio del mese fino alla settimana selezionata
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Period Selection */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="space-y-2">
              <Label>Anno</Label>
              <Select value={String(year)} onValueChange={(v) => setYear(Number(v))}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="2025">2025</SelectItem>
                  <SelectItem value="2026">2026</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Mese</Label>
              <Select value={String(month)} onValueChange={(v) => setMonth(Number(v))}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {MONTHS.map(m => (
                    <SelectItem key={m.value} value={String(m.value)}>{m.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Settimana del mese</Label>
              <Select value={String(weekInMonth)} onValueChange={(v) => setWeekInMonth(Number(v))}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="1">Settimana 1</SelectItem>
                  <SelectItem value="2">Settimana 2</SelectItem>
                  <SelectItem value="3">Settimana 3</SelectItem>
                  <SelectItem value="4">Settimana 4</SelectItem>
                  <SelectItem value="5">Settimana 5</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-4 pt-2">
              <div className="flex items-center space-x-2">
                <Checkbox 
                  id="monthEnd" 
                  checked={isMonthEnd} 
                  onCheckedChange={(c) => setIsMonthEnd(!!c)} 
                />
                <Label htmlFor="monthEnd" className="text-sm">
                  Fine mese (dato finale)
                </Label>
              </div>
              <div className="flex items-center space-x-2">
                <Checkbox 
                  id="notifications" 
                  checked={sendNotifications} 
                  onCheckedChange={(c) => setSendNotifications(!!c)} 
                />
                <Label htmlFor="notifications" className="text-sm">
                  Invia notifiche
                </Label>
              </div>
            </div>
          </div>

          {isMonthEnd && (
            <Alert className="border-amber-500/50 bg-amber-500/10">
              <AlertTriangle className="h-4 w-4 text-amber-600" />
              <AlertDescription className="text-amber-600">
                <strong>Attenzione:</strong> I dati saranno copiati anche nella classifica mensile ufficiale (egoless_clinic_kpi)
              </AlertDescription>
            </Alert>
          )}

          {/* File Upload */}
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1">
              <Label htmlFor="file-upload" className="sr-only">Carica file Excel</Label>
              <div className="relative">
                <Input
                  id="file-upload"
                  type="file"
                  accept=".xlsx,.xls,.csv"
                  onChange={handleFileUpload}
                  className="cursor-pointer"
                />
              </div>
            </div>
            <Button variant="outline" onClick={downloadTemplate}>
              <Download className="w-4 h-4 mr-2" />
              Scarica Template
            </Button>
          </div>

          {parseError && (
            <Alert variant="destructive">
              <AlertTriangle className="h-4 w-4" />
              <AlertDescription>{parseError}</AlertDescription>
            </Alert>
          )}
        </CardContent>
      </Card>

      {/* Preview Data */}
      {parsedData.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              <span className="flex items-center gap-2">
                <FileSpreadsheet className="w-5 h-5" />
                Anteprima Dati ({parsedData.length} cliniche)
              </span>
              <div className="flex gap-2">
                <Badge variant="outline" className="bg-emerald-500/10 text-emerald-600">
                  <CheckCircle2 className="w-3 h-3 mr-1" />
                  {foundCount} trovate
                </Badge>
                {notFoundCount > 0 && (
                  <Badge variant="outline" className="bg-amber-500/10 text-amber-600">
                    <AlertTriangle className="w-3 h-3 mr-1" />
                    {notFoundCount} non trovate
                  </Badge>
                )}
              </div>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <ScrollArea className="h-[400px]">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Clinica</TableHead>
                    <TableHead className="text-right">Ticket Medio</TableHead>
                    <TableHead className="text-right">Accept PV %</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {parsedData.map((row, idx) => (
                    <TableRow key={idx} className={!row.found ? "bg-amber-500/5" : ""}>
                      <TableCell className="font-medium">{row.clinic_name}</TableCell>
                      <TableCell className="text-right">€{row.ticket_medio.toFixed(0)}</TableCell>
                      <TableCell className="text-right">{row.accept_pv.toFixed(1)}%</TableCell>
                      <TableCell>
                        {row.found ? (
                          <Badge variant="outline" className="bg-emerald-500/10 text-emerald-600 border-emerald-500/30">
                            <CheckCircle2 className="w-3 h-3 mr-1" />Trovata
                          </Badge>
                        ) : (
                          <Badge variant="outline" className="bg-amber-500/10 text-amber-600 border-amber-500/30">
                            <AlertTriangle className="w-3 h-3 mr-1" />Non trovata
                          </Badge>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </ScrollArea>

            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setParsedData([])}>
                Annulla
              </Button>
              <Button 
                onClick={handleImport} 
                disabled={foundCount === 0 || weeklyImport.isPending}
              >
                {weeklyImport.isPending ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Importazione...
                  </>
                ) : (
                  <>
                    <Upload className="w-4 h-4 mr-2" />
                    Importa {foundCount} cliniche
                  </>
                )}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default WeeklyKpiImport;
