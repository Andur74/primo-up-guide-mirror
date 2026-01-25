-- Drop the incorrect unique constraint and create the correct one
ALTER TABLE public.egoless_simulator_session_turns 
DROP CONSTRAINT IF EXISTS egoless_simulator_session_turns_session_id_phase_number_key;

-- Add correct unique constraint on session_id + turn_number
ALTER TABLE public.egoless_simulator_session_turns 
ADD CONSTRAINT egoless_simulator_session_turns_session_turn_unique 
UNIQUE (session_id, turn_number);