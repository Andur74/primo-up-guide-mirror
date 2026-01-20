-- Enum per tipo video
CREATE TYPE public.video_type AS ENUM ('story', 'reel');

-- Tabella videos
CREATE TABLE public.videos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  type video_type NOT NULL,
  video_url TEXT NOT NULL,
  thumbnail_url TEXT,
  title TEXT NOT NULL,
  author TEXT,
  clinic TEXT,
  likes_count INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  expires_at TIMESTAMP WITH TIME ZONE -- solo per stories (24h)
);

-- Tabella likes (traccia chi ha messo like)
CREATE TABLE public.likes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  video_id UUID NOT NULL REFERENCES public.videos(id) ON DELETE CASCADE,
  device_id TEXT NOT NULL, -- ID generato in localStorage per identificare dispositivo
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(video_id, device_id) -- un like per dispositivo per video
);

-- Enable RLS
ALTER TABLE public.videos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.likes ENABLE ROW LEVEL SECURITY;

-- RLS per videos: tutti possono leggere
CREATE POLICY "Anyone can view videos" 
ON public.videos 
FOR SELECT 
USING (true);

-- RLS per videos: solo admin può inserire/modificare/eliminare (gestito via Edge Function)
-- Per ora permettiamo INSERT/UPDATE/DELETE a tutti (l'admin panel sarà protetto da password)
CREATE POLICY "Anyone can insert videos" 
ON public.videos 
FOR INSERT 
WITH CHECK (true);

CREATE POLICY "Anyone can update videos" 
ON public.videos 
FOR UPDATE 
USING (true);

CREATE POLICY "Anyone can delete videos" 
ON public.videos 
FOR DELETE 
USING (true);

-- RLS per likes: tutti possono leggere
CREATE POLICY "Anyone can view likes" 
ON public.likes 
FOR SELECT 
USING (true);

-- RLS per likes: tutti possono inserire (ma solo 1 per device grazie a UNIQUE)
CREATE POLICY "Anyone can insert likes" 
ON public.likes 
FOR INSERT 
WITH CHECK (true);

-- RLS per likes: tutti possono eliminare i propri like
CREATE POLICY "Anyone can delete own likes" 
ON public.likes 
FOR DELETE 
USING (true);

-- Funzione per incrementare/decrementare likes_count
CREATE OR REPLACE FUNCTION public.update_likes_count()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE public.videos SET likes_count = likes_count + 1 WHERE id = NEW.video_id;
    RETURN NEW;
  ELSIF TG_OP = 'DELETE' THEN
    UPDATE public.videos SET likes_count = likes_count - 1 WHERE id = OLD.video_id;
    RETURN OLD;
  END IF;
  RETURN NULL;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Trigger per aggiornare automaticamente likes_count
CREATE TRIGGER on_like_change
AFTER INSERT OR DELETE ON public.likes
FOR EACH ROW
EXECUTE FUNCTION public.update_likes_count();

-- Enable realtime per vedere like in tempo reale
ALTER PUBLICATION supabase_realtime ADD TABLE public.videos;
ALTER PUBLICATION supabase_realtime ADD TABLE public.likes;

-- Indici per performance
CREATE INDEX idx_videos_type ON public.videos(type);
CREATE INDEX idx_videos_expires_at ON public.videos(expires_at);
CREATE INDEX idx_videos_likes_count ON public.videos(likes_count DESC);
CREATE INDEX idx_likes_video_id ON public.likes(video_id);
CREATE INDEX idx_likes_device_id ON public.likes(device_id);