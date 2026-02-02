
# Piano: Tab Admin Coaching + Sistema Classifiche Separate

## Obiettivo
Aggiungere una tab Admin per gestire il sistema di coaching settimanale e separare chiaramente le classifiche settimanali (engagement) da quelle mensili (ufficiali).

## Architettura Classifiche

```text
┌─────────────────────────────────────────────────────────────────────────┐
│                        SISTEMA CLASSIFICHE                              │
├─────────────────────────────────┬───────────────────────────────────────┤
│   CLASSIFICA SETTIMANALE        │   CLASSIFICA MENSILE (UFFICIALE)      │
│   ────────────────────────      │   ─────────────────────────────       │
│   • Fonte: kpi_weekly_data      │   • Fonte: egoless_clinic_kpi         │
│   • Delta week-over-week        │   • Delta vs Baseline                 │
│   • Scopo: Engagement           │   • Scopo: Competizione               │
│   • Label: "Trend Settimanale"  │   • Label: "Classifica Ufficiale"     │
│   • Aggiornata ogni lunedì      │   • Aggiornata a fine mese            │
└─────────────────────────────────┴───────────────────────────────────────┘
```

## Logica Caricamento Settimanale

```text
MESE: Febbraio 2026
─────────────────────────────────────────────────────────────────────
Settimana 1 (Lun 3 Feb):  Dati 1-2 Feb     → Media cumulativa W1
Settimana 2 (Lun 10 Feb): Dati 1-9 Feb     → Media cumulativa W1-2
Settimana 3 (Lun 17 Feb): Dati 1-16 Feb    → Media cumulativa W1-3
Settimana 4 (Lun 24 Feb): Dati 1-23 Feb    → Media cumulativa W1-4
Fine mese (2-3 Mar):      Dati 1-28 Feb    → Dato MENSILE finale
                                              ↓
                                   Copia in egoless_clinic_kpi
                                   Aggiorna classifica ufficiale
─────────────────────────────────────────────────────────────────────
```

## Modifiche Database

### Alterazione tabella `kpi_weekly_data`

```sql
ALTER TABLE kpi_weekly_data 
ADD COLUMN month_number INTEGER,
ADD COLUMN week_in_month INTEGER CHECK (week_in_month BETWEEN 1 AND 5),
ADD COLUMN is_month_end BOOLEAN DEFAULT false;
```

| Campo | Descrizione |
|-------|-------------|
| `month_number` | Mese di riferimento (1-12) |
| `week_in_month` | Numero progressivo settimana nel mese (1-5) |
| `is_month_end` | Flag per indicare il dato finale del mese |

## Componenti Admin

### 1. Nuova Tab "Coaching" in EgolessManager

Aggiungere un nuovo tab con icona `AlertTriangle` o `HeartPulse` per il monitoraggio del sistema di coaching:

```text
[Programma] [Gruppi] [Temi] [KPI] [Coaching] [Report] [Quiz] [Simulator] [OKR]
                              ↑
                        NUOVA TAB
```

### 2. Contenuto Tab Coaching

```text
┌─────────────────────────────────────────────────────────────────────────┐
│  🏥 COACHING SETTIMANALE                                               │
├─────────────────────────────────────────────────────────────────────────┤
│  ┌──────────────┐ ┌──────────────┐ ┌──────────────┐ ┌──────────────┐    │
│  │ Alert Attivi │ │ In Attesa CM │ │ Da Gestire   │ │ Completati   │    │
│  │     12       │ │      5       │ │      4       │ │     23       │    │
│  └──────────────┘ └──────────────┘ └──────────────┘ └──────────────┘    │
├─────────────────────────────────────────────────────────────────────────┤
│  [Import Settimanale] [Esporta Report] [Configura Soglie]               │
├─────────────────────────────────────────────────────────────────────────┤
│  TABS:                                                                  │
│  [Dashboard Alert] [Import KPI] [Classifica Settimanale] [Soglie]       │
└─────────────────────────────────────────────────────────────────────────┘
```

### Sub-Tab: Dashboard Alert

Lista di tutte le cliniche con alert attivi:
- Status questionario (Pending/Submitted/Reviewed)
- Delta Ticket e Accept
- Severity (Warning/Critical)
- Link al dettaglio CM

### Sub-Tab: Import KPI Settimanale

Form di import con:
- Mese di riferimento
- Numero settimana nel mese (1-5)
- Checkbox "Fine Mese" (ultimo dato del periodo)
- Upload Excel con stesso formato KPI esistente

### Sub-Tab: Classifica Settimanale

Preview del ranking basato su delta settimanale:
- Colonna "Var. Settimana" (delta week-over-week)
- Colonna "Media Cumulativa Mese"
- Banner che specifica "Questa è una classifica di trend, non ufficiale"

### Sub-Tab: Configurazione Soglie

Tabella editabile con:
- Soglia Warning Ticket (-5% default)
- Soglia Critical Ticket (-10% default)
- Soglia Warning Accept (-3% default)
- Soglia Critical Accept (-7% default)

