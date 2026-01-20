-- Create training_feedback table
CREATE TABLE public.training_feedback (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  training_event_id UUID NOT NULL REFERENCES public.training_events(id) ON DELETE CASCADE,
  training_completed_at TIMESTAMP WITH TIME ZONE,
  feedback_completed_at TIMESTAMP WITH TIME ZONE,
  overall_satisfaction INTEGER CHECK (overall_satisfaction >= 1 AND overall_satisfaction <= 5),
  trainer_rating INTEGER CHECK (trainer_rating >= 1 AND trainer_rating <= 5),
  content_clarity INTEGER CHECK (content_clarity >= 1 AND content_clarity <= 5),
  knowledge_before INTEGER CHECK (knowledge_before >= 1 AND knowledge_before <= 5),
  knowledge_after INTEGER CHECK (knowledge_after >= 1 AND knowledge_after <= 5),
  would_recommend INTEGER CHECK (would_recommend >= 1 AND would_recommend <= 5),
  comments TEXT,
  topics_to_deepen TEXT,
  notification_sent_at TIMESTAMP WITH TIME ZONE,
  email_sent_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.training_feedback ENABLE ROW LEVEL SECURITY;

-- Users can read their own feedback
CREATE POLICY "Users can read own feedback"
ON public.training_feedback
FOR SELECT
USING (auth.uid() = user_id);

-- Users can insert their own feedback
CREATE POLICY "Users can insert own feedback"
ON public.training_feedback
FOR INSERT
WITH CHECK (auth.uid() = user_id);

-- Users can update their own feedback
CREATE POLICY "Users can update own feedback"
ON public.training_feedback
FOR UPDATE
USING (auth.uid() = user_id);

-- Admins can read all feedback
CREATE POLICY "Admins can read all feedback"
ON public.training_feedback
FOR SELECT
USING (has_role(auth.uid(), 'admin'::app_role));

-- Area managers can read feedback for their clinics
CREATE POLICY "AM can read clinic feedback"
ON public.training_feedback
FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM user_clinic_associations uca1
    JOIN user_clinic_associations uca2 ON uca1.clinic_id = uca2.clinic_id
    JOIN user_roles ur ON ur.user_id = uca1.user_id
    WHERE uca1.user_id = auth.uid()
    AND uca2.user_id = training_feedback.user_id
    AND ur.role = 'am'
  )
);

-- Service role can insert (for edge function)
CREATE POLICY "Service role can insert feedback"
ON public.training_feedback
FOR INSERT
WITH CHECK (true);

-- Service role can update (for edge function)
CREATE POLICY "Service role can update feedback"
ON public.training_feedback
FOR UPDATE
USING (true);

-- Create index for faster queries
CREATE INDEX idx_training_feedback_user_id ON public.training_feedback(user_id);
CREATE INDEX idx_training_feedback_event_id ON public.training_feedback(training_event_id);
CREATE INDEX idx_training_feedback_pending ON public.training_feedback(training_completed_at) WHERE feedback_completed_at IS NULL;