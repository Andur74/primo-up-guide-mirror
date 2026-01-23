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

/**
 * Normalize clinic name for matching
 */
const normalizeClinicName = (name: string): string => {
  return name
    .toUpperCase()
    .trim()
    .replace(/\s+/g, '')
    .replace(/[^A-Z0-9]/g, '');
};

/**
 * Parse numeric value from various formats
 * Handles: "€ 1,234", "€ 715", "1.234,56", "65.63%", "65,63%"
 */
const parseNumericValue = (value: unknown): number | null => {
  if (value === null || value === undefined || value === '') return null;
  
  // If already a number, return it
  if (typeof value === 'number') {
    return isNaN(value) ? null : value;
  }
  
  let strValue = String(value).trim();
  
  // Remove currency symbol and spaces
  strValue = strValue.replace(/€\s*/g, '').trim();
  
  // Remove percentage symbol
  strValue = strValue.replace(/%/g, '').trim();
  
  // Handle European number format (1.234,56) vs US format (1,234.56)
  // Check if there's a comma followed by exactly 2 digits at the end (European decimal)
  const europeanDecimalMatch = strValue.match(/,(\d{2})$/);
  
  if (europeanDecimalMatch) {
    // European format: remove thousand separators (dots), replace comma with dot
    strValue = strValue.replace(/\./g, '').replace(',', '.');
  } else {
    // US format or no decimal: remove thousand separators (commas)
    strValue = strValue.replace(/,/g, '');
  }
  
  const parsed = parseFloat(strValue);
  return isNaN(parsed) ? null : parsed;
};

/**
 * Parse an Excel file containing KPI data
 * Expected columns: Nome Clinica, Ticket Acc/Ticket Medio, Acc Medio PV Pdc/Accept PV
 */
export const parseKpiExcel = async (file: File): Promise<KpiImportResult> => {
  const errors: string[] = [];
  const warnings: string[] = [];
  const data: ImportedKpi[] = [];

  try {
    const buffer = await file.arrayBuffer();
    const workbook = XLSX.read(buffer, { type: 'array', cellDates: true });
    
    // Get first sheet
    const firstSheetName = workbook.SheetNames[0];
    if (!firstSheetName) {
      return { success: false, data: [], errors: ['Il file non contiene fogli di lavoro'], warnings: [] };
    }

    const worksheet = workbook.Sheets[firstSheetName];
    const jsonData = XLSX.utils.sheet_to_json<unknown[]>(worksheet, { header: 1 });

    if (jsonData.length < 2) {
      return { success: false, data: [], errors: ['Il file non contiene dati (solo intestazioni)'], warnings: [] };
    }

    // Get header row (first row)
    const headerRow = jsonData[0] as unknown[];
    const headers = headerRow.map(h => String(h || '').toLowerCase().trim());
    
    // Find column indexes - support multiple naming conventions
    const nameColIndex = headers.findIndex(h => 
      h.includes('nome') || h.includes('clinica') || h.includes('clinic')
    );
    
    // Ticket Medio column: "ticket acc", "ticket medio", "ticket"
    const ticketColIndex = headers.findIndex(h => 
      h.includes('ticket')
    );
    
    // Accept PV column: "acc medio pv fatt", "acc medio pv pdc", "accept pv", etc.
    const acceptColIndex = headers.findIndex(h => 
      h.includes('acc') && (h.includes('pv') || h.includes('pdc') || h.includes('fatt') || h.includes('medio')) ||
      h.includes('accept')
    );

    if (nameColIndex === -1) {
      return { 
        success: false, 
        data: [], 
        errors: ['Colonna "Nome Clinica" non trovata. Assicurati che il file abbia una colonna con questo nome.'], 
        warnings: [] 
      };
    }

    if (ticketColIndex === -1) {
      warnings.push('Colonna "Ticket" non trovata. I valori Ticket Medio saranno vuoti.');
    }

    if (acceptColIndex === -1) {
      warnings.push('Colonna "Accept PV" non trovata. I valori Accept PV saranno vuoti.');
    }

    // Process data rows
    for (let i = 1; i < jsonData.length; i++) {
      const row = jsonData[i] as unknown[];
      if (!row || row.length === 0) continue;

      const rawName = String(row[nameColIndex] || '').trim();
      
      // Skip empty rows, total rows, or filter description rows
      if (!rawName || 
          rawName.toLowerCase() === 'total' || 
          rawName.toLowerCase().includes('filtri applicati') ||
          rawName.toLowerCase().includes('filtro')) {
        continue;
      }

      const clinicName = normalizeClinicName(rawName);
      if (!clinicName) {
        warnings.push(`Riga ${i + 1}: Nome clinica vuoto, riga saltata`);
        continue;
      }

      const kpi: ImportedKpi = { 
        clinicName: rawName, // Keep original name for display
        ticketMedio: null,
        acceptPv: null
      };

      if (ticketColIndex !== -1 && row[ticketColIndex] !== undefined) {
        const ticketValue = parseNumericValue(row[ticketColIndex]);
        if (ticketValue !== null && ticketValue >= 0) {
          kpi.ticketMedio = ticketValue;
        } else if (row[ticketColIndex] !== null && row[ticketColIndex] !== '') {
          warnings.push(`Riga ${i + 1}: Valore Ticket "${row[ticketColIndex]}" non valido`);
        }
      }

      if (acceptColIndex !== -1 && row[acceptColIndex] !== undefined) {
        const acceptValue = parseNumericValue(row[acceptColIndex]);
        if (acceptValue !== null && acceptValue >= 0 && acceptValue <= 100) {
          kpi.acceptPv = acceptValue;
        } else if (row[acceptColIndex] !== null && row[acceptColIndex] !== '') {
          warnings.push(`Riga ${i + 1}: Valore Accept "${row[acceptColIndex]}" non valido (deve essere 0-100)`);
        }
      }

      // Only add if at least one KPI value is present
      if (kpi.ticketMedio !== null || kpi.acceptPv !== null) {
        data.push(kpi);
      } else {
        warnings.push(`Riga ${i + 1}: "${rawName}" - nessun valore KPI valido, riga saltata`);
      }
    }

    if (data.length === 0) {
      return { success: false, data: [], errors: ['Nessun KPI valido trovato nel file'], warnings };
    }

    return { success: true, data, errors: [], warnings };

  } catch (error) {
    console.error('KPI Excel import error:', error);
    return { 
      success: false, 
      data: [], 
      errors: [`Errore nella lettura del file: ${error instanceof Error ? error.message : 'Errore sconosciuto'}`], 
      warnings: [] 
    };
  }
};