## Aggiornamento Edge Function

Modificare `process-weekly-kpi` per:
1. Accettare `month_number` e `week_in_month` nei parametri
2. Se `is_month_end = true`:
   - Copiare i dati in `egoless_clinic_kpi` come dato mensile
   - Inviare notifica push "Classifica ufficiale aggiornata"

```typescript
// Logica fine mese
if (data.is_month_end) {
  await supabase.from("egoless_clinic_kpi").upsert({
    clinic_id: data.clinic_id,
    month_number: data.month_number,
    year: data.year,
    ticket_medio_accettato: data.ticket_medio,
    accept_pv_percentage: data.accept_pv,
    is_baseline: false,
  }, {
    onConflict: 'clinic_id,month_number,year,is_baseline'
  });
}
```

## Componente Classifica Settimanale (Frontend)

Nuovo componente `WeeklyLeaderboard.tsx`:
- Fetch da `kpi_weekly_data` per settimana corrente
- Ordina per delta week-over-week (migliori in cima)
- Badge "In miglioramento" / "In calo"
- Disclaimer visivo: "Trend settimanale - Non influenza la classifica ufficiale"

## Integrazione Pagine Esistenti

### Home Page
Aggiungere toggle o tabs:
- "Classifica Ufficiale" (mensile)
- "Trend Settimanale"

### Leaderboard Page
Due sezioni distinte:
1. **Classifica Ufficiale** (esistente, basata su baseline)
2. **Trend Settimanale** (nuovo, basata su week-over-week)

## Flusso Operativo Admin

```text
OGNI LUNEDÌ:
1. Admin estrae dati da Power BI (cumulativi dal 1° del mese)
2. Apre Tab Coaching → Import KPI
3. Seleziona mese e settimana (es: "Febbraio, Settimana 2")
4. Upload Excel
5. Sistema calcola delta vs settimana precedente
6. Alert inviati automaticamente se delta sotto soglia

FINE MESE (~2-3 giorni dopo):
1. Admin estrae dato finale del mese
2. Apre Tab Coaching → Import KPI
3. Seleziona mese e settimana finale
4. Spunta "Fine Mese"
5. Upload Excel
6. Sistema:
   - Salva in kpi_weekly_data
   - COPIA in egoless_clinic_kpi (classifica ufficiale)
   - Invia notifica "Classifica ufficiale aggiornata"
```

## File da Creare/Modificare

### Nuovi File
- `src/components/admin/egoless/EgolessCoachingTab.tsx` - Tab principale
- `src/components/admin/egoless/WeeklyKpiImport.tsx` - Form import settimanale
- `src/components/admin/egoless/AlertsDashboard.tsx` - Dashboard alert
- `src/components/admin/egoless/WeeklyLeaderboard.tsx` - Classifica settimanale
- `src/components/admin/egoless/ThresholdSettings.tsx` - Configurazione soglie
- `src/hooks/useWeeklyKpi.ts` - Hook per dati settimanali

### File da Modificare
- `src/components/admin/EgolessManager.tsx` - Aggiungere tab Coaching
- `supabase/functions/process-weekly-kpi/index.ts` - Logica fine mese
- `src/pages/Leaderboard.tsx` - Aggiungere sezione settimanale (opzionale)

## Dettagli Tecnici

### Schema Import Excel Settimanale
Stesso formato del KPI mensile esistente:
- Nome Clinica
- ftt (Fatturato totale)
- # pv (Numero PV)
- Acc Medio PV Fatt (Accept %)

Il sistema calcola `ticket_medio = ftt / # pv` come già implementato.

### Calcolo Delta Settimanale
```typescript
// Settimana 1: nessun delta (prima del mese)
// Settimana 2+: delta vs settimana precedente dello stesso mese
const deltaTicket = ((currentTicket - prevTicket) / prevTicket) * 100;
```

### RLS Policies
Stesse policy della tabella `kpi_weekly_data` già implementate (admin/hq full access).

## Fasi Implementazione

### Fase 1: Database + Backend
- Migrazione DB per nuovi campi
- Update Edge Function con logica fine mese

### Fase 2: Tab Admin Coaching
- EgolessCoachingTab con sub-tabs
- Import settimanale con nuovo form
- Dashboard alert (può riutilizzare logica TutorAlertsTab)

### Fase 3: Classifiche Separate
- WeeklyLeaderboard component
- Toggle/tabs nella Leaderboard page
- Disclaimer chiari su quale classifica è ufficiale

## Note Importanti

- I dati settimanali sono **cumulativi** (media dall'inizio del mese)
- Il delta calcolato è comunque week-over-week per rilevare trend
- La classifica ufficiale usa SOLO `egoless_clinic_kpi` (invariato)
- Il flag `is_month_end` triggera la copia automatica nel dato mensile
- La data di riferimento per l'estrazione rimane l'ultimo giorno del mese precedente
