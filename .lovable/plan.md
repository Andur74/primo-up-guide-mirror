

## Correzione Logo Egoless Header

### Problema Identificato
Il logo `logo-egoless-sales.jpeg` nell'header non è visibile. Analizzando il codice, il problema è nella struttura CSS del container del logo:

```tsx
<Link to="/" className="flex items-center flex-shrink min-w-0 flex-1">
  <img src={logoEgolessSales} alt="Egoless for Sales" className="h-14 w-auto flex-shrink-0" />
</Link>
```

Il problema è che:
- `flex-shrink` + `min-w-0` + `flex-1` può comprimere eccessivamente l'elemento
- Su schermi stretti, il logo potrebbe venire "schiacciato" a 0 width

### Soluzione
Modificare le classi CSS del Link che contiene il logo per garantire la visibilità:

| Prima | Dopo |
|-------|------|
| `flex items-center flex-shrink min-w-0 flex-1` | `flex items-center justify-center flex-1` |

Inoltre, assicurarsi che l'immagine abbia una larghezza minima e massima adeguata:

| Prima | Dopo |
|-------|------|
| `h-14 w-auto flex-shrink-0` | `h-12 max-h-12 w-auto object-contain` |

---

### Dettagli Tecnici

**File da modificare:** `src/components/layout/MobileHeader.tsx`

**Modifica linea 149-151:**
```tsx
// DA:
<Link to="/" className="flex items-center flex-shrink min-w-0 flex-1">
  <img src={logoEgolessSales} alt="Egoless for Sales" className="h-14 w-auto flex-shrink-0" />
</Link>

// A:
<Link to="/" className="flex items-center justify-center flex-1 px-2">
  <img src={logoEgolessSales} alt="Egoless for Sales" className="h-12 max-h-12 w-auto object-contain" />
</Link>
```

Le modifiche:
1. **Rimosso** `flex-shrink min-w-0` che causava la compressione eccessiva
2. **Aggiunto** `justify-center` per centrare il logo
3. **Aggiunto** `px-2` per dare un minimo di padding laterale
4. **Ridotto** l'altezza da `h-14` a `h-12` per adattarsi meglio all'header
5. **Aggiunto** `object-contain` per mantenere le proporzioni corrette dell'immagine

