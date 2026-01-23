import * as XLSX from 'xlsx';

export interface ImportedKpi {
  clinicName: string;
  ticketMedio: number | null;
  acceptPv: number | null;
}

export interface KpiImportResult {
  success: boolean;
  data: ImportedKpi[];
  errors: string[];
  warnings: string[];
}

// Helper to normalize clinic names for comparison
const normalizeClinicName = (name: string): string => {
  return name
    .toUpperCase()
    .trim()
    .replace(/\s+/g, ' ')
    .replace(/[''`]/g, "'");
};

// Parse numeric value from various formats
const parseNumericValue = (value: unknown): number | null => {
  if (value === null || value === undefined || value === '') return null;
  
  if (typeof value === 'number') {
    return isNaN(value) ? null : value;
  }
  
  if (typeof value === 'string') {
    // Remove currency symbols, spaces, and handle Italian number format
    const cleaned = value
      .replace(/[€$\s]/g, '')
      .replace(',', '.')
      .replace('%', '');
    
    const parsed = parseFloat(cleaned);
    return isNaN(parsed) ? null : parsed;
  }
  
  return null;
};

// Find column by checking various header names
const findColumnIndex = (headers: string[], possibleNames: string[]): number => {
  const normalizedHeaders = headers.map(h => 
    (h || '').toString().toLowerCase().trim()
  );
  
  for (const name of possibleNames) {
    const index = normalizedHeaders.findIndex(h => 
      h.includes(name.toLowerCase()) || name.toLowerCase().includes(h)
    );
    if (index !== -1) return index;
  }
  
  return -1;
};

export const parseKpiExcel = async (file: File): Promise<KpiImportResult> => {
  const errors: string[] = [];
  const warnings: string[] = [];
  const data: ImportedKpi[] = [];

  try {
    const buffer = await file.arrayBuffer();
    const workbook = XLSX.read(buffer, { type: 'array' });
    
    // Get first sheet
    const sheetName = workbook.SheetNames[0];
    if (!sheetName) {
      return { success: false, data: [], errors: ['File Excel vuoto'], warnings: [] };
    }
    
    const worksheet = workbook.Sheets[sheetName];
    const jsonData = XLSX.utils.sheet_to_json<unknown[]>(worksheet, { header: 1 });
    
    if (jsonData.length < 2) {
      return { success: false, data: [], errors: ['Il file deve contenere almeno una riga di intestazione e una di dati'], warnings: [] };
    }
    
    // Extract headers from first row
    const headers = (jsonData[0] as unknown[]).map(h => String(h || ''));
    
    // Find column indices
    const clinicColIndex = findColumnIndex(headers, ['clinica', 'nome clinica', 'nome', 'clinic', 'name']);
    const ticketColIndex = findColumnIndex(headers, ['ticket medio', 'ticket', 'ticketmedio', 'ticket_medio', 'tm']);
    const acceptColIndex = findColumnIndex(headers, ['accept pv', 'acceptpv', 'accept_pv', 'pv', 'accept', 'percentuale']);
    
    if (clinicColIndex === -1) {
      return { success: false, data: [], errors: ['Colonna "Nome Clinica" non trovata. Usa intestazioni: Clinica, Nome Clinica, Nome'], warnings: [] };
    }
    
    if (ticketColIndex === -1 && acceptColIndex === -1) {
      return { success: false, data: [], errors: ['Nessuna colonna KPI trovata. Usa intestazioni: Ticket Medio, Accept PV'], warnings: [] };
    }
    
    if (ticketColIndex === -1) {
      warnings.push('Colonna "Ticket Medio" non trovata - verrà importato solo Accept PV');
    }
    
    if (acceptColIndex === -1) {
      warnings.push('Colonna "Accept PV" non trovata - verrà importato solo Ticket Medio');
    }
    
    // Process data rows
    for (let i = 1; i < jsonData.length; i++) {
      const row = jsonData[i];
      
      if (!row || !Array.isArray(row) || row.length === 0) continue;
      
      const clinicName = row[clinicColIndex];
      if (!clinicName || String(clinicName).trim() === '') {
        continue; // Skip empty rows
      }
      
      const normalizedName = normalizeClinicName(String(clinicName));
      const ticketMedio = ticketColIndex !== -1 ? parseNumericValue(row[ticketColIndex]) : null;
      const acceptPv = acceptColIndex !== -1 ? parseNumericValue(row[acceptColIndex]) : null;
      
      // Validate values
      if (ticketMedio !== null && ticketMedio < 0) {
        warnings.push(`Riga ${i + 1}: Ticket Medio negativo per "${clinicName}" - ignorato`);
      }
      
      if (acceptPv !== null && (acceptPv < 0 || acceptPv > 100)) {
        warnings.push(`Riga ${i + 1}: Accept PV fuori range (0-100) per "${clinicName}" - valore: ${acceptPv}`);
      }
      
      if (ticketMedio === null && acceptPv === null) {
        warnings.push(`Riga ${i + 1}: Nessun valore KPI valido per "${clinicName}"`);
        continue;
      }
      
      data.push({
        clinicName: normalizedName,
        ticketMedio: ticketMedio !== null && ticketMedio >= 0 ? ticketMedio : null,
        acceptPv: acceptPv !== null && acceptPv >= 0 && acceptPv <= 100 ? acceptPv : null,
      });
    }
    
    if (data.length === 0) {
      return { success: false, data: [], errors: ['Nessun dato valido trovato nel file'], warnings };
    }
    
    return { success: true, data, errors: [], warnings };
    
  } catch (error) {
    console.error('Excel parsing error:', error);
    return { 
      success: false, 
      data: [], 
      errors: [`Errore durante la lettura del file: ${error instanceof Error ? error.message : 'Errore sconosciuto'}`], 
      warnings: [] 
    };
  }
};

export const generateKpiTemplate = (): Blob => {
  const templateData = [
    ['Nome Clinica', 'Ticket Medio (€)', 'Accept PV (%)'],
    ['BARI CENTRO', 450.00, 32.5],
    ['ROMA EST', 520.00, 28.0],
    ['MILANO NORD', 480.00, 35.2],
  ];
  
  const worksheet = XLSX.utils.aoa_to_sheet(templateData);
  
  // Set column widths
  worksheet['!cols'] = [
    { wch: 25 },
    { wch: 18 },
    { wch: 15 },
  ];
  
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'KPI');
  
  const excelBuffer = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' });
  return new Blob([excelBuffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
};

// Match imported clinics with database clinics
export const matchClinicsWithDatabase = (
  importedData: ImportedKpi[],
  dbClinics: { id: string; name: string }[]
): { matched: { kpi: ImportedKpi; clinicId: string; clinicName: string }[]; unmatched: ImportedKpi[] } => {
  const matched: { kpi: ImportedKpi; clinicId: string; clinicName: string }[] = [];
  const unmatched: ImportedKpi[] = [];
  
  const dbClinicsNormalized = dbClinics.map(c => ({
    ...c,
    normalizedName: normalizeClinicName(c.name)
  }));
  
  for (const kpi of importedData) {
    const found = dbClinicsNormalized.find(c => c.normalizedName === kpi.clinicName);
    
    if (found) {
      matched.push({ kpi, clinicId: found.id, clinicName: found.name });
    } else {
      unmatched.push(kpi);
    }
  }
  
  return { matched, unmatched };
};
