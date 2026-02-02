

# Piano di Implementazione: Sistema OKR Automatico Egoless 2026

## Panoramica

Questo piano implementa un sistema OKR completamente automatico che:
- Genera report mensili il giorno 5 di ogni mese
- Utilizza solo dati già presenti in piattaforma
- Mantiene uno storico consultabile
- Invia email automatiche agli admin
- Aggiunge tracciamento strutturato delle presenze Role Play

---

## Sezione Tecnica

### 1. Modifiche al Database

#### 1.1 Nuova Tabella: `egoless_roleplay_attendance`
Tracciamento strutturato delle presenze ai Role Play.

```sql
CREATE TABLE egoless_roleplay_attendance (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID NOT NULL REFERENCES egoless_roleplay_sessions(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  status TEXT NOT NULL CHECK (status IN ('present', 'absent', 'late', 'justified')),
  recorded_by UUID REFERENCES profiles(id),
  created_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(session_id, user_id)
);
```

**RLS Policies:**
- Admin: gestione completa
- Tutor: inserimento/modifica solo per sessioni del proprio gruppo
- Utenti autenticati: lettura proprie presenze

#### 1.2 Modifica Tabella: `egoless_tutor_reports`
Aggiunta campo qualita obbligatorio.

```sql
ALTER TABLE egoless_tutor_reports 
ADD COLUMN quality TEXT CHECK (quality IN ('effective', 'ok', 'not_effective'));
```

#### 1.3 Nuova Tabella: `egoless_okr_monthly_reports`
Storage dei report OKR mensili.

```sql
CREATE TABLE egoless_okr_monthly_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  year INTEGER NOT NULL,
  month_number INTEGER NOT NULL,
  
  -- KR1: KPI Guida (Ticket Fatturato)
  kr1_company_ticket_value NUMERIC,
  kr1_company_ticket_delta NUMERIC,
  kr1_previous_month_ticket NUMERIC,
  
  -- KR2: Allenamento Reale (aggregato aziendale)
  kr2_participation_rate_company NUMERIC,
  kr2_quality_rate_company NUMERIC,
  kr2_report_rate_company NUMERIC,
  kr2_sessions_total INTEGER DEFAULT 0,
  kr2_sessions_completed INTEGER DEFAULT 0,
  
  -- KR3: Coerenza Metodo (solo aggregato aziendale)
  kr3_company_distribution JSONB,
  -- Esempio: {"strong": 30, "partial": 50, "weak": 20} (percentuali)
  
  -- KR4: Efficacia Tutor (media gruppi)
  kr4_avg_group_score NUMERIC,
  
  -- Dettagli per gruppo (per vista admin)
  group_details JSONB,
  -- Array con dati per ogni gruppo incluso KR3
  
  -- Metadata
  generated_at TIMESTAMPTZ DEFAULT now(),
  email_sent_at TIMESTAMPTZ,
  report_status TEXT DEFAULT 'generated' CHECK (report_status IN ('generated', 'sent', 'failed')),
  
  UNIQUE(year, month_number)
);
```

**RLS Policies:**
- Solo admin possono leggere/gestire i report OKR

---

### 2. Edge Function: `generate-monthly-okr-report`

#### 2.1 Logica di Calcolo

**KR1 - KPI Guida (Ticket Fatturato):**
```text
- Recupera ticket_medio_accettato dal mese precedente da egoless_clinic_kpi
- Calcola media aziendale (stessa logica di useCompanyKpi)
- Calcola delta vs mese precedente (se disponibile)
```

**KR2 - Allenamento Reale:**
```text
Per il mese di riferimento:
- participation_rate = (present + late) / totale_convocati
- quality_rate = sessioni "effective" / sessioni_con_report
- report_rate = sessioni_con_report / sessioni_svolte

Aggregazione aziendale = media delle metriche di tutti i gruppi
```

**KR3 - Coerenza Metodo (per gruppo, solo admin):**
```text
Per ogni gruppo:
1. IA (Indice Allenamento) = media(participation_rate, quality_rate, report_rate)
2. Trend Ticket = delta_ticket_gruppo vs mese precedente

Classificazione:
- "strong": IA >= 0.7 E trend_ticket > 0
- "partial": IA >= 0.7 E trend_ticket <= 0
- "weak": IA < 0.7 O incoerenza evidente

Aggregato aziendale = distribuzione % dei gruppi per categoria
```

**KR4 - Efficacia Tutor:**
```text
Per ogni tutor = score medio del gruppo coordinato
Aggregato = media degli score di tutti i gruppi
```

#### 2.2 Scheduling

Cron job schedulato per il giorno 5 di ogni mese alle 08:00:
```sql
SELECT cron.schedule(
  'generate-monthly-okr-report',
  '0 8 5 * *',
  $$
  SELECT net.http_post(
    url := 'https://tlrxmavwbgqlexmxflji.supabase.co/functions/v1/generate-monthly-okr-report',
    headers := '{"Authorization": "Bearer ...", "Content-Type": "application/json"}'::jsonb,
    body := '{}'::jsonb
  );
  $$
);
```

#### 2.3 Idempotenza

La funzione verifica se esiste gia un report per anno/mese:
- Se esiste con status "generated" o "sent": skip
- Se esiste con status "failed": ritenta
- Se non esiste: genera nuovo report

---

### 3. Modifiche UI

#### 3.1 Nuovo Tab Admin: OKR Report

**Posizione:** `EgolessManager.tsx` - nuovo tab dopo "Simulator"

