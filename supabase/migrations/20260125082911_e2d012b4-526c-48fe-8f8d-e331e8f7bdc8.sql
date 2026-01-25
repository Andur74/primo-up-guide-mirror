-- Create the global phases table
CREATE TABLE public.egoless_simulator_phases (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  phase_number INTEGER NOT NULL CHECK (phase_number >= 1 AND phase_number <= 5),
  name TEXT NOT NULL DEFAULT '',
  objective TEXT NOT NULL DEFAULT '',
  ai_prompt TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Ensure unique phase numbers
CREATE UNIQUE INDEX idx_simulator_phases_number ON public.egoless_simulator_phases(phase_number);

-- Enable RLS
ALTER TABLE public.egoless_simulator_phases ENABLE ROW LEVEL SECURITY;

-- All authenticated users can read phases
CREATE POLICY "Authenticated users can read phases"
  ON public.egoless_simulator_phases FOR SELECT
  TO authenticated
  USING (true);

-- Only admins/hq can update phases
CREATE POLICY "Admins can update phases"
  ON public.egoless_simulator_phases FOR UPDATE
  USING (public.is_admin_or_hq(auth.uid()));

-- Seed the 5 default phases
INSERT INTO public.egoless_simulator_phases (phase_number, name, objective, ai_prompt) VALUES
  (1, 'Accoglienza', 'Accogli il paziente e fallo sentire a suo agio', 'Sei un paziente nervoso alla prima visita. Esprimi ansia e fai domande sul percorso.'),
  (2, 'Ascolto', 'Ascolta attivamente le esigenze del paziente', 'Sei un paziente che ha bisogno di esprimere le proprie preoccupazioni. Vuoi sentirti ascoltato.'),
  (3, 'Presentazione Piano', 'Presenta il piano di cura in modo chiaro', 'Sei un paziente che ha ricevuto un preventivo. Fai domande sui costi e sulle alternative.'),
  (4, 'Gestione Obiezioni', 'Gestisci le obiezioni del paziente con empatia', 'Sei un paziente scettico riguardo al trattamento proposto. Esprimi dubbi e obiezioni.'),
  (5, 'Chiusura', 'Concludi la conversazione e conferma i prossimi passi', 'Sei un paziente indeciso. Hai bisogno di essere rassicurato prima di prendere una decisione.')
ON CONFLICT DO NOTHING;

-- Add active_phase_id column to contests if not exists
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'egoless_simulator_contests' AND column_name = 'active_phase_id'
  ) THEN
    ALTER TABLE public.egoless_simulator_contests ADD COLUMN active_phase_id UUID REFERENCES public.egoless_simulator_phases(id);
  END IF;
END $$;