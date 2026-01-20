-- Add tutorial-related fields to videos table
ALTER TABLE public.videos 
ADD COLUMN IF NOT EXISTS category text,
ADD COLUMN IF NOT EXISTS order_index integer DEFAULT 0,
ADD COLUMN IF NOT EXISTS duration text;

-- Create index for efficient tutorial queries
CREATE INDEX IF NOT EXISTS idx_videos_type_category ON public.videos (type, category, order_index);

-- Add 'tutorial' to video_type enum
ALTER TYPE video_type ADD VALUE IF NOT EXISTS 'tutorial';