-- Drop the existing foreign key constraint on push_subscriptions
ALTER TABLE public.push_subscriptions 
DROP CONSTRAINT IF EXISTS push_subscriptions_user_id_fkey;

-- Recreate the constraint with ON DELETE CASCADE
ALTER TABLE public.push_subscriptions 
ADD CONSTRAINT push_subscriptions_user_id_fkey 
FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;