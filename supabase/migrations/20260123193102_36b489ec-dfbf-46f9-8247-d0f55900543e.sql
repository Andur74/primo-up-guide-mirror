-- Add new columns to egoless_roleplay_sessions for enhanced Role Play management
ALTER TABLE public.egoless_roleplay_sessions
ADD COLUMN IF NOT EXISTS location_type TEXT DEFAULT 'teams' CHECK (location_type IN ('physical', 'teams')),
ADD COLUMN IF NOT EXISTS physical_address TEXT,
ADD COLUMN IF NOT EXISTS tutor_id UUID REFERENCES public.profiles(id),
ADD COLUMN IF NOT EXISTS session_time TIME,
ADD COLUMN IF NOT EXISTS link_requested_at TIMESTAMPTZ,
ADD COLUMN IF NOT EXISTS link_request_sent BOOLEAN DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS initial_notification_sent BOOLEAN DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS reminder_7d_sent BOOLEAN DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS reminder_1d_sent BOOLEAN DEFAULT FALSE;

-- Create index for efficient reminder queries
CREATE INDEX IF NOT EXISTS idx_roleplay_sessions_scheduled_date ON public.egoless_roleplay_sessions(scheduled_date);
CREATE INDEX IF NOT EXISTS idx_roleplay_sessions_reminders ON public.egoless_roleplay_sessions(reminder_7d_sent, reminder_1d_sent) WHERE status = 'scheduled';