
-- Create internal_messages table
CREATE TABLE public.internal_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sender_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  recipient_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  subject text,
  content text NOT NULL,
  message_type text NOT NULL DEFAULT 'general',
  is_read boolean NOT NULL DEFAULT false,
  read_at timestamp with time zone,
  related_data jsonb DEFAULT '{}'::jsonb,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.internal_messages ENABLE ROW LEVEL SECURITY;

-- Users can read messages where they are sender or recipient
CREATE POLICY "Users can read own messages"
ON public.internal_messages
FOR SELECT
USING (auth.uid() = sender_id OR auth.uid() = recipient_id);

-- Users can send messages to anyone
CREATE POLICY "Users can send messages"
ON public.internal_messages
FOR INSERT
WITH CHECK (auth.uid() = sender_id);

-- Users can update messages they received (mark as read)
CREATE POLICY "Users can update received messages"
ON public.internal_messages
FOR UPDATE
USING (auth.uid() = recipient_id);

-- Admins can manage all messages
CREATE POLICY "Admins can manage all messages"
ON public.internal_messages
FOR ALL
USING (has_role(auth.uid(), 'admin'::app_role));

-- Add indexes for performance
CREATE INDEX idx_messages_recipient ON public.internal_messages(recipient_id);
CREATE INDEX idx_messages_sender ON public.internal_messages(sender_id);
CREATE INDEX idx_messages_created_at ON public.internal_messages(created_at DESC);

-- Allow users to insert their own clinic associations
CREATE POLICY "Users can add own clinic associations"
ON public.user_clinic_associations
FOR INSERT
WITH CHECK (auth.uid() = user_id);

-- Allow users to delete their own clinic associations
CREATE POLICY "Users can delete own clinic associations"
ON public.user_clinic_associations
FOR DELETE
USING (auth.uid() = user_id);

-- Enable realtime for messages
ALTER PUBLICATION supabase_realtime ADD TABLE public.internal_messages;
