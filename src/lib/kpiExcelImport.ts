import * as XLSX from 'xlsx';

export interface ImportedKpi {
  clinicName: string;
  ticketFatturato: number | null;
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
/**
 * Parse numeric value for currency (Ticket Medio)
 * Handles: "€ 1,234", "€ 715", "1.234,56", etc.
 */
const parseCurrencyValue = (value: unknown): number | null => {
  if (value === null || value === undefined || value === '') return null;
  
  // If already a number, return it
  if (typeof value === 'number') {
    return isNaN(value) ? null : value;
  }
  
  let strValue = String(value).trim();
  
  // Remove currency symbol and spaces
  strValue = strValue.replace(/€\s*/g, '').trim();
  
  // Handle European number format (1.234,56) vs US format (1,234.56)
  const europeanDecimalMatch = strValue.match(/,(\d{2})$/);
  
  if (europeanDecimalMatch) {
    strValue = strValue.replace(/\./g, '').replace(',', '.');
  } else {
    strValue = strValue.replace(/,/g, '');
  }
  
  const parsed = parseFloat(strValue);
  return isNaN(parsed) ? null : parsed;
};

/**
 * Parse percentage value
 * Handles: "65.63%", "65,63%", or decimal values from Excel (0.6563)
 * Excel reads percentage-formatted cells as decimals (65% becomes 0.65)
 */
const parsePercentageValue = (value: unknown): number | null => {
  if (value === null || value === undefined || value === '') return null;
  
  // If it's a number, check if it's a decimal (Excel auto-converts % to decimal)
  if (typeof value === 'number') {
    if (isNaN(value)) return null;
    // If value is between 0 and 1 (exclusive of typical % values), it's a decimal from Excel
    // Excel converts 70% to 0.70, so we need to multiply by 100
    if (value > 0 && value <= 1) {
      return value * 100;
    }
    // Already a percentage value (e.g., 70.13)
    return value;
  }
  
  let strValue = String(value).trim();
  
  // Remove percentage symbol
  const hadPercentSign = strValue.includes('%');
  strValue = strValue.replace(/%/g, '').trim();
  
  // Handle European decimal (comma)
  strValue = strValue.replace(',', '.');
  
  const parsed = parseFloat(strValue);
  if (isNaN(parsed)) return null;
  
  // If it had a % sign, the value is already in percentage form
  // If no % sign and value is small (0-1), it might be a decimal
  if (!hadPercentSign && parsed > 0 && parsed <= 1) {
    return parsed * 100;
  }
  
  return parsed;
};

/**
 * Parse integer/numeric value for counts like #OV
 */
const parseIntegerValue = (value: unknown): number | null => {
  if (value === null || value === undefined || value === '') return null;
  
  if (typeof value === 'number') {
    return isNaN(value) ? null : value;
  }
  
  let strValue = String(value).trim();
  // Remove any formatting
  strValue = strValue.replace(/[^\d.-]/g, '');
  
  const parsed = parseFloat(strValue);
  return isNaN(parsed) ? null : parsed;
};

/**
 * Parse an Excel file containing KPI data
 * Expected columns: Nome Clinica, Ftt, # OV, Acc Medio PV Fatt
 * Ticket Fatturato is CALCULATED as: Ftt / #OV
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
    
    // Find column indexes - EXACT match for specified column names
    const nameColIndex = headers.findIndex(h => 
      h === 'nome clinica'
    );
    
    // Ftt column (fatturato) for calculating Ticket Fatturato
    const fttColIndex = headers.findIndex(h => 
      h === 'ftt'
    );
    
    // # Teste PV column for calculating Ticket Fatturato (solitamente colonna H)
    const testePvColIndex = headers.findIndex(h => 
      h === '# teste pv'
    );
    
    // Accept PV column: exact match "acc medio pv fatt"
    const acceptColIndex = headers.findIndex(h => 
      h === 'acc medio pv fatt'
    );

    if (nameColIndex === -1) {
      return { 
        success: false, 
        data: [], 
        errors: ['Colonna "Nome Clinica" non trovata. Assicurati che il file abbia una colonna esattamente con questo nome.'], 
        warnings: [] 
      };
    }

    if (fttColIndex === -1) {
      warnings.push('Colonna "Ftt" non trovata (nome esatto richiesto). I valori Ticket Fatturato saranno vuoti.');
    }

    if (testePvColIndex === -1) {
      warnings.push('Colonna "# Teste PV" non trovata (nome esatto richiesto). I valori Ticket Fatturato saranno vuoti.');
    }

    if (acceptColIndex === -1) {
      warnings.push('Colonna "Acc Medio PV Fatt" non trovata (nome esatto richiesto). I valori Accept PV saranno vuoti.');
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
        ticketFatturato: null,
        acceptPv: null
      };

      // Calculate Ticket Fatturato = Ftt / # Teste PV
      if (fttColIndex !== -1 && testePvColIndex !== -1) {
        const fttValue = parseCurrencyValue(row[fttColIndex]);
        const testePvValue = parseIntegerValue(row[testePvColIndex]);
        
        if (fttValue !== null && testePvValue !== null && testePvValue > 0) {
          kpi.ticketFatturato = fttValue / testePvValue;
        } else if (fttValue !== null && (testePvValue === null || testePvValue === 0)) {
          warnings.push(`Riga ${i + 1}: Impossibile calcolare Ticket Ftt - # Teste PV mancante o zero`);
        } else if (fttValue === null && testePvValue !== null) {
          warnings.push(`Riga ${i + 1}: Impossibile calcolare Ticket Ftt - Ftt mancante`);
        }
      }

      if (acceptColIndex !== -1 && row[acceptColIndex] !== undefined) {
        const acceptValue = parsePercentageValue(row[acceptColIndex]);
        if (acceptValue !== null) {
          kpi.acceptPv = acceptValue;
        } else if (row[acceptColIndex] !== null && row[acceptColIndex] !== '') {
          warnings.push(`Riga ${i + 1}: Valore Accept "${row[acceptColIndex]}" non valido`);
        }
      }

      // Only add if at least one KPI value is present
      if (kpi.ticketFatturato !== null || kpi.acceptPv !== null) {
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
    ['Nome Clinica', 'Ftt', '# Teste PV', 'Acc Medio PV Fatt'],
    ['ALBA', '€ 23.754', '29', '44.83%'],
    ['ROMA', '€ 15.000', '25', '52.00%'],
    ['MILANO', '€ 32.500', '40', '68.00%'],
  ];

  const worksheet = XLSX.utils.aoa_to_sheet(data);
  
  // Set column widths
  worksheet['!cols'] = [
    { wch: 25 }, // Nome Clinica
    { wch: 15 }, // Ftt
    { wch: 12 }, // # Teste PV
    { wch: 20 }, // Acc Medio PV Fatt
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
