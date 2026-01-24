-- Add AI context prompt to egoless_program table (program-wide setting)
ALTER TABLE public.egoless_program
ADD COLUMN IF NOT EXISTS ai_context_prompt TEXT;