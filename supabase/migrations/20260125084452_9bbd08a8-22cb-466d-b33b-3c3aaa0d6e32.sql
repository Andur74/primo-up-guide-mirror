-- Step A: Extend Egoless Simulator with Contest Rules + Wallets + Outcome

-- A1. Add contest rules columns to egoless_simulator_contests
ALTER TABLE egoless_simulator_contests 
  ADD COLUMN IF NOT EXISTS max_attempts_per_user INTEGER DEFAULT 3,
  ADD COLUMN IF NOT EXISTS reward_amount DECIMAL(10,2) DEFAULT 100.00,
  ADD COLUMN IF NOT EXISTS enabled_phase_numbers INTEGER[] DEFAULT '{1,2,3,4,5}';

-- A2. Add session columns for mode, phase_number, outcome, feedback
ALTER TABLE egoless_simulator_sessions 
  ADD COLUMN IF NOT EXISTS mode TEXT DEFAULT 'contest' CHECK (mode IN ('contest', 'training')),
  ADD COLUMN IF NOT EXISTS phase_number INTEGER CHECK (phase_number >= 1 AND phase_number <= 5),
  ADD COLUMN IF NOT EXISTS outcome TEXT CHECK (outcome IN ('ok', 'ko')),
  ADD COLUMN IF NOT EXISTS feedback TEXT;

-- A3. Create wallets table for contest participation
CREATE TABLE IF NOT EXISTS egoless_simulator_wallets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  contest_id UUID NOT NULL REFERENCES egoless_simulator_contests(id) ON DELETE CASCADE,
  total_amount DECIMAL(10,2) DEFAULT 0.00,
  ok_count INTEGER DEFAULT 0,
  ko_count INTEGER DEFAULT 0,
  attempts_used INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(user_id, contest_id)
);

-- A4. Enable RLS on wallets
ALTER TABLE egoless_simulator_wallets ENABLE ROW LEVEL SECURITY;

-- A5. RLS Policies for wallets

-- Users can view their own wallet
CREATE POLICY "Users can view own wallet" 
  ON egoless_simulator_wallets 
  FOR SELECT 
  TO authenticated 
  USING (user_id = auth.uid());

-- Admin can view all wallets
CREATE POLICY "Admin can view all wallets" 
  ON egoless_simulator_wallets 
  FOR SELECT 
  TO authenticated 
  USING (has_role(auth.uid(), 'admin'));

-- Tutor can view wallets of users in their groups
CREATE POLICY "Tutor can view group wallets" 
  ON egoless_simulator_wallets 
  FOR SELECT 
  TO authenticated 
  USING (
    has_role(auth.uid(), 'tutor') AND
    user_id = ANY(
      SELECT unnest(get_group_user_ids(eg.id))
      FROM egoless_groups eg
      WHERE eg.tutor_id = auth.uid()
    )
  );

-- System can insert/update wallets (via service role in edge functions)
CREATE POLICY "Service can manage wallets" 
  ON egoless_simulator_wallets 
  FOR ALL 
  TO service_role 
  USING (true) 
  WITH CHECK (true);

-- A6. Create function to increment wallet on OK outcome
CREATE OR REPLACE FUNCTION increment_simulator_wallet(
  p_user_id UUID,
  p_contest_id UUID,
  p_amount DECIMAL,
  p_is_ok BOOLEAN
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO egoless_simulator_wallets (user_id, contest_id, total_amount, ok_count, ko_count, attempts_used)
  VALUES (
    p_user_id, 
    p_contest_id, 
    CASE WHEN p_is_ok THEN p_amount ELSE 0 END,
    CASE WHEN p_is_ok THEN 1 ELSE 0 END,
    CASE WHEN p_is_ok THEN 0 ELSE 1 END,
    1
  )
  ON CONFLICT (user_id, contest_id) DO UPDATE SET
    total_amount = egoless_simulator_wallets.total_amount + CASE WHEN p_is_ok THEN p_amount ELSE 0 END,
    ok_count = egoless_simulator_wallets.ok_count + CASE WHEN p_is_ok THEN 1 ELSE 0 END,
    ko_count = egoless_simulator_wallets.ko_count + CASE WHEN p_is_ok THEN 0 ELSE 1 END,
    attempts_used = egoless_simulator_wallets.attempts_used + 1,
    updated_at = now();
END;
$$;

-- A7. Create function to check remaining attempts
CREATE OR REPLACE FUNCTION get_user_contest_attempts(
  p_user_id UUID,
  p_contest_id UUID
)
RETURNS INTEGER
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE(
    (SELECT attempts_used FROM egoless_simulator_wallets 
     WHERE user_id = p_user_id AND contest_id = p_contest_id),
    0
  );
$$;

-- A8. Updated_at trigger for wallets
CREATE TRIGGER update_simulator_wallets_updated_at
  BEFORE UPDATE ON egoless_simulator_wallets
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();