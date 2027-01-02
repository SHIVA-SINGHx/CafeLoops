ALTER TABLE public.loyalty_transactions
  ADD COLUMN IF NOT EXISTS reason text,
  ADD COLUMN IF NOT EXISTS created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL;--> statement-breakpoint

ALTER TABLE public.loyalty_transactions
  DROP CONSTRAINT IF EXISTS loyalty_transactions_reason_length_check;--> statement-breakpoint

ALTER TABLE public.loyalty_transactions
  ADD CONSTRAINT loyalty_transactions_reason_length_check
  CHECK (reason IS NULL OR length(trim(reason)) <= 280);--> statement-breakpoint

CREATE OR REPLACE FUNCTION public.prevent_loyalty_transaction_mutation()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  RAISE EXCEPTION 'Loyalty transactions are immutable' USING ERRCODE = '42501';
END;
$$;--> statement-breakpoint

DROP TRIGGER IF EXISTS loyalty_transactions_immutable ON public.loyalty_transactions;--> statement-breakpoint

CREATE TRIGGER loyalty_transactions_immutable
BEFORE UPDATE OR DELETE ON public.loyalty_transactions
FOR EACH ROW EXECUTE FUNCTION public.prevent_loyalty_transaction_mutation();--> statement-breakpoint

CREATE OR REPLACE FUNCTION public.redeem_loyalty_points(
  p_restaurant_id uuid,
  p_branch_id uuid,
  p_customer_phone text,
  p_points integer,
  p_idempotency_key uuid,
  p_reason text DEFAULT NULL
)
RETURNS TABLE(
  transaction_id uuid,
  customer_id uuid,
  customer_name text,
  points_redeemed integer,
  discount_paise integer,
  balance_after integer
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_user_id uuid := auth.uid();
  v_phone text;
  v_customer public.customers%ROWTYPE;
  v_program public.loyalty_programs%ROWTYPE;
  v_account public.loyalty_accounts%ROWTYPE;
  v_existing public.loyalty_transactions%ROWTYPE;
  v_discount bigint;
  v_balance integer;
  v_tx_id uuid;
  v_clean_reason text := nullif(trim(coalesce(p_reason, '')), '');
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required' USING ERRCODE = '42501';
  END IF;
  IF NOT public.current_user_has_role(p_restaurant_id, ARRAY['OWNER','MANAGER']::public.member_role[])
     AND NOT public.current_user_has_branch(p_restaurant_id, p_branch_id) THEN
    RAISE EXCEPTION 'Branch access denied' USING ERRCODE = '42501';
  END IF;
  IF p_idempotency_key IS NULL THEN
    RAISE EXCEPTION 'Idempotency key required' USING ERRCODE = '22023';
  END IF;
  IF p_points IS NULL OR p_points <= 0 OR p_points > 1000000 THEN
    RAISE EXCEPTION 'Points value is invalid' USING ERRCODE = '22023';
  END IF;
  IF v_clean_reason IS NOT NULL AND length(v_clean_reason) > 280 THEN
    RAISE EXCEPTION 'Reason is too long' USING ERRCODE = '22023';
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM public.branches b
    WHERE b.id = p_branch_id AND b.restaurant_id = p_restaurant_id AND b.active
  ) THEN
    RAISE EXCEPTION 'Branch is unavailable' USING ERRCODE = 'P0001';
  END IF;

  SELECT lt.* INTO v_existing
  FROM public.loyalty_transactions lt
  WHERE lt.restaurant_id = p_restaurant_id
    AND lt.idempotency_key = p_idempotency_key;
  IF FOUND THEN
    IF v_existing.type <> 'REDEEM' OR v_existing.points <> p_points THEN
      RAISE EXCEPTION 'Idempotency key does not match the original redemption' USING ERRCODE = '22023';
    END IF;
    SELECT c.* INTO v_customer FROM public.customers c WHERE c.id = v_existing.customer_id AND c.restaurant_id = p_restaurant_id;
    SELECT lp.* INTO v_program FROM public.loyalty_programs lp WHERE lp.restaurant_id = p_restaurant_id AND lp.active LIMIT 1;
    v_discount := p_points::bigint * coalesce(v_program.paise_per_point, 0);
    RETURN QUERY SELECT v_existing.id, v_existing.customer_id, v_customer.name, v_existing.points, v_discount::integer, v_existing.balance_after;
    RETURN;
  END IF;

  v_phone := regexp_replace(coalesce(p_customer_phone, ''), '\D', '', 'g');
  IF length(v_phone) = 10 THEN
    v_phone := '+91' || v_phone;
  ELSIF length(v_phone) = 12 AND left(v_phone, 2) = '91' THEN
    v_phone := '+' || v_phone;
  ELSE
    RAISE EXCEPTION 'Enter a valid 10-digit Indian phone number' USING ERRCODE = '22023';
  END IF;

  SELECT c.* INTO v_customer
  FROM public.customers c
  WHERE c.restaurant_id = p_restaurant_id
    AND c.phone_normalized = v_phone;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Customer not found for this phone number' USING ERRCODE = 'P0001';
  END IF;

  SELECT lp.* INTO v_program
  FROM public.loyalty_programs lp
  WHERE lp.restaurant_id = p_restaurant_id AND lp.active
  LIMIT 1;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'No active loyalty program is configured' USING ERRCODE = 'P0001';
  END IF;
  IF p_points < v_program.redemption_threshold THEN
    RAISE EXCEPTION 'Minimum % points required to redeem', v_program.redemption_threshold USING ERRCODE = 'P0001';
  END IF;

  SELECT la.* INTO v_account
  FROM public.loyalty_accounts la
  WHERE la.restaurant_id = p_restaurant_id
    AND la.customer_id = v_customer.id
  FOR UPDATE;
  IF NOT FOUND OR v_account.balance < p_points THEN
    RAISE EXCEPTION 'Insufficient loyalty points balance' USING ERRCODE = 'P0001';
  END IF;

  v_discount := p_points::bigint * v_program.paise_per_point;
  IF v_discount > 2000000000 THEN
    RAISE EXCEPTION 'Redemption discount exceeds limit' USING ERRCODE = '22003';
  END IF;

  v_balance := v_account.balance - p_points;
  UPDATE public.loyalty_accounts
  SET balance = v_balance, updated_at = now()
  WHERE id = v_account.id;

  INSERT INTO public.loyalty_transactions(
    restaurant_id, account_id, customer_id, bill_id, type, points, balance_after, idempotency_key, reason, created_by
  )
  VALUES (
    p_restaurant_id, v_account.id, v_customer.id, NULL, 'REDEEM', p_points, v_balance, p_idempotency_key,
    coalesce(v_clean_reason, 'Redeemed at counter'), v_user_id
  )
  RETURNING id INTO v_tx_id;

  RETURN QUERY SELECT v_tx_id, v_customer.id, v_customer.name, p_points, v_discount::integer, v_balance;
