-- Create surveys table
CREATE TABLE public.surveys (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  description TEXT,
  is_active BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now(),
  created_by UUID REFERENCES public.profiles(id)
);

-- Create survey questions table
CREATE TABLE public.survey_questions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  survey_id UUID NOT NULL REFERENCES public.surveys(id) ON DELETE CASCADE,
  question_text TEXT NOT NULL,
  question_type TEXT NOT NULL DEFAULT 'rating', -- rating, text, multiple_choice
  options JSONB DEFAULT '[]'::jsonb, -- For multiple choice options
  sort_order INTEGER DEFAULT 0,
  is_required BOOLEAN DEFAULT true,
  category TEXT, -- home, formazione, guida, supporto, messaggi, etc.
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Create survey responses table (one per user per survey)
CREATE TABLE public.survey_responses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  survey_id UUID NOT NULL REFERENCES public.surveys(id) ON DELETE CASCADE,
  user_id UUID REFERENCES public.profiles(id),
  submitted_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(survey_id, user_id)
);

-- Create survey answers table (individual question answers)
CREATE TABLE public.survey_answers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  response_id UUID NOT NULL REFERENCES public.survey_responses(id) ON DELETE CASCADE,
  question_id UUID NOT NULL REFERENCES public.survey_questions(id) ON DELETE CASCADE,
  rating_value INTEGER, -- For rating 1-5
  text_value TEXT, -- For text answers
  choice_value TEXT, -- For multiple choice
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Create survey sends table (log of survey sends)
CREATE TABLE public.survey_sends (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  survey_id UUID NOT NULL REFERENCES public.surveys(id) ON DELETE CASCADE,
  sent_at TIMESTAMPTZ DEFAULT now(),
  sent_by UUID REFERENCES public.profiles(id),
  email_sent_count INTEGER DEFAULT 0,
  push_sent_count INTEGER DEFAULT 0,
  total_recipients INTEGER DEFAULT 0
);

-- Enable RLS on all tables
ALTER TABLE public.surveys ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.survey_questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.survey_responses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.survey_answers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.survey_sends ENABLE ROW LEVEL SECURITY;

-- RLS Policies for surveys
CREATE POLICY "Admins can manage surveys" ON public.surveys
  FOR ALL USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Authenticated users can read active surveys" ON public.surveys
  FOR SELECT USING (is_active = true AND auth.uid() IS NOT NULL);

-- RLS Policies for survey_questions
CREATE POLICY "Admins can manage survey questions" ON public.survey_questions
  FOR ALL USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Authenticated users can read questions of active surveys" ON public.survey_questions
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.surveys 
      WHERE surveys.id = survey_questions.survey_id 
      AND surveys.is_active = true
    ) AND auth.uid() IS NOT NULL
  );

-- RLS Policies for survey_responses
CREATE POLICY "Admins can read all responses" ON public.survey_responses
  FOR SELECT USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Users can insert own responses" ON public.survey_responses
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can read own responses" ON public.survey_responses
  FOR SELECT USING (auth.uid() = user_id);

-- RLS Policies for survey_answers
CREATE POLICY "Admins can read all answers" ON public.survey_answers
  FOR SELECT USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Users can insert answers for own responses" ON public.survey_answers
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.survey_responses 
      WHERE survey_responses.id = survey_answers.response_id 
      AND survey_responses.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can read own answers" ON public.survey_answers
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.survey_responses 
      WHERE survey_responses.id = survey_answers.response_id 
      AND survey_responses.user_id = auth.uid()
    )
  );

-- RLS Policies for survey_sends
CREATE POLICY "Admins can manage survey sends" ON public.survey_sends
  FOR ALL USING (has_role(auth.uid(), 'admin'::app_role));

-- Create indexes for performance
CREATE INDEX idx_survey_questions_survey_id ON public.survey_questions(survey_id);
CREATE INDEX idx_survey_responses_survey_id ON public.survey_responses(survey_id);
CREATE INDEX idx_survey_responses_user_id ON public.survey_responses(user_id);
CREATE INDEX idx_survey_answers_response_id ON public.survey_answers(response_id);
CREATE INDEX idx_survey_answers_question_id ON public.survey_answers(question_id);

-- Insert default survey with questions
INSERT INTO public.surveys (id, title, description, is_active)
VALUES (
  'a0000000-0000-0000-0000-000000000001',
  'Sondaggio di Gradimento App Primo Up',
  'Aiutaci a migliorare l''app! La tua opinione è fondamentale per rendere Primo Up sempre più utile.',
  true
);

