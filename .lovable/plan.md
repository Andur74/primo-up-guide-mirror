
# Piano: Calendario AM con Blocco Slot per Role Play

## Panoramica della Funzionalita

L'Area Manager (AM) potra visualizzare tutte le sessioni Role Play programmate per i gruppi che contengono le sue cliniche e bloccare specifiche date/slot per impedire ai Tutor di fissare nuove sessioni in quei giorni.

## Flusso Logico

```text
AM accede alla dashboard
        |
        v
Tab "Calendario" (nuova)
        |
        v
Visualizza calendario mensile con:
  - Sessioni dei gruppi delle sue cliniche
  - Propri slot bloccati
        |
        v
Click su giorno -> Puo bloccare slot
        |
        v
Blocco salvato in DB
        |
        v
Tutor/Admin creano sessione:
  - Sistema verifica se il gruppo ha cliniche nell'area di un AM
  - Se si, slot bloccati da quell'AM sono disabilitati
  - Se nessuna clinica del gruppo e nell'area dell'AM, slot disponibile
```

## Modifiche al Database

### Nuova Tabella: `am_calendar_blocks`

| Colonna | Tipo | Note |
|---------|------|------|
| id | uuid | PK |
| am_user_id | uuid | FK profiles.id - L'AM che blocca |
| blocked_date | date | Data bloccata |
| start_time | time | Ora inizio blocco (opzionale, NULL = tutto il giorno) |
| end_time | time | Ora fine blocco (opzionale) |
| reason | text | Motivo del blocco (es. "Riunione Regionale") |
| created_at | timestamp | |

Questa struttura permette:
- Blocco giornata intera (start_time/end_time NULL)
- Blocco fascia oraria specifica
- Associazione diretta con l'AM (le cliniche coinvolte sono derivate dalla relazione user_clinic_associations)

### Politiche RLS

```sql
-- AM puo vedere/gestire solo i propri blocchi
CREATE POLICY "am_can_manage_own_blocks" ON am_calendar_blocks
  FOR ALL TO authenticated
  USING (am_user_id = auth.uid())
  WITH CHECK (am_user_id = auth.uid());

-- Admin puo vedere tutti i blocchi
CREATE POLICY "admin_can_view_all_blocks" ON am_calendar_blocks
  FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

-- Tutor possono vedere i blocchi (per verificare disponibilita)
CREATE POLICY "tutor_can_view_blocks" ON am_calendar_blocks
  FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'tutor'));
```

## Modifiche Frontend

### 1. Nuova Tab nel Dashboard AM

**File: `src/components/am/AreaManagerDashboard.tsx`**

Aggiungere una quarta tab "Calendario" accanto a KPI, Cliniche, Classifica:

```text
+-------+----------+-----------+------------+
|  KPI  | Cliniche | Classifica| Calendario |
+-------+----------+-----------+------------+
```

### 2. Nuovo Componente: `AMCalendarTab.tsx`

**File: `src/components/am/AMCalendarTab.tsx`**

Componente con:
- Vista calendario mensile (stesso stile di `TrainingCalendar.tsx`)
- Sessioni Role Play dei gruppi relativi alle cliniche dell'AM (read-only)
- Click su giorno per vedere dettagli e aggiungere blocchi
- Lista blocchi attivi con possibilita di rimozione

Layout:

```text
+-------------------------------------------+
| << Febbraio 2026 >>                       |
+---+---+---+---+---+---+---+               |
| L | M | M | G | V | S | D |               |
+---+---+---+---+---+---+---+               |
| 1 | 2 | 3 | 4 | 5 | 6 | 7 |  Dettaglio    |
|[*]|   |   |[B]|   |   |   |  Giorno       |
+---+---+---+---+---+---+---+  Selezionato  |
| 8 | 9 |10 |11 |12 |13 |14 |               |
|   |[*]|   |   |   |   |   |  [+ Blocca]   |
+---+---+---+---+---+---+---+               |
|...|...|...|...|...|...|...|               |
+-------------------------------------------+
Legenda: [*] = Sessione RP | [B] = Bloccato  |
+-------------------------------------------+
```

### 3. Nuovo Hook: `useAMCalendar.ts`

**File: `src/hooks/useAMCalendar.ts`**

```typescript
interface AMCalendarBlock {
  id: string;
  am_user_id: string;
  blocked_date: string;
  start_time: string | null;
  end_time: string | null;
  reason: string | null;
}

// Fetch sessioni dei gruppi delle cliniche AM
export const useAMRoleplaySessions = (clinicIds: string[]) => {
  // 1. Da clinic_ids -> group_ids via egoless_group_clinics
  // 2. Da group_ids -> sessions via egoless_roleplay_sessions
}

// Fetch blocchi dell'AM
export const useAMCalendarBlocks = () => { ... }

// Mutation per creare/eliminare blocchi
export const useManageAMBlock = () => { ... }
```

