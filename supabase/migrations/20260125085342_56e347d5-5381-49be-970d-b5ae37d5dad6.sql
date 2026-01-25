-- Add turn_number column to egoless_simulator_session_turns
ALTER TABLE public.egoless_simulator_session_turns 
ADD COLUMN IF NOT EXISTS turn_number INTEGER DEFAULT 1;