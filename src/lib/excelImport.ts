import * as XLSX from 'xlsx';

export interface ImportedClinic {
  name: string;
  am?: string;
  area?: string;
  migration_date?: string;
}

export interface ExcelImportResult {
  success: boolean;
  data: ImportedClinic[];
  errors: string[];
  warnings: string[];
}

/**
 * Parse an Excel or CSV file containing clinic data
 * Expected columns: Nome Clinica (required), AM (required), Area (optional), Data Migrazione (optional)
 */
export const parseClinicExcel = async (file: File): Promise<ExcelImportResult> => {
  const errors: string[] = [];
  const warnings: string[] = [];
  const data: ImportedClinic[] = [];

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
    
    // Find column indexes
    const nameColIndex = headers.findIndex(h => 
      h.includes('nome') || h.includes('clinica') || h.includes('name') || h.includes('clinic')
    );
    const amColIndex = headers.findIndex(h => 
      h === 'am' || h.includes('area manager') || h.includes('sigla am')
    );
    const areaColIndex = headers.findIndex(h => 
      h.includes('area') || h.includes('zona') || h.includes('regione')
    );
    const dateColIndex = headers.findIndex(h => 
      h.includes('data') || h.includes('date') || h.includes('migrazione')
    );

    if (nameColIndex === -1) {
      return { 
        success: false, 
        data: [], 
        errors: ['Colonna "Nome" o "Clinica" non trovata. Assicurati che il file abbia una colonna con questo nome.'], 
        warnings: [] 
      };
    }

    if (amColIndex === -1) {
      warnings.push('Colonna "AM" non trovata. Le cliniche saranno importate senza AM associato.');
    }

    // Process data rows
    for (let i = 1; i < jsonData.length; i++) {
      const row = jsonData[i] as unknown[];
      if (!row || row.length === 0) continue;

      const name = String(row[nameColIndex] || '').trim();
      if (!name) {
        warnings.push(`Riga ${i + 1}: Nome clinica vuoto, riga saltata`);
        continue;
      }

      const clinic: ImportedClinic = { name };

      if (amColIndex !== -1 && row[amColIndex]) {
        clinic.am = String(row[amColIndex]).trim().toUpperCase();
      }

      if (areaColIndex !== -1 && row[areaColIndex]) {
        clinic.area = String(row[areaColIndex]).trim();
      }

      if (dateColIndex !== -1 && row[dateColIndex]) {
        const dateVal = row[dateColIndex];
        if (dateVal instanceof Date) {
          clinic.migration_date = dateVal.toISOString().split('T')[0];
        } else {
          // Try to parse as string date
          const dateStr = String(dateVal).trim();
          const parsed = new Date(dateStr);
          if (!isNaN(parsed.getTime())) {
            clinic.migration_date = parsed.toISOString().split('T')[0];
          } else {
            warnings.push(`Riga ${i + 1}: Data "${dateStr}" non valida, ignorata`);
          }
        }
      }

      data.push(clinic);
    }

    if (data.length === 0) {
      return { success: false, data: [], errors: ['Nessuna clinica valida trovata nel file'], warnings };
    }

    return { success: true, data, errors: [], warnings };

  } catch (error) {
    console.error('Excel import error:', error);
    return { 
      success: false, 
      data: [], 
      errors: [`Errore nella lettura del file: ${error instanceof Error ? error.message : 'Errore sconosciuto'}`], 
      warnings: [] 
    };
  }
};

/**
 * Generate a sample Excel file for clinic import
 */
export const generateSampleClinicExcel = (): Blob => {
  const data = [
    ['Nome Clinica', 'AM', 'Area', 'Data Migrazione'],
    ['Clinica Roma Centro', 'MR', 'Lazio', '2026-03-15'],
    ['Clinica Milano Nord', 'GB', 'Lombardia', '2026-04-01'],
    ['Clinica Napoli', 'FC', 'Campania', '2026-04-15'],
  ];

  const worksheet = XLSX.utils.aoa_to_sheet(data);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Cliniche');

  const excelBuffer = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' });
  return new Blob([excelBuffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
};
