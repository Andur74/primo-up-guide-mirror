-- Create am_calendar_blocks table for AM to block dates/slots
CREATE TABLE public.am_calendar_blocks (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  am_user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  blocked_date DATE NOT NULL,
  start_time TIME NULL,
  end_time TIME NULL,
  reason TEXT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create index for efficient queries
CREATE INDEX idx_am_calendar_blocks_am_user ON public.am_calendar_blocks(am_user_id);
CREATE INDEX idx_am_calendar_blocks_date ON public.am_calendar_blocks(blocked_date);

-- Enable RLS
ALTER TABLE public.am_calendar_blocks ENABLE ROW LEVEL SECURITY;

-- AM can manage their own blocks
CREATE POLICY "am_can_manage_own_blocks" ON public.am_calendar_blocks
  FOR ALL TO authenticated
  USING (am_user_id = auth.uid())
  WITH CHECK (am_user_id = auth.uid());

-- Admin can view all blocks
CREATE POLICY "admin_can_view_all_blocks" ON public.am_calendar_blocks
  FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

-- Tutor can view blocks (to check availability)
CREATE POLICY "tutor_can_view_blocks" ON public.am_calendar_blocks
  FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'tutor'));