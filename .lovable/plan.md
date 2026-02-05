

# Piano: Gestione AM nelle Cliniche e Visualizzazione CM nella Tabella Gruppo

## Panoramica

Due modifiche principali richieste:
1. **Tab Elenco Cliniche (Admin)**: Permettere la modifica dell'AM associato a ogni clinica
2. **Tab Cliniche del Gruppo**: Mostrare correttamente il CM (Clinic Manager) associato a ogni clinica

---

## Parte 1: Modifica AM nel Tab Elenco Cliniche

### Stato Attuale
- La colonna "Area/AM" mostra solo le iniziali dell'AM come badge (es. "AC", "LM", "GA")
- Il campo `clinics.area` contiene queste iniziali
- Non e' attualmente modificabile dall'interfaccia

### Soluzione Proposta

Trasformare la colonna AM in un selettore dropdown che permetta:
- Selezione di un AM dalla lista degli utenti con ruolo "am"
- Opzione "Nessun AM" per rimuovere l'associazione
- Il campo salvera' le iniziali (prime lettere nome + cognome) per compatibilita' con il sistema esistente

### Modifiche Tecniche

**File: `src/hooks/useClinicsData.ts`**
- Aggiungere una query per recuperare tutti gli utenti con ruolo "am"
- Esporre la lista `availableAMs` simile a `availableCMs`
- Aggiornare la mutazione `updateClinicArea` per accettare sia le iniziali che l'ID utente

**File: `src/components/admin/ClinicsManager.tsx`**
- Sostituire il Badge nella colonna AM con un componente Select
- Popolare il dropdown con la lista degli AM disponibili
- Implementare handler per salvare le modifiche

---

## Parte 2: Visualizzazione CM nella Tabella Gruppo

### Problema Identificato
- Il componente `GroupClinicsTable` cerca il CM nel campo `clinics.cm_id`
- Questo campo e' NULL per la maggior parte delle cliniche
- I dati CM reali sono in `user_clinic_associations` collegati con `user_roles` (role='cm')

### Soluzione Proposta

Utilizzare la stessa logica di `useClinicsData` per recuperare i CM:
1. Ottenere gli utenti con ruolo 'cm' da `user_roles`
2. Trovare le associazioni clinica-utente da `user_clinic_associations`
3. Unire con `profiles` per nome e cognome

### Modifiche Tecniche

**File: `src/components/group/GroupClinicsTable.tsx`**
- Modificare la query per recuperare i CM attraverso le associazioni invece di `clinics.cm_id`
- Seguire lo stesso pattern usato in `useClinicsData.ts` (gia' funzionante)

---

## Impatto su Altre Funzionalita'

Le seguenti aree usano l'associazione AM-Clinica e continueranno a funzionare:

| Componente | Campo Usato | Impatto |
|------------|-------------|---------|
| `useAMClinics.ts` | `clinics.area` | Nessuna modifica necessaria |
| `AMClinicsTable.tsx` | `clinics.area` via hook | Beneficera' delle modifiche |
| `useClinicLeaderboard` | `clinics.area` | Nessuna modifica necessaria |
| `EgolessGroupsTab.tsx` | `clinic.area` per filtri | Continuera' a funzionare |
| Importazione Excel | Scrive su `clinics.area` | Compatibile |

---

## Dettagli Implementazione

### Step 1: Aggiornare useClinicsData.ts

```typescript
// Nuova query per AM disponibili
const { data: availableAMs = [] } = useQuery({
  queryKey: ['available-ams'],
  queryFn: async () => {
    const { data: amUsers, error } = await supabase
      .from('user_roles')
      .select(`
        user_id,
        profiles!inner(id, first_name, last_name, email)
      `)
      .eq('role', 'am');

    if (error) throw error;
    
    return (amUsers || []).map((item: any) => ({
      id: item.profiles.id,
      first_name: item.profiles.first_name,
      last_name: item.profiles.last_name,
      email: item.profiles.email,
      initials: generateInitials(item.profiles.first_name, item.profiles.last_name)
    }));
  },
});
```

### Step 2: Aggiornare ClinicsManager.tsx

Colonna AM diventera':

```tsx
<TableCell>
  <Select
    value={clinic.area || "none"}
    onValueChange={(value) => handleAMChange(clinic.id, value)}
  >
    <SelectTrigger className="w-full">
      <SelectValue placeholder="Seleziona AM">
        {clinic.area || <span className="text-muted-foreground">-- Nessun AM --</span>}
      </SelectValue>
    </SelectTrigger>
    <SelectContent>
      <SelectItem value="none">-- Nessun AM --</SelectItem>
      {availableAMs.map((am) => (
        <SelectItem key={am.id} value={am.initials}>
          {am.first_name} {am.last_name} ({am.initials})
        </SelectItem>
      ))}
    </SelectContent>
  </Select>
</TableCell>
```

### Step 3: Correggere GroupClinicsTable.tsx

Sostituire la logica di fetch CM con:

```typescript
const { data: clinicsWithCM } = useQuery({
  queryKey: ['clinics-with-cm-for-group', clinicIds],
  queryFn: async () => {
    // 1. Get CM user IDs
    const { data: cmRoles } = await supabase
      .from('user_roles')
      .select('user_id')
      .eq('role', 'cm');
    
    const cmUserIds = (cmRoles || []).map(r => r.user_id);
    
    // 2. Get clinic associations for CMs
    const { data: associations } = await supabase
      .from('user_clinic_associations')
      .select('clinic_id, user_id')
      .in('clinic_id', clinicIds)
      .in('user_id', cmUserIds);
    
    // 3. Get profiles
    const userIds = [...new Set(associations?.map(a => a.user_id) || [])];
    const { data: profiles } = await supabase
      .from('profiles')
      .select('id, first_name, last_name')
      .in('id', userIds);
    
    // 4. Build map
    return buildClinicCMMap(associations, profiles);
  },
});
```

---

## Riepilogo File da Modificare

1. **`src/hooks/useClinicsData.ts`**
   - Aggiungere query `availableAMs`
   - Aggiungere funzione helper per generare iniziali
   - Esporre `isUpdatingArea` per stato di loading

2. **`src/components/admin/ClinicsManager.tsx`**
   - Importare `availableAMs` dall'hook
   - Sostituire Badge con Select nella colonna AM
   - Aggiungere handler `handleAMChange`

3. **`src/components/group/GroupClinicsTable.tsx`**
   - Riscrivere logica fetch CM usando associazioni
   - Rimuovere dipendenza da `clinics.cm_id`

---

## Test Consigliati

Dopo l'implementazione:
1. Verificare che il dropdown AM mostri tutti gli AM disponibili
2. Cambiare l'AM di una clinica e verificare che il cambio sia persistito
3. Verificare che nella pagina Gruppo, tab Cliniche, il CM sia visibile
4. Controllare che i filtri per AM funzionino ancora correttamente

