
# Piano: Ricerca Semantica nei PDF con Navigazione alla Pagina

## Obiettivo
Permettere agli utenti di cercare contenuti all'interno dei PDF caricati nella sezione Materiali, con l'AI che capisce il contesto della domanda e porta direttamente alla pagina esatta del PDF che contiene l'informazione.

---

## Come Funzionerà

```text
┌──────────────────────────────────────────────────────────────────┐
│                       FLUSSO UTENTE                              │
│                                                                  │
│  1. Utente apre la Ricerca AI (Cmd+K o icona lente)             │
│                                                                  │
│  2. Scrive: "Come gestisco un appuntamento urgente?"            │
│                                                                  │
│  3. L'AI risponde con:                                          │
│     - Spiegazione testuale                                      │
│     - Link "Manuale Operativo, pagina 23"                       │
│                                                                  │
│  4. Click sul link → Si apre il PDF viewer                      │
│     direttamente a pagina 23                                    │
└──────────────────────────────────────────────────────────────────┘
```

---

## Architettura Tecnica

```text
                   UPLOAD PDF                    RICERCA
                       │                            │
                       ▼                            ▼
┌─────────────────────────────────┐    ┌─────────────────────────┐
│     Admin carica PDF tema       │    │   Utente fa domanda     │
│   (EgolessThemesTab.tsx)        │    │   (GlobalSearch)        │
└────────────────┬────────────────┘    └────────────┬────────────┘
                 │                                  │
                 ▼                                  ▼
┌─────────────────────────────────┐    ┌─────────────────────────┐
│   Edge Function: process-pdf   │    │  Edge Function:         │
│   - Estrae testo pagina per    │    │  ai-search (aggiornata) │
│     pagina con pdf.js          │    │  - Include chunks PDF   │
│   - Salva in pdf_chunks        │    │    nel contesto AI      │
└────────────────┬────────────────┘    └────────────┬────────────┘
                 │                                  │
                 ▼                                  ▼
┌─────────────────────────────────┐    ┌─────────────────────────┐
│   Tabella: pdf_chunks          │    │   Risposta con link:    │
│   - theme_id (FK)              │    │   [LINK:pdf:id:pagina]  │
│   - page_number                │    │                         │
│   - text_content               │    └────────────┬────────────┘
└─────────────────────────────────┘                 │
                                                    ▼
                                    ┌─────────────────────────────┐
                                    │   PDF Viewer Component      │
                                    │   - react-pdf o iframe      │
                                    │   - Naviga a pagina X       │
                                    └─────────────────────────────┘
```

---

## Fase 1: Database - Tabella per Contenuto PDF Indicizzato

### 1.1 Nuova tabella `pdf_chunks`

| Colonna | Tipo | Descrizione |
|---------|------|-------------|
| `id` | UUID | Primary key |
| `theme_id` | UUID | FK a egoless_monthly_themes |
| `pdf_path` | TEXT | Path del PDF nello storage |
| `page_number` | INTEGER | Numero pagina (1-indexed) |
| `text_content` | TEXT | Testo estratto dalla pagina |
| `created_at` | TIMESTAMPTZ | Timestamp creazione |

**RLS**: Lettura per utenti autenticati, scrittura solo per service role (edge function).

---

## Fase 2: Edge Function - Processamento PDF

### 2.1 Nuova funzione `process-pdf`

Questa edge function:
1. Riceve il path del PDF caricato
2. Scarica il PDF dallo storage
3. Usa pdf-parse (compatibile Deno) per estrarre il testo pagina per pagina
4. Salva ogni pagina come record in `pdf_chunks`
5. Ritorna il conteggio delle pagine processate

```text
Input:  { theme_id: "uuid", pdf_path: "themes/xxx.pdf" }
Output: { success: true, pages_processed: 45 }
```

### 2.2 Trigger automatico all'upload