### 4. Modifica Creazione Sessione (Tutor/Admin)

**File: `src/components/tutor/TutorRolePlayTab.tsx`**
**File: `src/components/admin/egoless/EgolessRoleplayTab.tsx`**

Quando il Tutor/Admin seleziona una data:

1. Query per trovare gli AM delle cliniche del gruppo selezionato
2. Query per verificare se quegli AM hanno blocchi per quella data
3. Se esistono blocchi, il giorno/slot e disabilitato

Pseudocodice logica:

```typescript
const checkDateAvailability = async (date: Date, groupId: string) => {
  // 1. Trova clinic_ids del gruppo
  const { data: groupClinics } = await supabase
    .from('egoless_group_clinics')
    .select('clinic_id')
    .eq('group_id', groupId);
  
  const clinicIds = groupClinics.map(gc => gc.clinic_id);
  
  // 2. Trova AM di quelle cliniche
  const { data: amAssociations } = await supabase
    .from('user_clinic_associations')
    .select('user_id')
    .in('clinic_id', clinicIds);
  
  // Filtra solo AM (join con user_roles)
  const amUserIds = [...]; // AM con ruolo 'am'
  
  // 3. Verifica blocchi di quegli AM per quella data
  const { data: blocks } = await supabase
    .from('am_calendar_blocks')
    .select('*')
    .in('am_user_id', amUserIds)
    .eq('blocked_date', format(date, 'yyyy-MM-dd'));
  
  return blocks.length > 0 ? blocks : null;
};
```

### 5. Visualizzazione Blocchi nel Calendario Admin

**File: `src/components/admin/egoless/EgolessRoleplayTab.tsx`**

Mostrare nel calendario admin anche i blocchi AM con colore diverso (es. grigio/rosso) per dare visibilita completa.

## Dettaglio Componenti

### AMCalendarTab.tsx - Struttura

```typescript
const AMCalendarTab = ({ clinicIds }: { clinicIds?: string[] }) => {
  // State
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [isBlockDialogOpen, setIsBlockDialogOpen] = useState(false);
  
  // Hooks
  const { data: sessions } = useAMRoleplaySessions(clinicIds);
  const { data: blocks } = useAMCalendarBlocks();
  const { addBlock, removeBlock } = useManageAMBlock();
  
  return (
    <div className="space-y-4">
      {/* Legenda */}
      <Card>
        <CardContent className="p-4">
          <div className="flex gap-4">
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-blue-500" />
              <span>Role Play Teams</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-red-500" />
              <span>Giorno Bloccato</span>
            </div>
          </div>
        </CardContent>
      </Card>
      
      {/* Calendario + Dettaglio */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Calendario */}
        <Card className="lg:col-span-2">
          {/* ... navigazione mese, griglia giorni ... */}
        </Card>
        
        {/* Dettaglio giorno selezionato */}
        <Card>
          {selectedDate && (
            <DayDetail 
              date={selectedDate}
              sessions={sessions}
              blocks={blocks}
              onAddBlock={() => setIsBlockDialogOpen(true)}
              onRemoveBlock={removeBlock}
            />
          )}
        </Card>
      </div>
      
      {/* Dialog blocco */}
      <BlockDateDialog 
        open={isBlockDialogOpen}
        date={selectedDate}
        onClose={() => setIsBlockDialogOpen(false)}
        onConfirm={addBlock}
      />
    </div>
  );
};
```

## Riepilogo File da Creare/Modificare

| File | Azione | Descrizione |
|------|--------|-------------|
| Migration SQL | Creare | Tabella `am_calendar_blocks` + RLS |
| `src/hooks/useAMCalendar.ts` | Creare | Hook per sessioni e blocchi AM |
| `src/components/am/AMCalendarTab.tsx` | Creare | Componente calendario AM |
| `src/components/am/AreaManagerDashboard.tsx` | Modificare | Aggiungere tab Calendario |
| `src/components/tutor/TutorRolePlayTab.tsx` | Modificare | Disabilitare date bloccate |
| `src/components/admin/egoless/EgolessRoleplayTab.tsx` | Modificare | Disabilitare date bloccate + mostrare indicatori |

## Sequenza Implementazione

1. Creare migrazione database
2. Creare hook `useAMCalendar.ts`
3. Creare componente `AMCalendarTab.tsx`
4. Integrare tab in `AreaManagerDashboard.tsx`
5. Modificare `TutorRolePlayTab.tsx` per check blocchi
6. Modificare `EgolessRoleplayTab.tsx` per check blocchi e visualizzazione
