

# Piano: Configurazione e Comunicazione Premi Contest (Top 3)

## Obiettivo
Permettere agli admin di definire e comunicare i premi per le prime 3 posizioni (1°, 2°, 3° classificato) sia per i **Contest Simulator** che per i **Contest Quiz mensili**. I banner già presenti mostreranno automaticamente le informazioni sui premi quando un contest è attivo.

---

## Panoramica della Soluzione

```text
┌─────────────────────────────────────────────────────────────────┐
│                      ADMIN PANEL                                │
│  ┌───────────────────┐    ┌───────────────────────────────────┐ │
│  │ Contest Simulator │    │ Quiz (mensile/settimanale)        │ │
│  │ • Premio 1° posto │    │ • Premio 1° classifica mensile    │ │
│  │ • Premio 2° posto │    │ • Premio 2° posto                 │ │
│  │ • Premio 3° posto │    │ • Premio 3° posto                 │ │
│  └─────────┬─────────┘    └─────────────────┬─────────────────┘ │
└────────────┼────────────────────────────────┼───────────────────┘
             │                                │
             ▼                                ▼
┌─────────────────────────────────────────────────────────────────┐
│                     BANNER DINAMICI                             │
│  ┌───────────────────┐    ┌───────────────────────────────────┐ │
│  │ SimulatorBanner   │    │ EnhancedQuizCard                  │ │
│  │ "🥇 €100 Amazon"  │    │ "🥇 Premio del mese!"             │ │
│  │ "🥈 €50 Amazon"   │    │                                   │ │
│  │ "🥉 €25 Amazon"   │    │                                   │ │
│  └───────────────────┘    └───────────────────────────────────┘ │
└─────────────────────────────────────────────────────────────────┘
```

---

## Fase 1: Schema Database

### 1.1 Aggiungere colonne premi a `egoless_simulator_contests`

Nuove colonne per memorizzare i premi per le prime 3 posizioni:

| Colonna | Tipo | Default | Descrizione |
|---------|------|---------|-------------|
| `prize_1st` | TEXT | NULL | Descrizione premio 1° classificato (es. "€100 Buono Amazon") |
| `prize_2nd` | TEXT | NULL | Descrizione premio 2° classificato |
| `prize_3rd` | TEXT | NULL | Descrizione premio 3° classificato |

### 1.2 Creare tabella `egoless_quiz_monthly_prizes`

Per i quiz mensili, i premi sono associati a mese/anno piuttosto che a un singolo quiz:

| Colonna | Tipo | Default | Descrizione |
|---------|------|---------|-------------|
| `id` | UUID | gen_random_uuid() | Primary key |
| `month_number` | INTEGER | NOT NULL | Mese (1-12) |
| `year` | INTEGER | 2026 | Anno |
| `prize_1st` | TEXT | NULL | Premio 1° classificato mensile |
| `prize_2nd` | TEXT | NULL | Premio 2° classificato |
| `prize_3rd` | TEXT | NULL | Premio 3° classificato |
| `is_active` | BOOLEAN | true | Se mostrare i premi |
| `created_at` | TIMESTAMPTZ | now() | |
| `updated_at` | TIMESTAMPTZ | now() | |

Vincolo UNIQUE su `(month_number, year)`.

---

## Fase 2: Admin UI - Contest Simulator

### 2.1 Form di creazione/modifica contest

Nel file `src/components/admin/egoless/EgolessSimulatorTab.tsx`:

- Aggiungere 3 campi di input nella sezione "Nuovo Contest":
  - **Premio 1° classificato** (input text, placeholder: "Es. €100 Buono Amazon")
  - **Premio 2° classificato** (input text)
  - **Premio 3° classificato** (input text)

- Posizionamento: sotto i campi esistenti (reward_amount, max_attempts)

### 2.2 Visualizzazione nel Contest Attivo

Nella card "Contest Attivo" già presente, aggiungere una sezione "Premi" che mostra:
- 🥇 Premio 1° posto
- 🥈 Premio 2° posto  
- 🥉 Premio 3° posto

---

## Fase 3: Admin UI - Quiz Mensili

### 3.1 Nuova sezione "Premi Mensili" in EgolessQuizTab

Aggiungere una card o una tab secondaria per configurare i premi per ogni mese:

- Selettore mese/anno
- 3 campi input per i premi (1°, 2°, 3°)
- Pulsante "Salva Premi Mese"

### 3.2 Hook per gestione premi quiz

Creare funzioni in `useQuiz.ts`:
- `useMonthlyQuizPrizes(month, year)` - legge i premi del mese
- `useUpsertMonthlyQuizPrizes()` - salva/aggiorna i premi

---

## Fase 4: Banner Dinamici - Comunicazione ai CM

### 4.1 SimulatorBanner

Modificare `src/components/home/SimulatorBanner.tsx`:

- Recuperare i premi dal contest attivo (`activeContest.prize_1st`, etc.)
- Se i premi sono configurati, mostrare una sezione compatta:

```text
┌─────────────────────────────┐
│ 🏆 PREMI IN PALIO           │
│ 🥇 €100 Amazon              │
│ 🥈 €50 Amazon               │
│ 🥉 €25 Amazon               │
└─────────────────────────────┘
```

- Se nessun premio configurato, non mostrare la sezione premi

### 4.2 EnhancedQuizCard / QuizCard

Modificare `src/components/quiz/EnhancedQuizCard.tsx`:

- Recuperare i premi del mese corrente
- Se configurati, mostrare un badge o tooltip: "🏆 In palio questo mese!"
- Click sul badge mostra i dettagli dei premi

### 4.3 ContestBanner (opzionale)

Se usato per video contest, aggiungere supporto simile.

---

## Fase 5: Aggiornamento Types e Hook

### 5.1 Aggiornare `SimulatorContest` interface

```typescript
export interface SimulatorContest {
  // ... campi esistenti
  prize_1st: string | null;
  prize_2nd: string | null;
  prize_3rd: string | null;
}
```

### 5.2 Aggiornare form state e mutazioni

Aggiornare `newContest` state per includere i nuovi campi premi.

---

## Riepilogo File da Modificare

| File | Modifiche |
|------|-----------|
| **Database Migration** | Aggiunta colonne premi a `egoless_simulator_contests` + nuova tabella `egoless_quiz_monthly_prizes` |
| `src/hooks/useSimulator.ts` | Aggiornare interface e includere nuovi campi |
| `src/hooks/useQuiz.ts` | Aggiungere hook per premi mensili |
| `src/components/admin/egoless/EgolessSimulatorTab.tsx` | Form premi + visualizzazione |
| `src/components/admin/egoless/EgolessQuizTab.tsx` | Sezione premi mensili |
| `src/components/home/SimulatorBanner.tsx` | Mostrare premi contest attivo |
| `src/components/quiz/EnhancedQuizCard.tsx` | Badge/info premi mensili |

---

## Note Tecniche

- **RLS**: Le tabelle premi saranno leggibili da tutti gli utenti autenticati (per visualizzare i banner), ma modificabili solo dagli admin
- **Campi opzionali**: Tutti i campi premio sono nullable - se non configurati, i banner non mostrano la sezione premi
- **UX**: I premi vengono mostrati solo quando il contest è attivo, creando urgenza e incentivo alla partecipazione