Quando l'admin salva un tema con PDF, il frontend chiama `process-pdf` per indicizzare il contenuto.

---

## Fase 3: Aggiornamento AI Search

### 3.1 Modifica `ai-search/index.ts`

Aggiungere query ai `pdf_chunks`:
- Cercare nei chunks il testo rilevante
- Includere nel contesto AI i contenuti trovati con riferimento a pagina
- Aggiungere nuovo tipo di link: `[LINK:pdf:theme_id:page_number]`

### 3.2 Nuovo formato risposta

```typescript
interface PdfLink {
  type: "pdf";
  theme_id: string;
  page: number;
  title: string; // "Manuale Febbraio, pagina 23"
}
```

---

## Fase 4: PDF Viewer Component

### 4.1 Nuovo componente `PdfViewer.tsx`

Componente modale che:
- Accetta URL del PDF e numero di pagina
- Usa `react-pdf` per rendering
- Naviga automaticamente alla pagina specificata
- Include controlli: pagina precedente/successiva, zoom, download

```text
┌────────────────────────────────────────────┐
│  ◄  ►   Pagina 23 di 45     [-] [+]   ⬇️  │
├────────────────────────────────────────────┤
│                                            │
│         [Contenuto PDF pagina 23]          │
│                                            │
│                                            │
└────────────────────────────────────────────┘
```

### 4.2 Integrazione con GlobalSearch

Aggiungere caso `pdf` nel `handleLinkClick`:
- Apre il PdfViewer in modale
- Passa URL e pagina target

---

## Fase 5: Integrazione Admin

### 5.1 Modifica `EgolessThemesTab.tsx`

Dopo upload PDF:
1. Chiamare `process-pdf` edge function
2. Mostrare stato indicizzazione (loading, success, error)
3. Mostrare badge "Ricerca AI attiva" se indicizzato

### 5.2 UI Feedback

```text
┌─────────────────────────────────────────┐
│ Allegato PDF                            │
│ [manuale-febbraio.pdf]           [✓]   │
│ ✅ 45 pagine indicizzate per AI search │
└─────────────────────────────────────────┘
```

---

## Dipendenze da Installare

| Pacchetto | Versione | Scopo |
|-----------|----------|-------|
| `react-pdf` | ^7.x | Rendering PDF nel browser |
| `pdfjs-dist` | ^4.x | Worker per react-pdf |

---

## File da Creare/Modificare

| File | Azione | Descrizione |
|------|--------|-------------|
| **Migrazione SQL** | Creare | Tabella `pdf_chunks` con RLS |
| `supabase/functions/process-pdf/index.ts` | Creare | Estrazione testo PDF |
| `supabase/functions/ai-search/index.ts` | Modificare | Includere chunks nel contesto AI |
| `src/components/pdf/PdfViewer.tsx` | Creare | Viewer PDF con navigazione pagina |
| `src/components/search/GlobalSearch.tsx` | Modificare | Gestire link tipo "pdf" |
| `src/components/admin/egoless/EgolessThemesTab.tsx` | Modificare | Trigger indicizzazione + feedback |

---

## Considerazioni e Limiti

1. **Tempo di processamento**: PDF grandi (100+ pagine) potrebbero richiedere 30-60 secondi
2. **Qualità OCR**: PDF scansionati (immagini) potrebbero non essere estratti correttamente - per ora supportiamo solo PDF con testo nativo
3. **Storage**: I chunks occupano spazio nel database - circa 1-5KB per pagina
4. **Costo AI**: Ogni ricerca include i chunks rilevanti nel contesto, aumentando leggermente i token utilizzati

---

## Estensioni Future

- **OCR per PDF scansionati**: Integrazione con servizi OCR per estrarre testo da immagini
- **Evidenziazione testo**: Nella pagina PDF, evidenziare il passaggio trovato
- **Preview inline**: Mostrare snippet del testo nella risposta AI prima di aprire il PDF