**Componente:** `src/components/admin/egoless/EgolessOkrTab.tsx`

**Contenuto:**
- Lista mesi con report disponibili
- Card riepilogativa ultimo report
- Vista dettaglio report con:
  - KR1: Grafico ticket + trend
  - KR2: Metriche allenamento aggregate
  - KR3: Distribuzione gruppi (strong/partial/weak) - SOLO qui, non in altre viste
  - KR4: Score medio tutor
- Tabella dettaglio per gruppo (espandibile)
- Pulsante "Genera Report" (per test/forzatura)

#### 3.2 Modifica TutorReportsTab

**File:** `src/components/tutor/TutorReportsTab.tsx`

**Modifiche:**
1. Sostituire campo testo "Note Presenze" con checklist presenze
2. Aggiungere campo obbligatorio "Qualita Sessione" (dropdown)
3. Salvare presenze in `egoless_roleplay_attendance`

**Nuovo flusso form:**
```text
1. Seleziona sessione
2. Per ogni CM del gruppo:
   - Mostra nome
   - Dropdown: Presente / Assente / In ritardo / Giustificato
3. Campo obbligatorio: Qualita sessione
   - Efficace
   - Nella norma  
   - Non efficace
4. Campi testo esistenti (errori, problemi, note)
5. Salva -> scrive su egoless_tutor_reports + egoless_roleplay_attendance
```

---

### 4. Hooks Nuovi

#### 4.1 `useOkrReports.ts`
```typescript
// Lista report disponibili
export const useOkrReports = () => {...}

// Dettaglio singolo report
export const useOkrReportDetail = (reportId: string) => {...}

// Genera report manualmente (admin)
export const useGenerateOkrReport = () => {...}
```

#### 4.2 `useRoleplayAttendance.ts`
```typescript
// Presenze per sessione
export const useSessionAttendance = (sessionId: string) => {...}

// Salva presenze
export const useSaveAttendance = () => {...}

// Statistiche presenze per gruppo/mese
export const useAttendanceStats = (groupId: string, month: number, year: number) => {...}
```

---

### 5. Email Report OKR

**Template email inviata agli admin il giorno 5:**

```text
Oggetto: Egoless 2026 - Report OKR - {Mese} {Anno}

Contenuto:
- Riepilogo KR1: Ticket medio aziendale + delta
- Riepilogo KR2: Tassi partecipazione/qualita/report
- Riepilogo KR3: Solo distribuzione aggregata (X% strong, Y% partial, Z% weak)
- Link alla tab OKR in app per dettagli

CTA: "Visualizza Report Completo"
```

---

### 6. Struttura File

```text
Nuovi file:
- src/components/admin/egoless/EgolessOkrTab.tsx
- src/components/admin/egoless/OkrReportCard.tsx
- src/components/admin/egoless/OkrGroupDetailTable.tsx
- src/components/tutor/AttendanceChecklist.tsx
- src/hooks/useOkrReports.ts
- src/hooks/useRoleplayAttendance.ts
- supabase/functions/generate-monthly-okr-report/index.ts

File modificati:
- src/components/admin/EgolessManager.tsx (nuovo tab)
- src/components/tutor/TutorReportsTab.tsx (checklist presenze + quality)
- src/integrations/supabase/types.ts (auto-generato dopo migration)
```

---

### 7. Flusso Completo

```text
CICLO MENSILE:

1. Durante il mese:
   - Tutor programmano e svolgono sessioni Role Play
   - Tutor compilano report con presenze strutturate + qualita
   - Admin importano KPI mensili

2. Giorno 5 del mese successivo (automatico):
   - Edge function calcola metriche mese precedente
   - Genera report e salva in DB
   - Invia email a tutti gli admin
   - Marca report come "sent"

3. Admin accede a /admin -> Egoless -> OKR Report:
   - Vede elenco report storici
   - Apre dettaglio con tutte le metriche
   - Vede KR3 per gruppo (solo qui, non visibile altrove)
```

---

### 8. Considerazioni di Sicurezza

**KR3 - Visibilita limitata:**
- Il KR3 per gruppo e visibile SOLO nella tab OKR Report in area admin
- Non viene mostrato in nessuna vista accessibile a tutor, AM o CM
- Nell'email viene incluso solo l'aggregato aziendale
- Le RLS policies su `egoless_okr_monthly_reports` permettono accesso solo ad admin

**Validazione dati:**
- La funzione edge verifica che i dati KPI esistano prima di calcolare
- Se mancano sessioni Role Play, i tassi vengono calcolati come 0
- Il report viene generato anche con dati parziali, segnalando i missing

---

### 9. Test e Validazione

Prima del deploy in produzione:
1. Creare migration per nuove tabelle
2. Testare edge function con dati di esempio
3. Verificare calcoli KR su gruppi con dati completi
4. Testare invio email
5. Verificare UI admin con report di test

---

## Riepilogo Deliverable

| Componente | Tipo | Descrizione |
|------------|------|-------------|
| `egoless_roleplay_attendance` | Tabella | Presenze strutturate |
| `egoless_tutor_reports.quality` | Colonna | Qualita sessione |
| `egoless_okr_monthly_reports` | Tabella | Storage report OKR |
| `generate-monthly-okr-report` | Edge Function | Generazione automatica |
| `EgolessOkrTab` | Componente React | Tab admin OKR |
| `AttendanceChecklist` | Componente React | Checklist presenze tutor |
| Cron Job | Database | Scheduling giorno 5 |

