-- Allow admins to insert and delete clinics
CREATE POLICY "Admins can insert clinics" 
ON public.clinics 
FOR INSERT 
WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins can delete clinics" 
ON public.clinics 
FOR DELETE 
USING (has_role(auth.uid(), 'admin'::app_role));