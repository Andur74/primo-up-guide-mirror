
# Piano: Rimozione Completa della Ricerca AI

## Obiettivo
Eliminare completamente la funzionalità di ricerca AI dall'applicazione per alleggerire l'infrastruttura e rimuovere codice non più necessario.

## Componenti da Rimuovere

### 1. File da Eliminare

| File | Descrizione |
|------|-------------|
| `src/components/search/GlobalSearch.tsx` | Componente principale ricerca AI |
| `src/hooks/useGlobalSearch.ts` | Hook legacy (già inutilizzato) |
| `supabase/functions/ai-search/index.ts` | Edge function ricerca semantica |
| `supabase/functions/process-pdf/index.ts` | Edge function indicizzazione PDF |

### 2. File da Modificare

**`src/pages/Materials.tsx`**
- Rimuovere import di `GlobalSearchTrigger`
- Rimuovere il pulsante "Cerca con AI" dall'header

**`src/components/admin/CoursesManager.tsx`**
- Rimuovere la funzione `handleReindexPdf`
- Rimuovere il pulsante di re-indicizzazione PDF (🔄)
- Rimuovere la logica di indicizzazione automatica al caricamento corsi
- Rimuovere i toast relativi all'indicizzazione AI

**`src/components/admin/egoless/EgolessThemesTab.tsx`**
- Rimuovere la funzione `indexPdf`
- Rimuovere gli stati `isIndexing` e `indexingResult`
- Rimuovere il dialog di indicizzazione PDF
- Rimuovere i pulsanti di indicizzazione

### 3. Componenti da Mantenere

**`src/components/pdf/PdfViewer.tsx`**
- Manteniamo il visualizzatore PDF perché è utile per aprire i materiali formativi indipendentemente dalla ricerca AI

### 4. Tabelle Database

Le tabelle `pdf_chunks` e `course_pdf_chunks` rimarranno nel database ma non verranno più utilizzate. Possono essere eliminate in un secondo momento se necessario.

## Sequenza di Implementazione

1. Eliminare `src/hooks/useGlobalSearch.ts`
2. Eliminare `src/components/search/GlobalSearch.tsx`
3. Modificare `src/pages/Materials.tsx` (rimuovere import e uso)
4. Modificare `src/components/admin/CoursesManager.tsx` (rimuovere indicizzazione)
5. Modificare `src/components/admin/egoless/EgolessThemesTab.tsx` (rimuovere indicizzazione)
6. Eliminare `supabase/functions/ai-search/index.ts`
7. Eliminare `supabase/functions/process-pdf/index.ts`

## Risultato Atteso

- Nessun pulsante "Cerca con AI" nella pagina Materiali
- Nessuna funzionalità di indicizzazione PDF nel pannello admin
- Riduzione del carico sull'infrastruttura (nessuna chiamata al gateway AI)
- Codice più leggero e manutenibile