/**
 * Generate a sample Excel file for KPI import
 */
export const generateKpiTemplate = (): Blob => {
  const data = [
    ['Nome Clinica', 'Ticket Acc', 'Acc Medio PV Pdc'],
    ['ALBA', '€ 715', '65.63%'],
    ['ROMA', '€ 520', '72.50%'],
    ['MILANO', '€ 890', '68.00%'],
  ];

  const worksheet = XLSX.utils.aoa_to_sheet(data);
  
  // Set column widths
  worksheet['!cols'] = [
    { wch: 25 }, // Nome Clinica
    { wch: 15 }, // Ticket Acc
    { wch: 20 }, // Acc Medio PV Pdc
  ];
  
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'KPI');

  const excelBuffer = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' });
  return new Blob([excelBuffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
};

/**
 * Match imported KPI data with database clinics by normalized name
 */
export const matchClinicsWithDatabase = (
  importedData: ImportedKpi[], 
  dbClinics: { id: string; name: string }[]
): { matched: { kpi: ImportedKpi; clinicId: string; clinicName: string }[]; unmatched: ImportedKpi[] } => {
  const matched: { kpi: ImportedKpi; clinicId: string; clinicName: string }[] = [];
  const unmatched: ImportedKpi[] = [];

  // Create a map of normalized clinic names to clinic data
  const clinicMap = new Map<string, { id: string; name: string }>();
  dbClinics.forEach(clinic => {
    const normalized = normalizeClinicName(clinic.name);
    clinicMap.set(normalized, clinic);
  });

  importedData.forEach(kpi => {
    const normalizedName = normalizeClinicName(kpi.clinicName);
    const matchedClinic = clinicMap.get(normalizedName);

    if (matchedClinic) {
      matched.push({ 
        kpi, 
        clinicId: matchedClinic.id, 
        clinicName: matchedClinic.name 
      });
    } else {
      unmatched.push(kpi);
    }
  });

  return { matched, unmatched };
};
