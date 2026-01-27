

# Piano: Cornici Blocchi Tematici e Rinominazione

## Obiettivo
Migliorare la leggibilità della home page aggiungendo cornici visive ai blocchi tematici, rinominando le sezioni e correggendo la sovrapposizione del pulsante "Gioca".

## Modifiche Richieste

### 1. Cornici per i Blocchi Tematici

Ogni blocco tematico sarà racchiuso in un contenitore con:
- Bordo leggero ma evidente (`border border-border/60`)
- Sfondo leggermente differenziato (`bg-card/30`)
- Padding interno uniforme
- Angoli arrotondati (`rounded-xl`)

```text
┌──────────────────────────────────────────┐
│  📊 PERFORMANCE                          │
│  ┌────────────────────────────────────┐  │
│  │ Company KPI                        │  │
│  ├────────────────────────────────────┤  │
│  │ Group KPI                          │  │
│  ├────────────────────────────────────┤  │
│  │ Clinica | Gruppo                   │  │
│  └────────────────────────────────────┘  │
└──────────────────────────────────────────┘
```

### 2. Rinominazione Blocchi

| Blocco Attuale | Nuovo Nome |
|----------------|------------|
| Gamification | **Egoless Games** |
| Simulatore AI | **Egoless Training** |

Alternative considerate per il simulatore:
- "Egoless Training" (allenamento guidato)
- "AI Coach" (coaching intelligente)
- "Egoless Gym" (palestra virtuale)

**Scelta consigliata:** "Egoless Training" - comunica l'idea di allenamento/formazione pratica.

### 3. Correzione Pulsante "Gioca"

Il pulsante si sovrappone all'icona Info (ⓘ) perché:
- Il pulsante ha `h-9 px-3` (altezza e padding)
- L'icona Info è posizionata con `ml-auto` nella stessa riga

**Soluzione:**
- Ridurre dimensioni pulsante: `h-8 px-2.5` invece di `h-9 px-3`
- Ridurre leggermente il font delle icone interne
- Aggiungere gap tra Info icon e pulsante

### 4. Blocco Live Activity

**Verifica completata:** Il blocco non è visibile perché:
- Attualmente c'è solo 1 attività con visibilità "company" negli ultimi 7 giorni
- Il componente `LiveActivityFeed` nasconde il blocco quando ci sono meno di 3 attività (comportamento corretto)

Quando ci saranno 3+ attività, il blocco apparirà automaticamente.

## Dettagli Implementazione

### File: `src/pages/EgolessHome.tsx`

**Modifiche al blocco Performance (linee 114-213):**
- Avvolgere in contenitore con cornice
- Classe: `border border-border/60 rounded-xl p-3 bg-card/30`

**Modifiche al blocco Gamification (linee 218-232):**
- Rinominare da "Gamification" a "Egoless Games"
- Avvolgere in contenitore con cornice
- Stessa classe del blocco Performance

### File: `src/components/home/SimulatorBanner.tsx`

**Modifiche al titolo (linea 56-58):**
```tsx
// Da:
<h3 className="text-sm font-bold text-white">
  Simulatore AI
</h3>

// A:
<h3 className="text-sm font-bold text-white">
  Egoless Training
</h3>
```

**Modifiche al pulsante (linee 101-111):**
```tsx
// Da:
<Button 
  asChild 
  size="sm"
  className="bg-white text-purple-700 hover:bg-white/90 font-semibold shadow-lg h-9 px-3"
>
  <Link to="/simulator" className="flex items-center gap-1.5">
    {hasContest ? <Gift className="w-3.5 h-3.5" /> : <Sparkles className="w-3.5 h-3.5" />}
    Gioca
    <ArrowRight className="w-3.5 h-3.5" />
  </Link>
</Button>

// A:
<Button 
  asChild 
  size="sm"
  className="bg-white text-purple-700 hover:bg-white/90 font-semibold shadow-lg h-8 px-2"
>
  <Link to="/simulator" className="flex items-center gap-1">
    {hasContest ? <Gift className="w-3 h-3" /> : <Sparkles className="w-3 h-3" />}
    <span className="text-xs">Gioca</span>
  </Link>
</Button>
```

**Nota:** Rimuovo anche la freccia ArrowRight per guadagnare spazio.

### File: `src/components/home/LiveActivityFeed.tsx`

Nessuna modifica necessaria - il comportamento è corretto. Il blocco apparirà quando ci saranno almeno 3 attività company.

## Riepilogo File da Modificare

| File | Modifiche |
|------|-----------|
| `src/pages/EgolessHome.tsx` | Cornici blocchi + rinomina "Egoless Games" |
| `src/components/home/SimulatorBanner.tsx` | Rinomina "Egoless Training" + riduce pulsante |

## Risultato Atteso

- Blocchi tematici chiaramente delimitati da cornici leggere
- Sezione giochi rinominata "Egoless Games"
- Simulatore rinominato "Egoless Training"
- Pulsante "Gioca" più compatto, senza sovrapposizione
- Blocco Live Activity correttamente nascosto (apparirà con 3+ attività)

