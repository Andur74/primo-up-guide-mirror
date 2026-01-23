-- Rendere migration_date opzionale (non più necessaria per Egoless 2026)
ALTER TABLE public.clinics ALTER COLUMN migration_date DROP NOT NULL;

-- Aggiungere colonna per il Clinic Manager (CM) responsabile della clinica
ALTER TABLE public.clinics ADD COLUMN cm_id UUID REFERENCES auth.users(id) ON DELETE SET NULL;

-- Creare indice per performance nelle query per CM
CREATE INDEX idx_clinics_cm_id ON public.clinics(cm_id);