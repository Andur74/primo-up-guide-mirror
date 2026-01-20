-- Ensure deleting a user doesn't fail due to audit/ownership references
-- Keep records for reporting, but remove the user reference.

-- notification_logs.sent_by -> auth.users(id)
ALTER TABLE public.notification_logs
DROP CONSTRAINT IF EXISTS notification_logs_sent_by_fkey;

ALTER TABLE public.notification_logs
ADD CONSTRAINT notification_logs_sent_by_fkey
FOREIGN KEY (sent_by) REFERENCES auth.users(id) ON DELETE SET NULL;

-- newsletter_sends.created_by -> auth.users(id)
ALTER TABLE public.newsletter_sends
DROP CONSTRAINT IF EXISTS newsletter_sends_created_by_fkey;

ALTER TABLE public.newsletter_sends
ADD CONSTRAINT newsletter_sends_created_by_fkey
FOREIGN KEY (created_by) REFERENCES auth.users(id) ON DELETE SET NULL;

-- notification_settings.updated_by -> auth.users(id)
ALTER TABLE public.notification_settings
DROP CONSTRAINT IF EXISTS notification_settings_updated_by_fkey;

ALTER TABLE public.notification_settings
ADD CONSTRAINT notification_settings_updated_by_fkey
FOREIGN KEY (updated_by) REFERENCES auth.users(id) ON DELETE SET NULL;