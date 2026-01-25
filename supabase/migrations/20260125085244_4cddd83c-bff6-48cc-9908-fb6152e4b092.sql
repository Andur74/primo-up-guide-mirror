-- Fix: contest_id deve essere nullable per permettere allenamento libero
ALTER TABLE public.egoless_simulator_sessions 
ALTER COLUMN contest_id DROP NOT NULL;