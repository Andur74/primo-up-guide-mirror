-- Tabella per i post/annunci dinamici
CREATE TABLE public.posts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  content TEXT,
  image_url TEXT,
  video_url TEXT,
  is_pinned BOOLEAN DEFAULT true,
  is_published BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- RLS per posts
ALTER TABLE public.posts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Chiunque puo leggere i post pubblicati" ON public.posts 
  FOR SELECT USING (is_published = true);

CREATE POLICY "Chiunque puo inserire post" ON public.posts 
  FOR INSERT WITH CHECK (true);

CREATE POLICY "Chiunque puo modificare post" ON public.posts 
  FOR UPDATE USING (true);

CREATE POLICY "Chiunque puo eliminare post" ON public.posts 
  FOR DELETE USING (true);

-- Tabella per le sottoscrizioni push
CREATE TABLE public.push_subscriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  endpoint TEXT NOT NULL UNIQUE,
  p256dh TEXT NOT NULL,
  auth TEXT NOT NULL,
  device_id TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- RLS per push_subscriptions
ALTER TABLE public.push_subscriptions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Chiunque puo inserire subscription" ON public.push_subscriptions 
  FOR INSERT WITH CHECK (true);

CREATE POLICY "Chiunque puo leggere subscription" ON public.push_subscriptions 
  FOR SELECT USING (true);

CREATE POLICY "Chiunque puo eliminare subscription" ON public.push_subscriptions 
  FOR DELETE USING (true);

-- Trigger per updated_at
CREATE OR REPLACE FUNCTION public.update_posts_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

CREATE TRIGGER update_posts_updated_at
  BEFORE UPDATE ON public.posts
  FOR EACH ROW
  EXECUTE FUNCTION public.update_posts_updated_at();

-- Storage bucket per media dei post
INSERT INTO storage.buckets (id, name, public) 
VALUES ('posts-media', 'posts-media', true);

-- Policy storage per posts-media
CREATE POLICY "Chiunque puo vedere media post" ON storage.objects
  FOR SELECT USING (bucket_id = 'posts-media');

CREATE POLICY "Chiunque puo caricare media post" ON storage.objects
  FOR INSERT WITH CHECK (bucket_id = 'posts-media');

CREATE POLICY "Chiunque puo eliminare media post" ON storage.objects
  FOR DELETE USING (bucket_id = 'posts-media');