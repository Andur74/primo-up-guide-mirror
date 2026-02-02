
# Piano: Sistema di Monitoraggio KPI con Alert Settimanali e Feedback Loop

## Obiettivo Strategico

Trasformare l'app da strumento passivo a **sistema proattivo di coaching** che:
1. Rileva automaticamente cali significativi nelle performance settimanali
2. Attiva un processo di auto-riflessione guidata per il CM
3. Fornisce al Tutor insight actionable per interventi mirati
4. Mantiene una pressione positiva costante sull'attenzione alle performance

## Architettura del Sistema

```text
┌─────────────────────────────────────────────────────────────────────────┐
│                         IMPORT KPI (Lunedì)                             │
│                    Admin carica dati settimanali                        │
└──────────────────────────────┬──────────────────────────────────────────┘
                               │
                               ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                    ANALISI SCOSTAMENTO                                  │
│   Confronto settimana corrente vs precedente                            │
│   Soglie: Ticket -5%, Accept -3% → Alert                                │
└──────────────────────────────┬──────────────────────────────────────────┘
                               │
           ┌───────────────────┼───────────────────┐
           ▼                   ▼                   ▼
┌──────────────────┐  ┌──────────────────┐  ┌──────────────────┐
│   ALERT CM       │  │   ALERT TUTOR    │  │   ALERT AM       │
│   + Questionario │  │   + Dashboard    │  │   + Report        │
│   Riflessione    │  │   Cliniche       │  │   Cliniche        │
└────────┬─────────┘  └─────────┬────────┘  └──────────────────┘
         │                      │
         ▼                      │
┌──────────────────┐            │
│  CM compila      │            │
│  Questionario    │            │
│  (24-48h)        │            │
└────────┬─────────┘            │
         │                      │
         ▼                      ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                    REPORT AL TUTOR                                      │
│   Risposte CM + Suggerimenti AI + Call to Action                        │
└─────────────────────────────────────────────────────────────────────────┘
```

## Modifiche Database

### 1. Nuova Tabella: `kpi_weekly_data`
Memorizza i dati settimanali per il confronto week-over-week.

| Campo | Tipo | Descrizione |
|-------|------|-------------|
| `id` | UUID | Primary key |
| `clinic_id` | UUID | FK → clinics |
| `week_number` | INTEGER | Settimana ISO (1-52) |
| `year` | INTEGER | Anno |
| `ticket_medio` | NUMERIC | Ticket medio settimanale |
| `accept_pv` | NUMERIC | Accept PV % |
| `delta_ticket_pct` | NUMERIC | % variazione vs settimana precedente |
| `delta_accept_pct` | NUMERIC | % variazione vs settimana precedente |
| `alert_triggered` | BOOLEAN | Se ha generato alert |
| `created_at` | TIMESTAMPTZ | Timestamp creazione |

### 2. Nuova Tabella: `kpi_performance_reports`
Memorizza i questionari compilati dai CM sui cali di performance.

| Campo | Tipo | Descrizione |
|-------|------|-------------|
| `id` | UUID | Primary key |
| `clinic_id` | UUID | FK → clinics |
| `cm_id` | UUID | FK → profiles (CM) |
| `week_number` | INTEGER | Settimana del calo |
| `year` | INTEGER | Anno |
| `delta_ticket_pct` | NUMERIC | % calo ticket |
| `delta_accept_pct` | NUMERIC | % calo accept |
| `q1_main_cause` | TEXT | Causa principale selezionata |
| `q2_specific_moment` | TEXT | Momento specifico problematico |
| `q3_patient_objections` | TEXT | Obiezioni pazienti riscontrate |
| `q4_self_evaluation` | INTEGER | Autovalutazione 1-5 |
| `q5_support_needed` | TEXT | Tipo di supporto richiesto |
| `additional_notes` | TEXT | Note libere |
| `ai_summary` | TEXT | Sintesi AI per il tutor |
| `ai_suggestions` | TEXT[] | Suggerimenti AI actionable |
| `tutor_notified_at` | TIMESTAMPTZ | Quando il tutor è stato notificato |
| `tutor_action_taken` | TEXT | Azione presa dal tutor |
| `created_at` | TIMESTAMPTZ | Timestamp creazione |
| `submitted_at` | TIMESTAMPTZ | Quando il CM ha completato |

## Edge Functions

### 1. `process-weekly-kpi-import` (nuova)
Elabora l'import settimanale e genera gli alert.

**Logica:**
1. Calcola delta vs settimana precedente per ogni clinica
2. Identifica cliniche sotto soglia (Ticket < -5% OR Accept < -3%)
3. Crea record in `kpi_weekly_data`
4. Genera alert per CM, Tutor, AM delle cliniche interessate

### 2. `analyze-performance-report` (nuova)
Elabora il questionario del CM con AI.