END;
$$;--> statement-breakpoint

CREATE OR REPLACE FUNCTION public.adjust_loyalty_points(
  p_restaurant_id uuid,
  p_customer_id uuid,
  p_type public.loyalty_transaction_type,
  p_points integer,
  p_direction text,
  p_reason text,
  p_idempotency_key uuid
)
RETURNS TABLE(
  transaction_id uuid,
  balance_after integer
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_user_id uuid := auth.uid();
  v_existing public.loyalty_transactions%ROWTYPE;
  v_account_id uuid;
  v_balance integer;
  v_tx_id uuid;
  v_clean_reason text := nullif(trim(coalesce(p_reason, '')), '');
  v_dir text := upper(trim(coalesce(p_direction, '')));
BEGIN
  IF v_user_id IS NULL OR NOT public.current_user_has_role(p_restaurant_id, ARRAY['OWNER','MANAGER']::public.member_role[]) THEN
    RAISE EXCEPTION 'Restaurant manager access required' USING ERRCODE = '42501';
  END IF;
  IF p_idempotency_key IS NULL THEN
    RAISE EXCEPTION 'Idempotency key required' USING ERRCODE = '22023';
  END IF;
  IF p_type NOT IN ('ADJUSTMENT', 'REFUND', 'BONUS') THEN
    RAISE EXCEPTION 'Transaction type is not allowed for manual adjustment' USING ERRCODE = '22023';
  END IF;
  IF v_dir NOT IN ('CREDIT', 'DEBIT') THEN
    RAISE EXCEPTION 'Adjustment direction must be CREDIT or DEBIT' USING ERRCODE = '22023';
  END IF;
  IF p_type = 'BONUS' AND v_dir <> 'CREDIT' THEN
    RAISE EXCEPTION 'Bonus transactions must be credits' USING ERRCODE = '22023';
  END IF;
  IF p_points IS NULL OR p_points <= 0 OR p_points > 1000000 THEN
    RAISE EXCEPTION 'Points value is invalid' USING ERRCODE = '22023';
  END IF;
  IF v_clean_reason IS NULL OR length(v_clean_reason) < 3 OR length(v_clean_reason) > 280 THEN
    RAISE EXCEPTION 'Provide a brief reason (3-280 characters)' USING ERRCODE = '22023';
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM public.customers c
    WHERE c.id = p_customer_id AND c.restaurant_id = p_restaurant_id
  ) THEN
    RAISE EXCEPTION 'Customer not found in this restaurant' USING ERRCODE = 'P0001';
  END IF;

  SELECT lt.* INTO v_existing
  FROM public.loyalty_transactions lt
  WHERE lt.restaurant_id = p_restaurant_id
    AND lt.idempotency_key = p_idempotency_key;
  IF FOUND THEN
    RETURN QUERY SELECT v_existing.id, v_existing.balance_after;
    RETURN;
  END IF;

  INSERT INTO public.loyalty_accounts(restaurant_id, customer_id, balance)
  VALUES (p_restaurant_id, p_customer_id, 0)
  ON CONFLICT (restaurant_id, customer_id) DO NOTHING;

  SELECT la.id, la.balance INTO v_account_id, v_balance
  FROM public.loyalty_accounts la
  WHERE la.restaurant_id = p_restaurant_id AND la.customer_id = p_customer_id
  FOR UPDATE;

  IF v_dir = 'CREDIT' THEN
    IF v_balance::bigint + p_points > 2147483647 THEN
      RAISE EXCEPTION 'Loyalty balance limit exceeded' USING ERRCODE = '22003';
    END IF;
    v_balance := v_balance + p_points;
  ELSE
    IF v_balance < p_points THEN
      RAISE EXCEPTION 'Insufficient loyalty points balance for debit' USING ERRCODE = 'P0001';
    END IF;
    v_balance := v_balance - p_points;
  END IF;

  UPDATE public.loyalty_accounts
  SET balance = v_balance, updated_at = now()
  WHERE id = v_account_id;

  INSERT INTO public.loyalty_transactions(
    restaurant_id, account_id, customer_id, bill_id, type, points, balance_after, idempotency_key, reason, created_by
  )
  VALUES (
    p_restaurant_id, v_account_id, p_customer_id, NULL, p_type, p_points, v_balance, p_idempotency_key, v_clean_reason, v_user_id
  )
  RETURNING id INTO v_tx_id;

  RETURN QUERY SELECT v_tx_id, v_balance;
END;
$$;--> statement-breakpoint

REVOKE ALL ON FUNCTION public.prevent_loyalty_transaction_mutation() FROM PUBLIC, anon, authenticated;--> statement-breakpoint
REVOKE ALL ON FUNCTION public.redeem_loyalty_points(uuid, uuid, text, integer, uuid, text) FROM PUBLIC, anon;--> statement-breakpoint
GRANT EXECUTE ON FUNCTION public.redeem_loyalty_points(uuid, uuid, text, integer, uuid, text) TO authenticated;--> statement-breakpoint
REVOKE ALL ON FUNCTION public.adjust_loyalty_points(uuid, uuid, public.loyalty_transaction_type, integer, text, text, uuid) FROM PUBLIC, anon;--> statement-breakpoint
GRANT EXECUTE ON FUNCTION public.adjust_loyalty_points(uuid, uuid, public.loyalty_transaction_type, integer, text, text, uuid) TO authenticated;
