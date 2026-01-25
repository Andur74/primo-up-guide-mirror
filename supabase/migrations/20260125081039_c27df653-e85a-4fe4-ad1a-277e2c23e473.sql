-- Drop trigger and function with CASCADE
DROP TRIGGER IF EXISTS trigger_create_simulator_contest_phases ON public.egoless_simulator_contests;
DROP FUNCTION IF EXISTS create_simulator_contest_phases() CASCADE;

-- Drop the old contest_phases table as phases are now global
DROP TABLE IF EXISTS public.egoless_simulator_contest_phases CASCADE;