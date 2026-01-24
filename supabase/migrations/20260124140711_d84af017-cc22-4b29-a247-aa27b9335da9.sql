-- Add notification tracking columns to egoless_quiz_schedule
ALTER TABLE public.egoless_quiz_schedule
ADD COLUMN IF NOT EXISTS notification_start_sent BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS notification_reminder_sent BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS notification_results_sent BOOLEAN DEFAULT false;