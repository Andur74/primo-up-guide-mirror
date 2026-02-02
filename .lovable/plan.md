
# Piano di Miglioramento del Report Tutor per OKR

## Problema Identificato

Il report tutor attuale è **parzialmente strutturato** per i KR. Il campo `quality` viene usato per KR2, ma:
- È troppo generico (3 valori)
- I campi testuali (errori comuni, problematiche) non sono sfruttabili per analytics
- Manca la correlazione con il tema del mese e l'engagement dei partecipanti
- Le pre-survey non contribuiscono al calcolo KR

## Soluzione Proposta

### 1. Arricchire il Report Tutor con Campi Strutturati

Aggiungere nuovi campi numerici (scala 1-5) per catturare dati quantitativi:

| Nuovo Campo | Descrizione | Uso KR |
|-------------|-------------|--------|
| `theme_coverage` | Quanto il tema del mese è stato trattato (1-5) | KR2/KR3 |
| `participant_engagement` | Livello di coinvolgimento attivo (1-5) | KR2 |
| `method_adherence` | Aderenza al metodo Egoless (1-5) | KR3 |
| `improvement_vs_previous` | Miglioramento rispetto al mese scorso (1-5) | KR4 |

### 2. Integrare le Pre-Survey nel KR

Usare i dati delle `roleplay_pre_surveys` per:
- Calcolare un **Survey Completion Rate** (quanti compilano vs invitati)
- Usare `theme_understanding` e `motivation_level` medi come baseline

### 3. Formula KR2 Migliorata

```text
ATTUALE:
Quality Rate = sessioni "effective" / totale sessioni

PROPOSTA:
Quality Score = (
  theme_coverage × 0.25 +
  participant_engagement × 0.25 +
  method_adherence × 0.25 +
  quality (effective=5, ok=3, not_effective=1) × 0.25
) / 5 × 100%
```

### 4. Formula KR3 Migliorata (Indice Allenamento)

```text
ATTUALE:
IA Score = (Participation + Quality + Report) / 3

PROPOSTA:
IA Score = (
  Participation Rate × 0.20 +
  Survey Completion Rate × 0.10 +
  Quality Score × 0.35 +
  Method Adherence × 0.25 +
  Report Submission × 0.10
)
```

## Modifiche Tecniche

### Database Migration

```sql
ALTER TABLE public.egoless_tutor_reports
ADD COLUMN theme_coverage INTEGER CHECK (theme_coverage BETWEEN 1 AND 5),
ADD COLUMN participant_engagement INTEGER CHECK (participant_engagement BETWEEN 1 AND 5),
ADD COLUMN method_adherence INTEGER CHECK (method_adherence BETWEEN 1 AND 5),
ADD COLUMN improvement_vs_previous INTEGER CHECK (improvement_vs_previous BETWEEN 1 AND 5);
```

### Update Form Tutor (TutorReportsTab.tsx)

Aggiungere 4 nuovi slider/rating nel form:
- Copertura Tema (1-5 stelle)
- Engagement Partecipanti (1-5 stelle)
- Aderenza al Metodo (1-5 stelle)
- Miglioramento vs mese precedente (1-5 stelle)

### Update Edge Function (generate-monthly-okr-report)

Modificare il calcolo di:
1. **Quality Rate** → **Quality Score** (media pesata dei nuovi campi)
2. **IA Score** → Includere survey completion rate e method adherence
3. Aggiungere nuove metriche nel report JSON

### Update UI Admin (OkrReportCard, OkrGroupDetailTable)

- Mostrare i nuovi breakdown delle metriche
- Aggiungere trend di improvement_vs_previous per gruppo

## Impatto Strategico

| KR | Attuale | Dopo Implementazione |
|----|---------|---------------------|
| KR2 | Binario (efficace/non efficace) | Score numerico 0-100 con breakdown |
| KR3 | Solo presence + quality | Include method adherence + survey engagement |
| KR4 | Basato su ticket delta | + improvement_vs_previous dal tutor |

## Timeline Raccomandata

1. **Fase 1 (Priorità)**: Aggiungere i 4 campi numerici al DB e form tutor
2. **Fase 2**: Aggiornare edge function con nuove formule
3. **Fase 3**: Migliorare dashboard admin con nuovi breakdown

## Note per Admin

Questa modifica:
- Non rompe i report esistenti (campi nullable)
- I tutor vedranno un form leggermente più lungo ma molto più strutturato
- I dati testuali rimangono per note qualitative
- Consente analisi trend più precise per la strategia OKR