**Logica:**
1. Riceve le risposte del CM
2. Usa AI per generare summary e suggerimenti
3. Notifica il tutor con report completo
4. Crea notifica in-app per il tutor

## Componenti Frontend

### 1. Pagina CM: Performance Alert
Quando il CM apre l'app e ha un alert attivo:
- **Banner rosso** in home con call to action
- **Modal questionario** con domande guidate:
  - Q1: "Quale ritieni sia stata la causa principale del calo?" (multiple choice)
    - Meno pazienti in prima visita
    - Difficoltà nella fase di proposta
    - Obiezioni sul prezzo
    - Problemi organizzativi interni
    - Altro (testo libero)
  - Q2: "In quale momento della visita hai riscontrato più difficoltà?" (multiple choice)
    - Accoglienza
    - Proposta del piano
    - Gestione obiezioni
    - Chiusura
  - Q3: "Quali obiezioni dei pazienti hai incontrato più spesso?" (testo)
  - Q4: "Come valuti la tua settimana su scala 1-5?" (slider)
  - Q5: "Di che tipo di supporto avresti bisogno?" (multiple choice)
    - Affiancamento durante le visite
    - Role play su casi specifici
    - Materiale formativo aggiuntivo
    - Confronto con colleghi
    - Altro

### 2. Dashboard Tutor: Alert Cliniche
Nuovo tab nella dashboard tutor:
- Lista cliniche con alert attivi
- Status questionario CM (pending/submitted)
- Report completo con AI summary
- Call to action: "Programma intervento"

### 3. Email Templates
- **Email CM**: Alert + Link al questionario
- **Email Tutor**: Notifica alert + Dashboard link
- **Email AM**: Report settimanale cliniche
- **Email Tutor (post-questionario)**: Report CM + Suggerimenti AI

## Struttura Questionario CM (Dettaglio)

Le domande sono progettate per:
1. **Identificare la causa** (Q1) → Fornisce al tutor il focus dell'intervento
2. **Localizzare il problema** (Q2) → Indica la fase del processo commerciale
3. **Raccogliere obiezioni reali** (Q3) → Materiale per role play mirati
4. **Auto-consapevolezza** (Q4) → Indicatore di mindset
5. **Orientare l'aiuto** (Q5) → Il CM indica cosa ritiene utile

## Integrazione AI

Quando il CM completa il questionario:

1. **Analisi delle risposte** → L'AI genera un summary di 2-3 frasi
2. **Pattern matching** → Confronta con risposte simili di altri CM
3. **Suggerimenti mirati** → 3 azioni concrete per il tutor:
   - Es: "Consigliato role play su gestione obiezioni prezzo"
   - Es: "Proporre affiancamento in clinica prossima settimana"
   - Es: "Condividere caso studio X dal materiale formativo"

## Flusso Temporale

| Giorno | Azione |
|--------|--------|
| **Lunedì** | Admin importa KPI settimanali |
| **Lunedì** | Sistema calcola delta e invia alert |
| **Lunedì-Mercoledì** | CM riceve alert e compila questionario |
| **Entro 48h** | Tutor riceve report con suggerimenti AI |
| **Settimana** | Tutor pianifica intervento (roleplay, call, affiancamento) |

## Soglie Alert (Configurabili)

| Metrica | Soglia Default | Severity |
|---------|----------------|----------|
| Ticket Medio | < -5% | Warning |
| Ticket Medio | < -10% | Critical |
| Accept PV | < -3% | Warning |
| Accept PV | < -7% | Critical |

## Privacy e Tono

- Il questionario è **privato** tra CM e Tutor
- L'AM vede solo dati aggregati (non le risposte)
- Il tono delle comunicazioni è **supportivo, non punitivo**
- Focus su "aiuto" non su "controllo"

## Impatto Atteso

1. **CM**: Maggiore consapevolezza delle proprie performance
2. **Tutor**: Interventi più mirati e tempestivi
3. **AM**: Visibilità real-time sulle criticità
4. **Sistema OKR**: Dati qualitativi per KR2/KR3

## Fasi di Implementazione

### Fase 1: Database + Backend
- Creare tabelle `kpi_weekly_data` e `kpi_performance_reports`
- Sviluppare Edge Function `process-weekly-kpi-import`
- Integrare con import esistente

### Fase 2: Frontend CM
- Componente Alert Banner
- Modal Questionario Performance
- Notifiche in-app

### Fase 3: Frontend Tutor
- Dashboard Alert Cliniche
- Visualizzazione Report CM
- Azioni di intervento

### Fase 4: AI + Email
- Edge Function `analyze-performance-report`
- Template email per tutti gli attori
- Push notifications

## Note Tecniche

- I dati settimanali si affiancano a quelli mensili (non li sostituiscono)
- L'import può rimanere lo stesso formato Excel, con una nuova opzione "Import Settimanale"
- Il sistema funziona anche senza AI (summary manuale come fallback)
- Le soglie sono modificabili da Admin senza deploy
