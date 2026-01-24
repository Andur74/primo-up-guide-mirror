-- 1. Tabella commenti
CREATE TABLE public.post_comments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id UUID REFERENCES public.posts(id) ON DELETE CASCADE NOT NULL,
  user_id UUID NOT NULL,
  content TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- 2. Contatore commenti denormalizzato
ALTER TABLE public.posts ADD COLUMN IF NOT EXISTS comments_count INTEGER DEFAULT 0 NOT NULL;

-- 3. Trigger per contatore commenti
CREATE OR REPLACE FUNCTION public.update_post_comments_count()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE public.posts SET comments_count = comments_count + 1 WHERE id = NEW.post_id;
    RETURN NEW;
  ELSIF TG_OP = 'DELETE' THEN
    UPDATE public.posts SET comments_count = GREATEST(0, comments_count - 1) WHERE id = OLD.post_id;
    RETURN OLD;
  END IF;
  RETURN NULL;
END;
$$;

CREATE TRIGGER post_comments_count_trigger
AFTER INSERT OR DELETE ON public.post_comments
FOR EACH ROW EXECUTE FUNCTION public.update_post_comments_count();

-- 4. RLS per post_comments
ALTER TABLE public.post_comments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Chiunque può leggere i commenti" 
ON public.post_comments FOR SELECT TO authenticated 
USING (true);

CREATE POLICY "Utenti autenticati possono commentare" 
ON public.post_comments FOR INSERT TO authenticated 
WITH CHECK (user_id = auth.uid());

CREATE POLICY "Solo autore o admin può eliminare commento" 
ON public.post_comments FOR DELETE TO authenticated
USING (
  user_id = auth.uid() OR 
  public.has_role(auth.uid(), 'admin')
);

-- 5. Aggiorna RLS su posts per permettere a tutti di creare
DROP POLICY IF EXISTS "Admin e Tutor possono inserire post" ON public.posts;
DROP POLICY IF EXISTS "Anyone can insert posts" ON public.posts;

CREATE POLICY "Utenti autenticati possono creare post" 
ON public.posts FOR INSERT TO authenticated 
WITH CHECK (author_id = auth.uid());

-- 6. Policy per update - solo autore o admin
DROP POLICY IF EXISTS "Admin e Tutor possono aggiornare post" ON public.posts;
DROP POLICY IF EXISTS "Anyone can update posts" ON public.posts;

CREATE POLICY "Autore o admin può modificare post" 
ON public.posts FOR UPDATE TO authenticated
USING (
  author_id = auth.uid() OR 
  public.has_role(auth.uid(), 'admin')
);

-- 7. Policy per delete - solo autore o admin  
DROP POLICY IF EXISTS "Admin e Tutor possono eliminare post" ON public.posts;
DROP POLICY IF EXISTS "Anyone can delete posts" ON public.posts;

CREATE POLICY "Autore o admin può eliminare post" 
ON public.posts FOR DELETE TO authenticated
USING (
  author_id = auth.uid() OR 
  public.has_role(auth.uid(), 'admin')
);

-- 8. Indici per performance
CREATE INDEX IF NOT EXISTS idx_post_comments_post_id ON public.post_comments(post_id);
CREATE INDEX IF NOT EXISTS idx_post_comments_user_id ON public.post_comments(user_id);
CREATE INDEX IF NOT EXISTS idx_post_comments_created_at ON public.post_comments(created_at DESC);