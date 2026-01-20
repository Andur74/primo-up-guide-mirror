-- Add participants_data column for structured participant information
ALTER TABLE public.training_events 
ADD COLUMN participants_data jsonb DEFAULT '[]'::jsonb;

-- Add comment to explain the structure
COMMENT ON COLUMN public.training_events.participants_data IS 'Structured participant data: [{ user_id?: string, name: string, email: string, isRegistered: boolean }]';