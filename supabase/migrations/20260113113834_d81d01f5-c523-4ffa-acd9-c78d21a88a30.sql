
-- Add notification settings for new messages
INSERT INTO public.notification_settings (event_type, title_template, body_template, is_automatic)
VALUES ('new_message', 'Nuovo messaggio', 'Hai ricevuto un nuovo messaggio', true)
ON CONFLICT (event_type) DO UPDATE SET 
  title_template = EXCLUDED.title_template,
  body_template = EXCLUDED.body_template,
  is_automatic = true;

-- Create function to send push notification on new message
CREATE OR REPLACE FUNCTION public.notify_new_message()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  sender_name TEXT;
  notification_title TEXT;
  notification_body TEXT;
BEGIN
  -- Get sender name
  SELECT COALESCE(first_name || ' ' || last_name, email, 'Qualcuno')
  INTO sender_name
  FROM public.profiles
  WHERE id = NEW.sender_id;
  
  -- Build notification content
  notification_title := 'Nuovo messaggio da ' || sender_name;
  notification_body := CASE 
    WHEN NEW.subject IS NOT NULL THEN NEW.subject
    ELSE LEFT(NEW.content, 100)
  END;
  
  -- Insert user notification record
  INSERT INTO public.user_notifications (user_id, title, body, event_type, url)
  VALUES (NEW.recipient_id, notification_title, notification_body, 'new_message', '/messages');
  
  -- Call edge function to send push notification
  PERFORM net.http_post(
    url := current_setting('app.settings.supabase_url', true) || '/functions/v1/send-push-notification',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer ' || current_setting('app.settings.service_role_key', true)
    ),
    body := jsonb_build_object(
      'event_type', 'new_message',
      'title', notification_title,
      'body', notification_body,
      'url', '/messages',
      'user_ids', ARRAY[NEW.recipient_id]::text[]
    )
  );
  
  RETURN NEW;
EXCEPTION WHEN OTHERS THEN
  -- Log error but don't fail the insert
  RAISE WARNING 'Failed to send push notification: %', SQLERRM;
  RETURN NEW;
END;
$$;

-- Create trigger for new messages
DROP TRIGGER IF EXISTS on_new_message ON public.internal_messages;
CREATE TRIGGER on_new_message
  AFTER INSERT ON public.internal_messages
  FOR EACH ROW
  EXECUTE FUNCTION public.notify_new_message();
