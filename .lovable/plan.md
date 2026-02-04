
# Piano: Distribuzione 13 Gruppi con 13 Cliniche Tutor

## Dati Confermati

| Parametro | Valore |
|-----------|--------|
| Cliniche totali | 136 |
| Gruppi target | 13 |
| Tutor registrati | 11 (CHIVASSO, CONCESIO, MONTANO, NOVARA, PESARO, PIACENZA, PRATO, PUTIGNANO, RMCOLLATINA, TORTOLI, VICENZACD) |
| Futuri tutor | 2 (MONCALIERI, TOVERCELLI) |
| **Cliniche vincolate** | **13** |

## Distribuzione Target

```text
136 cliniche ÷ 13 gruppi = ~10.5 cliniche/gruppo

DISTRIBUZIONE BILANCIATA:
- 7 gruppi × 10 cliniche = 70
- 6 gruppi × 11 cliniche = 66
- Totale: 136 ✓
```

Ogni gruppo avrà esattamente 1 clinica tutor (attuale o futura).

## Algoritmo di Distribuzione

```text
STEP 1: Identificare le 13 cliniche vincolate
        - 11 cliniche dei tutor attuali (query user_roles + user_clinic_associations)
        - 2 cliniche future tutor: MONCALIERI, TOVERCELLI
        ↓
STEP 2: Assegnare 1 clinica vincolata a ciascuno dei 13 gruppi
        ↓
STEP 3: Mescolare casualmente le restanti 123 cliniche
        ↓
STEP 4: Distribuire bilanciando le dimensioni:
        - Ogni iterazione aggiunge la clinica al gruppo più piccolo
        ↓
STEP 5: Shuffle finale dell'ordine dei gruppi
```

## Modifiche al File `EgolessGroupsTab.tsx`

### 1. Nuova Query per Cliniche Tutor

Aggiungere una query che recupera gli ID delle cliniche associate ai tutor attuali:

```typescript
const { data: tutorClinicIds } = useQuery({
  queryKey: ['tutor-clinic-ids'],
  queryFn: async () => {
    // Get all users with tutor role
    const { data: tutorRoles } = await supabase
      .from('user_roles')
      .select('user_id')
      .eq('role', 'tutor');
    
    if (!tutorRoles?.length) return [];
    
    // Get their primary clinic associations
    const { data: associations } = await supabase
      .from('user_clinic_associations')
      .select('clinic_id')
      .in('user_id', tutorRoles.map(r => r.user_id));
    
    return associations?.map(a => a.clinic_id) || [];
  }
});
```

### 2. Funzione `handleGenerateGroups` Aggiornata

```typescript
const handleGenerateGroups = () => {
  const NUM_GROUPS = 13;
  
  // Future tutor clinic names (hardcoded)
  const futureTutorClinicNames = ['MONCALIERI', 'TOVERCELLI'];
  
  // Build set of all restricted clinic IDs
  const restrictedClinicIds = new Set<string>(tutorClinicIds || []);
  
  // Add future tutor clinics by name match
  clinics.forEach(c => {
    if (futureTutorClinicNames.some(name => 
      c.clinic.toUpperCase() === name.toUpperCase()
    )) {
      restrictedClinicIds.add(c.id);
    }
  });
  
  // Separate clinics
  const tutorClinics = clinics.filter(c => restrictedClinicIds.has(c.id));
  const otherClinics = clinics.filter(c => !restrictedClinicIds.has(c.id));
  
  // Shuffle both arrays
  const shuffledTutor = shuffleArray([...tutorClinics]);
  const shuffledOther = shuffleArray([...otherClinics]);
  
  // Initialize 13 empty groups
  const groups: typeof clinics[] = Array.from(
    { length: NUM_GROUPS }, 
    () => []
  );
  
  // Assign 1 tutor clinic to each group
  shuffledTutor.forEach((clinic, idx) => {
    groups[idx].push(clinic);
  });
  
  // Distribute remaining clinics to smallest group
  shuffledOther.forEach(clinic => {
    const smallestIdx = groups.reduce((minIdx, g, i) => 
      g.length < groups[minIdx].length ? i : minIdx, 0);
    groups[smallestIdx].push(clinic);
  });
  
  // Shuffle final group order
  const shuffledGroups = shuffleArray(groups);
  
  // Convert to string arrays for preview
  setGeneratedGroups(shuffledGroups.map(g => g.map(c => c.clinic)));
};

// Fisher-Yates shuffle
const shuffleArray = <T,>(arr: T[]): T[] => {
  const result = [...arr];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
};
```

### 3. Rimozione Input Dimensione Gruppo

Rimuovere il campo "Cliniche per gruppo" dal dialog poiché il numero di gruppi è fisso a 13 e la distribuzione è automatica.

### 4. Miglioramento Preview

Evidenziare nella preview le cliniche tutor per verificare visivamente che siano in gruppi separati:

```typescript
// Nel rendering della preview
{group.map((clinicName) => {
  const isTutorClinic = tutorClinicIds?.some(id => 
    clinics.find(c => c.id === id)?.clinic === clinicName
  ) || ['MONCALIERI', 'TOVERCELLI'].includes(clinicName.toUpperCase());
  
  return (
    <Badge 
      key={clinicName} 
      variant={isTutorClinic ? "default" : "secondary"}
    >
      {clinicName}{isTutorClinic && ' ⭐'}
    </Badge>
  );
})}
```

## Risultato Atteso

Dopo l'implementazione, premendo "Genera Gruppi":

```text
Gruppo 1 (10): CHIVASSO⭐, Clinica2, Clinica3, ...
Gruppo 2 (11): CONCESIO⭐, Clinica5, Clinica6, ...
Gruppo 3 (10): MONTANO⭐, Clinica8, Clinica9, ...
...
Gruppo 12 (11): MONCALIERI⭐, Clinica120, ...
Gruppo 13 (10): TOVERCELLI⭐, Clinica130, ...
```

- **Esattamente 13 gruppi**
- **Ogni gruppo ha 1 clinica tutor** (contrassegnata con ⭐)
- **Distribuzione bilanciata**: 7 gruppi da 10 + 6 gruppi da 11
- **Ordine completamente casuale**

## File da Modificare

| File | Modifiche |
|------|-----------|
| `src/components/admin/egoless/EgolessGroupsTab.tsx` | Query tutor clinics, nuova logica `handleGenerateGroups`, UI preview |
