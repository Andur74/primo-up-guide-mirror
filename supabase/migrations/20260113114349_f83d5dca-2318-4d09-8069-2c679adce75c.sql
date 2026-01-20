-- Create trigger function to send notification when new message is received
CREATE OR REPLACE FUNCTION public.notify_new_internal_message()
RETURNS TRIGGER AS $$
DECLARE
  sender_name TEXT;
  notification_title TEXT;
  notification_body TEXT;
BEGIN
  -- Get sender's name
  SELECT COALESCE(first_name || ' ' || last_name, email, 'Utente')
  INTO sender_name
  FROM public.profiles
  WHERE id = NEW.sender_id;
  
  -- Build notification content
  notification_title := '📬 Nuovo messaggio';
  notification_body := 'Hai ricevuto un messaggio da ' || sender_name;
  
  -- Insert into user_notifications
  INSERT INTO public.user_notifications (user_id, title, body, event_type, url)
  VALUES (NEW.recipient_id, notification_title, notification_body, 'new_message', '/messages');
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Create trigger on internal_messages
DROP TRIGGER IF EXISTS on_new_internal_message ON public.internal_messages;
CREATE TRIGGER on_new_internal_message
  AFTER INSERT ON public.internal_messages
  FOR EACH ROW
  EXECUTE FUNCTION public.notify_new_internal_message();

-- Add RLS policy to allow users to delete their own received/sent messages
CREATE POLICY "Users can delete own messages" 
ON public.internal_messages 
FOR DELETE 
USING (auth.uid() = sender_id OR auth.uid() = recipient_id);