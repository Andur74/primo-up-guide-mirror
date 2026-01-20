-- Add views_count column to videos table
ALTER TABLE public.videos ADD COLUMN views_count integer NOT NULL DEFAULT 0;

-- Create views table for tracking unique views per device
CREATE TABLE public.views (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  video_id uuid NOT NULL REFERENCES public.videos(id) ON DELETE CASCADE,
  device_id text NOT NULL,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  UNIQUE(video_id, device_id)
);

-- Enable RLS on views table
ALTER TABLE public.views ENABLE ROW LEVEL SECURITY;

-- RLS policies for views table
CREATE POLICY "Anyone can view views" ON public.views FOR SELECT USING (true);
CREATE POLICY "Anyone can insert views" ON public.views FOR INSERT WITH CHECK (true);

-- Create trigger function to update views_count
CREATE OR REPLACE FUNCTION public.update_views_count()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE public.videos SET views_count = views_count + 1 WHERE id = NEW.video_id;
    RETURN NEW;
  ELSIF TG_OP = 'DELETE' THEN
    UPDATE public.videos SET views_count = views_count - 1 WHERE id = OLD.video_id;
    RETURN OLD;
  END IF;
  RETURN NULL;
END;
$function$;

-- Create trigger
CREATE TRIGGER update_views_count_trigger
AFTER INSERT OR DELETE ON public.views
FOR EACH ROW
EXECUTE FUNCTION public.update_views_count();

-- Enable realtime for views table
ALTER PUBLICATION supabase_realtime ADD TABLE public.views;