-- Insert default survey questions
INSERT INTO public.survey_questions (survey_id, question_text, question_type, category, sort_order, is_required, options) VALUES
('a0000000-0000-0000-0000-000000000001', 'Quanto sei soddisfatto dell''app Primo Up nel complesso?', 'rating', 'generale', 1, true, '[]'),
('a0000000-0000-0000-0000-000000000001', 'Quanto è facile navigare nell''app?', 'rating', 'generale', 2, true, '[]'),
('a0000000-0000-0000-0000-000000000001', 'Quanto trovi utili gli annunci e le news nella Home?', 'rating', 'home', 3, true, '[]'),
('a0000000-0000-0000-0000-000000000001', 'Quanto è chiaro e utile lo stato della migrazione?', 'rating', 'migrazione', 4, true, '[]'),
('a0000000-0000-0000-0000-000000000001', 'Quanto sono utili le informazioni sulla formazione?', 'rating', 'formazione', 5, true, '[]'),
('a0000000-0000-0000-0000-000000000001', 'Quanto trovi utili i tutorial video nella Guida?', 'rating', 'guida', 6, true, '[]'),
('a0000000-0000-0000-0000-000000000001', 'Quanto sono utili i corsi e-learning?', 'rating', 'guida', 7, true, '[]'),
('a0000000-0000-0000-0000-000000000001', 'Quanto è facile trovare assistenza nella sezione Supporto?', 'rating', 'supporto', 8, true, '[]'),
('a0000000-0000-0000-0000-000000000001', 'Quanto è utile la messaggistica interna?', 'rating', 'messaggi', 9, true, '[]'),
('a0000000-0000-0000-0000-000000000001', 'Quanto trovi utile la ricerca intelligente (AI)?', 'rating', 'ricerca', 10, true, '[]'),
('a0000000-0000-0000-0000-000000000001', 'Quanto sono utili le notifiche push?', 'rating', 'notifiche', 11, true, '[]'),
('a0000000-0000-0000-0000-000000000001', 'Quale funzionalità usi di più?', 'multiple_choice', 'utilizzo', 12, true, '["Home e annunci", "Migrazione e formazione", "Tutorial e guide", "Supporto", "Messaggi", "Ricerca AI"]'),
('a0000000-0000-0000-0000-000000000001', 'Cosa miglioreresti dell''app? Hai suggerimenti?', 'text', 'suggerimenti', 13, false, '[]');

-- Add survey email template
INSERT INTO public.email_templates (template_type, name, subject, html_content, variables, is_active)
VALUES (
  'survey',
  'Invito Sondaggio Gradimento',
  '📝 La tua opinione conta! Partecipa al sondaggio Primo Up',
  '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
</head>
<body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
  <div style="text-align: center; margin-bottom: 30px;">
    <h1 style="color: #0ea5e9; margin: 0;">📝 La tua opinione conta!</h1>
  </div>
  
  <p>Ciao <strong>{{user_name}}</strong>,</p>
  
  <p>Vogliamo rendere l''app Primo Up sempre migliore e la tua opinione è fondamentale!</p>
  
  <p>Ti chiediamo solo <strong>2 minuti</strong> per compilare un breve sondaggio di gradimento. Le tue risposte ci aiuteranno a capire cosa funziona bene e cosa possiamo migliorare.</p>
  
  <div style="text-align: center; margin: 30px 0;">
    <a href="{{survey_link}}" style="background: linear-gradient(135deg, #0ea5e9, #06b6d4); color: white; padding: 15px 30px; text-decoration: none; border-radius: 8px; font-weight: bold; display: inline-block;">Compila il Sondaggio</a>
  </div>
  
  <p style="color: #666; font-size: 14px;">Il sondaggio è anonimo e le risposte verranno utilizzate solo per migliorare l''app.</p>
  
  <p>Grazie per il tuo contributo! 🙏</p>
  
  <p>Il Team Primo Up</p>
  
  <hr style="border: none; border-top: 1px solid #eee; margin: 30px 0;">
  
  <p style="color: #999; font-size: 12px; text-align: center;">
    Questa email è stata inviata automaticamente da Primo Up.
  </p>
</body>
</html>',
  '["user_name", "survey_link"]',
  true
);