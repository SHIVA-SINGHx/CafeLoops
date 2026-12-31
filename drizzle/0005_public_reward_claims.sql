CREATE TABLE "claim_rate_limits" (
	"fingerprint" text NOT NULL,
	"bucket_start" timestamp with time zone NOT NULL,
	"hit_count" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "claim_rate_limits_pk" PRIMARY KEY("fingerprint","bucket_start"),
	CONSTRAINT "claim_rate_limits_hit_count_check" CHECK ("claim_rate_limits"."hit_count" >= 0)
);
--> statement-breakpoint
CREATE TABLE "reward_claims" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"restaurant_id" uuid NOT NULL,
	"branch_id" uuid NOT NULL,
	"table_id" uuid NOT NULL,
	"customer_id" uuid NOT NULL,
	"campaign_id" uuid NOT NULL,
	"reward_rule_id" uuid,
	"coupon_id" uuid,
	"idempotency_key" uuid NOT NULL,
	"outcome_type" "reward_type",
	"outcome_label" text NOT NULL,
	"outcome_value" integer,
	"minimum_bill_paise" integer,
	"maximum_discount_paise" integer,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "reward_claims_outcome_value_check" CHECK ("reward_claims"."outcome_value" IS NULL OR "reward_claims"."outcome_value" > 0)
);
--> statement-breakpoint
ALTER TABLE "reward_claims" ADD CONSTRAINT "reward_claims_branch_tenant_fk" FOREIGN KEY ("branch_id","restaurant_id") REFERENCES "public"."branches"("id","restaurant_id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reward_claims" ADD CONSTRAINT "reward_claims_table_branch_fk" FOREIGN KEY ("table_id","branch_id") REFERENCES "public"."dining_tables"("id","branch_id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reward_claims" ADD CONSTRAINT "reward_claims_customer_tenant_fk" FOREIGN KEY ("customer_id","restaurant_id") REFERENCES "public"."customers"("id","restaurant_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reward_claims" ADD CONSTRAINT "reward_claims_campaign_tenant_fk" FOREIGN KEY ("campaign_id","restaurant_id") REFERENCES "public"."campaigns"("id","restaurant_id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reward_claims" ADD CONSTRAINT "reward_claims_reward_campaign_fk" FOREIGN KEY ("reward_rule_id","campaign_id") REFERENCES "public"."reward_rules"("id","campaign_id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reward_claims" ADD CONSTRAINT "reward_claims_coupon_tenant_fk" FOREIGN KEY ("coupon_id","restaurant_id") REFERENCES "public"."coupons"("id","restaurant_id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "reward_claims_id_restaurant_uq" ON "reward_claims" USING btree ("id","restaurant_id");--> statement-breakpoint
CREATE UNIQUE INDEX "reward_claims_idempotency_uq" ON "reward_claims" USING btree ("restaurant_id","idempotency_key");--> statement-breakpoint
CREATE UNIQUE INDEX "reward_claims_coupon_uq" ON "reward_claims" USING btree ("coupon_id") WHERE "reward_claims"."coupon_id" IS NOT NULL;--> statement-breakpoint
CREATE INDEX "reward_claims_customer_campaign_idx" ON "reward_claims" USING btree ("restaurant_id","customer_id","campaign_id");
--> statement-breakpoint
ALTER TABLE public.reward_claims ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE public.claim_rate_limits ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE POLICY reward_claims_read_management ON public.reward_claims FOR SELECT TO authenticated USING (public.current_user_has_role(restaurant_id, ARRAY['OWNER','MANAGER']::public.member_role[]));--> statement-breakpoint
REVOKE ALL ON public.claim_rate_limits FROM PUBLIC, anon, authenticated;--> statement-breakpoint
CREATE OR REPLACE FUNCTION public.claim_public_reward(
  p_slug text,
  p_name text,
  p_phone_normalized text,
  p_date_of_birth date,
  p_marketing_opt_in boolean,
  p_idempotency_key uuid,
  p_client_fingerprint text
)
RETURNS TABLE(
  restaurant_name text,
  campaign_name text,
  reward_type public.reward_type,
  reward_label text,
  reward_value integer,
  minimum_bill_paise integer,
  maximum_discount_paise integer,
  coupon_code text
)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp, extensions AS $$
DECLARE
  v_restaurant_id uuid;
  v_branch_id uuid;
  v_table_id uuid;
  v_restaurant_name text;
  v_campaign_id uuid;
  v_campaign_name text;
  v_per_customer_limit integer;
  v_quota integer;
  v_issued_count integer;
  v_campaign_ends_at timestamptz;
  v_customer_id uuid;
  v_existing public.reward_claims%ROWTYPE;
  v_rate_count integer;
  v_bucket timestamptz := date_trunc('minute', now());
  v_total_probability integer;
  v_random_bytes bytea;
  v_random_value bigint;
  v_draw integer;
  v_cumulative integer := 0;
  v_rule public.reward_rules%ROWTYPE;
  v_selected_rule public.reward_rules%ROWTYPE;
  v_coupon_code text;
  v_reward_type public.reward_type;
  v_reward_label text := 'No reward this time';
  v_reward_value integer;
  v_minimum_bill integer;
  v_maximum_discount integer;
BEGIN
  IF p_slug !~ '^[a-f0-9]{48}$'
    OR length(trim(p_name)) NOT BETWEEN 2 AND 120
    OR p_phone_normalized !~ '^\+[1-9][0-9]{7,14}$'
    OR p_idempotency_key IS NULL
    OR p_client_fingerprint !~ '^[a-f0-9]{64}$' THEN
    RAISE EXCEPTION 'Claim details are invalid' USING ERRCODE = '22023';
  END IF;

  SELECT q.restaurant_id, q.branch_id, q.table_id, r.name
  INTO v_restaurant_id, v_branch_id, v_table_id, v_restaurant_name
  FROM public.qr_codes q
  JOIN public.restaurants r ON r.id = q.restaurant_id
  JOIN public.branches b ON b.id = q.branch_id AND b.restaurant_id = q.restaurant_id AND b.active
  JOIN public.dining_tables t ON t.id = q.table_id AND t.branch_id = q.branch_id AND t.restaurant_id = q.restaurant_id AND t.active
  WHERE q.public_slug = p_slug AND q.active;
  IF v_restaurant_id IS NULL THEN RAISE EXCEPTION 'This table link is not active' USING ERRCODE = '22023'; END IF;

  SELECT rc.* INTO v_existing
  FROM public.reward_claims rc
  JOIN public.customers cu ON cu.id = rc.customer_id AND cu.restaurant_id = rc.restaurant_id
  WHERE rc.restaurant_id = v_restaurant_id AND rc.idempotency_key = p_idempotency_key
    AND cu.phone_normalized = p_phone_normalized;
  IF FOUND THEN
    SELECT c.name, rc.outcome_type, rc.outcome_label, rc.outcome_value, rc.minimum_bill_paise, rc.maximum_discount_paise, cp.code
    INTO v_campaign_name, v_reward_type, v_reward_label, v_reward_value, v_minimum_bill, v_maximum_discount, v_coupon_code
    FROM public.reward_claims rc
    JOIN public.campaigns c ON c.id = rc.campaign_id AND c.restaurant_id = rc.restaurant_id
    LEFT JOIN public.coupons cp ON cp.id = rc.coupon_id AND cp.restaurant_id = rc.restaurant_id
    WHERE rc.id = v_existing.id;
    RETURN QUERY SELECT v_restaurant_name, v_campaign_name, v_reward_type, v_reward_label, v_reward_value, v_minimum_bill, v_maximum_discount, v_coupon_code;
    RETURN;
  END IF;

  INSERT INTO public.claim_rate_limits(fingerprint, bucket_start, hit_count)
  VALUES (p_client_fingerprint, v_bucket, 1)
  ON CONFLICT (fingerprint, bucket_start) DO UPDATE
    SET hit_count = public.claim_rate_limits.hit_count + 1
  RETURNING hit_count INTO v_rate_count;
  IF v_rate_count > 5 THEN RAISE EXCEPTION 'Too many claim attempts' USING ERRCODE = 'P0001'; END IF;

  SELECT c.id, c.name, c.per_customer_limit, c.quota, c.issued_count, c.ends_at
  INTO v_campaign_id, v_campaign_name, v_per_customer_limit, v_quota, v_issued_count, v_campaign_ends_at
  FROM public.campaigns c
  WHERE c.restaurant_id = v_restaurant_id AND c.status = 'ACTIVE'
    AND (c.starts_at IS NULL OR c.starts_at <= now()) AND (c.ends_at IS NULL OR c.ends_at > now())
  ORDER BY c.created_at DESC
  LIMIT 1 FOR UPDATE;
  IF v_campaign_id IS NULL THEN RAISE EXCEPTION 'No active reward campaign is available' USING ERRCODE = 'P0001'; END IF;

  SELECT rc.* INTO v_existing
  FROM public.reward_claims rc
  JOIN public.customers cu ON cu.id = rc.customer_id AND cu.restaurant_id = rc.restaurant_id
  WHERE rc.restaurant_id = v_restaurant_id AND rc.idempotency_key = p_idempotency_key
    AND cu.phone_normalized = p_phone_normalized;
  IF FOUND THEN
    SELECT c.name, rc.outcome_type, rc.outcome_label, rc.outcome_value, rc.minimum_bill_paise, rc.maximum_discount_paise, cp.code
    INTO v_campaign_name, v_reward_type, v_reward_label, v_reward_value, v_minimum_bill, v_maximum_discount, v_coupon_code
    FROM public.reward_claims rc
    JOIN public.campaigns c ON c.id = rc.campaign_id AND c.restaurant_id = rc.restaurant_id
    LEFT JOIN public.coupons cp ON cp.id = rc.coupon_id AND cp.restaurant_id = rc.restaurant_id
    WHERE rc.id = v_existing.id;
    RETURN QUERY SELECT v_restaurant_name, v_campaign_name, v_reward_type, v_reward_label, v_reward_value, v_minimum_bill, v_maximum_discount, v_coupon_code;
    RETURN;
  END IF;

  INSERT INTO public.customers(restaurant_id, name, phone_normalized, date_of_birth)
  VALUES (v_restaurant_id, trim(p_name), p_phone_normalized, p_date_of_birth)
  ON CONFLICT (restaurant_id, phone_normalized) DO UPDATE
    SET name = excluded.name, date_of_birth = coalesce(excluded.date_of_birth, public.customers.date_of_birth), updated_at = now()
  RETURNING id INTO v_customer_id;

  IF (SELECT count(*) FROM public.reward_claims rc WHERE rc.restaurant_id = v_restaurant_id AND rc.customer_id = v_customer_id AND rc.campaign_id = v_campaign_id) >= v_per_customer_limit THEN
    RAISE EXCEPTION 'This customer has reached the claim limit' USING ERRCODE = 'P0001';
  END IF;

  INSERT INTO public.marketing_consents(restaurant_id, customer_id, purpose, status, source)
  VALUES (v_restaurant_id, v_customer_id, 'WHATSAPP_PROMOTIONS', CASE WHEN p_marketing_opt_in THEN 'GRANTED' ELSE 'WITHDRAWN' END, 'PUBLIC_QR');

  SELECT coalesce(sum(rr.probability_bps), 0) INTO v_total_probability
  FROM public.reward_rules rr WHERE rr.restaurant_id = v_restaurant_id AND rr.campaign_id = v_campaign_id AND rr.active;
  IF v_total_probability <= 0 OR v_total_probability > 10000 THEN
    RAISE EXCEPTION 'Campaign reward probabilities are not configured correctly' USING ERRCODE = 'P0001';
  END IF;

  LOOP
    v_random_bytes := extensions.gen_random_bytes(4);
    v_random_value := get_byte(v_random_bytes, 0)::bigint * 16777216
      + get_byte(v_random_bytes, 1)::bigint * 65536
      + get_byte(v_random_bytes, 2)::bigint * 256
      + get_byte(v_random_bytes, 3)::bigint;
    EXIT WHEN v_random_value < 4294960000;
  END LOOP;
  v_draw := (v_random_value % 10000)::integer;
  IF v_issued_count < coalesce(v_quota, 2147483647) THEN
    FOR v_rule IN SELECT * FROM public.reward_rules rr
      WHERE rr.restaurant_id = v_restaurant_id AND rr.campaign_id = v_campaign_id AND rr.active
      ORDER BY rr.id
    LOOP
      v_cumulative := v_cumulative + v_rule.probability_bps;
      IF v_draw < v_cumulative THEN v_selected_rule := v_rule; EXIT; END IF;
    END LOOP;
  END IF;

  IF v_selected_rule.id IS NOT NULL THEN
    v_reward_type := v_selected_rule.reward_type;
    v_reward_label := v_selected_rule.label;
    v_reward_value := v_selected_rule.value;
    v_minimum_bill := v_selected_rule.minimum_bill_paise;
    v_maximum_discount := v_selected_rule.maximum_discount_paise;
    v_coupon_code := encode(extensions.gen_random_bytes(16), 'hex');
    INSERT INTO public.coupons(restaurant_id, customer_id, campaign_id, reward_rule_id, code, status, reward_snapshot, expires_at)
    VALUES (v_restaurant_id, v_customer_id, v_campaign_id, v_selected_rule.id, v_coupon_code, 'ACTIVE',
      jsonb_build_object('type', v_reward_type, 'label', v_reward_label, 'value', v_reward_value,
        'minimumBillPaise', v_minimum_bill, 'maximumDiscountPaise', v_maximum_discount), v_campaign_ends_at);
    UPDATE public.campaigns SET issued_count = issued_count + 1 WHERE id = v_campaign_id AND restaurant_id = v_restaurant_id;
  END IF;

  INSERT INTO public.reward_claims(restaurant_id, branch_id, table_id, customer_id, campaign_id, reward_rule_id, coupon_id,
    idempotency_key, outcome_type, outcome_label, outcome_value, minimum_bill_paise, maximum_discount_paise)
  SELECT v_restaurant_id, v_branch_id, v_table_id, v_customer_id, v_campaign_id, v_selected_rule.id,
    cp.id, p_idempotency_key, v_reward_type, v_reward_label, v_reward_value, v_minimum_bill, v_maximum_discount
  FROM (SELECT 1) one LEFT JOIN public.coupons cp ON cp.restaurant_id = v_restaurant_id AND cp.code = v_coupon_code;

  RETURN QUERY SELECT v_restaurant_name, v_campaign_name, v_reward_type, v_reward_label, v_reward_value, v_minimum_bill, v_maximum_discount, v_coupon_code;
END;
$$;--> statement-breakpoint
REVOKE ALL ON FUNCTION public.claim_public_reward(text, text, text, date, boolean, uuid, text) FROM PUBLIC, anon, authenticated;--> statement-breakpoint
GRANT EXECUTE ON FUNCTION public.claim_public_reward(text, text, text, date, boolean, uuid, text) TO service_role;
--> statement-breakpoint
CREATE OR REPLACE FUNCTION public.create_reward_campaign(
  p_restaurant_id uuid,
  p_name text,
  p_starts_at timestamptz,
  p_ends_at timestamptz,
  p_quota integer,
  p_per_customer_limit integer,
  p_reward_rules jsonb
)
RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE v_campaign_id uuid; v_probability_sum integer; v_status public.campaign_status;
BEGIN
  IF NOT public.current_user_has_role(p_restaurant_id, ARRAY['OWNER','MANAGER']::public.member_role[]) THEN
    RAISE EXCEPTION 'Restaurant manager access required' USING ERRCODE = '42501';
  END IF;
  IF length(trim(p_name)) NOT BETWEEN 2 AND 120 OR p_per_customer_limit NOT BETWEEN 1 AND 100
    OR (p_quota IS NOT NULL AND p_quota < 1)
    OR (p_starts_at IS NOT NULL AND p_ends_at IS NOT NULL AND p_ends_at <= p_starts_at)
    OR jsonb_typeof(p_reward_rules) <> 'array' OR jsonb_array_length(p_reward_rules) NOT BETWEEN 1 AND 20 THEN
    RAISE EXCEPTION 'Campaign details are invalid' USING ERRCODE = '22023';
  END IF;
  IF EXISTS (
    SELECT 1 FROM jsonb_to_recordset(p_reward_rules) AS x(reward_type text, label text, value integer, probability_bps integer, minimum_bill_paise integer, maximum_discount_paise integer)
    WHERE x.reward_type NOT IN ('PERCENTAGE','FIXED','FREE_ITEM','CUSTOM')
      OR length(trim(coalesce(x.label,''))) NOT BETWEEN 2 AND 120
      OR x.probability_bps NOT BETWEEN 1 AND 10000
      OR (x.reward_type IN ('PERCENTAGE','FIXED') AND coalesce(x.value,0) <= 0)
      OR (x.reward_type = 'PERCENTAGE' AND x.value > 100)
      OR (x.minimum_bill_paise IS NOT NULL AND x.minimum_bill_paise < 0)
      OR (x.maximum_discount_paise IS NOT NULL AND x.maximum_discount_paise <= 0)
  ) THEN RAISE EXCEPTION 'One or more reward rules are invalid' USING ERRCODE = '22023'; END IF;
  SELECT sum(x.probability_bps) INTO v_probability_sum
  FROM jsonb_to_recordset(p_reward_rules) AS x(reward_type text, label text, value integer, probability_bps integer, minimum_bill_paise integer, maximum_discount_paise integer);
  IF v_probability_sum NOT BETWEEN 1 AND 10000 THEN
    RAISE EXCEPTION 'Reward probabilities must total at most 100 percent' USING ERRCODE = '22023';
  END IF;
  v_status := CASE WHEN p_starts_at IS NOT NULL AND p_starts_at > now() THEN 'SCHEDULED'::public.campaign_status ELSE 'ACTIVE'::public.campaign_status END;
  INSERT INTO public.campaigns(restaurant_id, name, status, starts_at, ends_at, quota, per_customer_limit)
  VALUES (p_restaurant_id, trim(p_name), v_status, p_starts_at, p_ends_at, p_quota, p_per_customer_limit)
  RETURNING id INTO v_campaign_id;
  INSERT INTO public.reward_rules(restaurant_id, campaign_id, reward_type, label, value, probability_bps, minimum_bill_paise, maximum_discount_paise)
  SELECT p_restaurant_id, v_campaign_id, x.reward_type::public.reward_type, trim(x.label), x.value, x.probability_bps, x.minimum_bill_paise, x.maximum_discount_paise
  FROM jsonb_to_recordset(p_reward_rules) AS x(reward_type text, label text, value integer, probability_bps integer, minimum_bill_paise integer, maximum_discount_paise integer);
  RETURN v_campaign_id;
END;
$$;--> statement-breakpoint
REVOKE ALL ON FUNCTION public.create_reward_campaign(uuid, text, timestamptz, timestamptz, integer, integer, jsonb) FROM PUBLIC, anon;--> statement-breakpoint
GRANT EXECUTE ON FUNCTION public.create_reward_campaign(uuid, text, timestamptz, timestamptz, integer, integer, jsonb) TO authenticated;
