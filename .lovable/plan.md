
# Piano: Riorganizzazione Feed EgolessHome

## Obiettivo
Ristrutturare la home page in blocchi tematici ben definiti per una lettura più pulita e ordinata, mantenendo in evidenza le informazioni chiave.

## Struttura Proposta

```text
┌─────────────────────────────────────────────────────┐
│  📖 STORIES                                         │
├─────────────────────────────────────────────────────┤
│  🎯 HEADER + BANNER PROGRAMMA                       │
│  (Saluto + EGOLESS 2026 + giorni rimanenti)         │
├─────────────────────────────────────────────────────┤
│  📚 BLOCCO TEMA DEL MESE (compatto)                 │
│  (Altezza ridotta, solo titolo + CTA)               │
├─────────────────────────────────────────────────────┤
│  📊 BLOCCO PERFORMANCE                              │
│  ┌─────────────────────────────────────────────────┐│
│  │ Performance Aziendale (compact)                 ││
│  ├─────────────────────────────────────────────────┤│
│  │ Performance Gruppo (compact) [se CM]            ││
│  ├─────────────────────────────────────────────────┤│
│  │ Pos. Clinica | Pos. Gruppo  [grid 2 col]        ││
│  └─────────────────────────────────────────────────┘│
├─────────────────────────────────────────────────────┤
│  🎮 BLOCCO GAMIFICATION                             │
│  ┌─────────────────────────────────────────────────┐│
│  │ Wallet Widget (ridisegnato):                    ││
│  │ - Bilancio punti (quiz + simulator)             ││
│  │ - Progress verso Egoless Master                 ││
│  │ - CTA: "Accumula punti con Quiz e Simulator!"   ││
│  ├─────────────────────────────────────────────────┤│
│  │ Daily Streak Badge (inline con wallet)          ││
│  ├─────────────────────────────────────────────────┤│
│  │ Quiz Card (compact)                             ││
│  ├─────────────────────────────────────────────────┤│
│  │ Simulator Banner (compact)                      ││
│  └─────────────────────────────────────────────────┘│
├─────────────────────────────────────────────────────┤
│  🔔 NOTIFICHE (collapsible)                         │
│  (Push + Install banners - compatti)                │
├─────────────────────────────────────────────────────┤
│  ⚡ ATTIVITÀ LIVE (adattabile)                      │
│  (Altezza dinamica basata su numero attività)       │
├─────────────────────────────────────────────────────┤
│  📢 ANNUNCI (feed posts)                            │
└─────────────────────────────────────────────────────┘
```

## Modifiche Dettagliate

### 1. Nuovo Ordine dei Blocchi in `EgolessHome.tsx`

**Prima:**
1. Stories
2. Header + Program Banner
3. WalletWidget
4. DailyStreakBadge
5. SimulatorBanner
6. EnhancedQuizCard
7. CompanyKpiBanner
8. GroupKpiBanner
9. Push/Install Banners
10. Quick Stats (Clinic/Group cards)
11. Current Theme Card
12. LiveActivityFeed
13. EgolessAnnouncements

**Dopo:**
1. Stories
2. Header + Program Banner
3. **BLOCCO TEMA DEL MESE** (compatto)
4. **BLOCCO PERFORMANCE** (Company KPI → Group KPI → Quick Stats grid)
5. **BLOCCO GAMIFICATION** (Wallet + Streak + Quiz + Simulator)
6. Push/Install Banners (compatti)
7. LiveActivityFeed (altezza adattabile)
8. EgolessAnnouncements

### 2. Tema del Mese - Versione Compatta

Ridurre l'altezza del banner attuale:
- Rimuovere descrizione (mostrare solo titolo)
- Ridurre padding verticale
- Mantiene gradiente ma più sottile
- Altezza target: ~80px invece di ~130px

### 3. Blocco Performance

Raggruppare visivamente con una sezione titolata:
- Etichetta "Performance" con icona
- CompanyKpiBanner (già compact)
- GroupKpiBanner (già compact) - solo per CM con gruppo
- Grid 2 colonne: Clinica + Gruppo (già esistente, spostare qui)

### 4. Blocco Gamification - Punti da Quiz E Simulator

**Modifiche al sistema punti:**

Attualmente:
- Quiz: 10 punti per risposta corretta (max 100 per quiz)
- Simulator: Solo guadagni monetari (€), non contribuiscono allo status

**Proposta di modifica:**
- Quiz: **5 punti** per risposta corretta (max 50 per quiz)
- Simulator OK: **15 punti** per ogni simulazione superata

**Nuove soglie (ribilanciate):**
| Status | Punti Richiesti (prima) | Punti Richiesti (dopo) |
|--------|-------------------------|------------------------|
| Junior | 0 | 0 |
| Rising | 100 | 150 |
| Pro | 250 | 400 |
| Master | 400 | 700 |

**Motivazione:** Con 5 mesi di programma e quiz settimanali (20 quiz), più simulazioni contest, un utente attivo può raggiungere Master accumulando punti da entrambe le fonti senza arrivarci troppo rapidamente.

**Modifiche al codice:**
- `useUserWalletSummary.ts`: Includere punti simulator nel calcolo status
- `useQuiz.ts`: Ridurre `points` per domanda da 10 a 5
- `simulator-chat/index.ts`: Aggiungere logica per assegnare punti (non solo €)
- Nuova tabella/colonna: `egoless_user_simulator_points` o aggiunta a `egoless_user_quiz_stats`

### 5. WalletWidget Ridisegnato

- Messaggistica motivazionale: "Diventa Egoless Master! Accumula punti con Quiz e Simulator AI"
- Mostrare punti da entrambe le fonti
- Progress bar unificata
- Daily Streak inline (non separato)

### 6. Simulator Banner - Versione Compatta

- Ridurre altezza rimuovendo la sezione premi inline
- Mantenere premi in un tooltip/popover
- Altezza target: ~100px invece di ~200px

### 7. LiveActivityFeed - Altezza Adattabile

- Se 0-2 attività: nascondere completamente
- Se 3-5 attività: altezza minima (~120px)
- Se 6+ attività: altezza standard (~180px)
- Rimuovere ScrollArea fissa, usare altezza dinamica

## File da Modificare

| File | Modifiche |
|------|-----------|
| `src/pages/EgolessHome.tsx` | Riordinare blocchi, aggiungere sezioni tematiche |
| `src/components/home/WalletWidget.tsx` | Ridisegnare con messaggistica gamification, integrare streak |
| `src/components/home/SimulatorBanner.tsx` | Versione compatta con premi in tooltip |
| `src/components/home/LiveActivityFeed.tsx` | Altezza adattabile dinamicamente |
| `src/hooks/useUserWalletSummary.ts` | Aggiungere punti simulator al calcolo status |
| `supabase/functions/simulator-chat/index.ts` | Assegnare punti oltre a € per simulazioni OK |

## Migrazione Database (se punti simulator)

Aggiungere colonna `simulator_points` alla tabella `egoless_user_quiz_stats` oppure creare nuova tabella per tracciare punti unificati. Questa modifica richiede:

1. Migration SQL per aggiungere colonna
2. RPC function per incrementare punti simulator
3. Trigger o update nella edge function

## Risultato Atteso

- Home page organizzata in 4 blocchi tematici chiari: Tema, Performance, Gamification, Attività
- Lettura più pulita e meno disordinata
- Punti accumulabili da Quiz E Simulator
- Progressione verso Egoless Master ribilanciata per durare l'intero programma
- Blocchi compatti che riducono lo scroll verticale
