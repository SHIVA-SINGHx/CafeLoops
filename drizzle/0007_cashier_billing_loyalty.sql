CREATE TYPE "public"."loyalty_transaction_type" AS ENUM('EARN', 'REDEEM', 'BONUS', 'REFUND', 'ADJUSTMENT', 'EXPIRY');--> statement-breakpoint
CREATE TABLE "bills" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"restaurant_id" uuid NOT NULL,
	"branch_id" uuid NOT NULL,
	"customer_id" uuid NOT NULL,
	"coupon_id" uuid NOT NULL,
	"cashier_user_id" uuid NOT NULL,
	"idempotency_key" uuid NOT NULL,
	"bill_total_paise" integer NOT NULL,
	"discount_paise" integer NOT NULL,
	"net_paise" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "bills_amounts_check" CHECK ("bills"."bill_total_paise" > 0 AND "bills"."discount_paise" >= 0 AND "bills"."discount_paise" <= "bills"."bill_total_paise" AND "bills"."net_paise" = "bills"."bill_total_paise" - "bills"."discount_paise")
);
--> statement-breakpoint
CREATE TABLE "loyalty_accounts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"restaurant_id" uuid NOT NULL,
	"customer_id" uuid NOT NULL,
	"balance" integer DEFAULT 0 NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "loyalty_accounts_balance_check" CHECK ("loyalty_accounts"."balance" >= 0)
);
--> statement-breakpoint
CREATE TABLE "loyalty_programs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"restaurant_id" uuid NOT NULL,
	"active" boolean DEFAULT false NOT NULL,
	"earn_spend_paise" integer NOT NULL,
	"earn_points" integer NOT NULL,
	"welcome_points" integer DEFAULT 0 NOT NULL,
	"redemption_threshold" integer NOT NULL,
	"paise_per_point" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "loyalty_programs_values_check" CHECK ("loyalty_programs"."earn_spend_paise" > 0 AND "loyalty_programs"."earn_points" > 0 AND "loyalty_programs"."welcome_points" >= 0 AND "loyalty_programs"."redemption_threshold" > 0 AND "loyalty_programs"."paise_per_point" > 0)
);
--> statement-breakpoint
CREATE TABLE "loyalty_transactions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"restaurant_id" uuid NOT NULL,
	"account_id" uuid NOT NULL,
	"customer_id" uuid NOT NULL,
	"bill_id" uuid,
	"type" "loyalty_transaction_type" NOT NULL,
	"points" integer NOT NULL,
	"balance_after" integer NOT NULL,
	"idempotency_key" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "loyalty_transactions_points_check" CHECK ("loyalty_transactions"."points" > 0 AND "loyalty_transactions"."balance_after" >= 0)
);
--> statement-breakpoint
CREATE TABLE "redemptions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"restaurant_id" uuid NOT NULL,
	"branch_id" uuid NOT NULL,
	"coupon_id" uuid NOT NULL,
	"bill_id" uuid NOT NULL,
	"cashier_user_id" uuid NOT NULL,
	"redeemed_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "visits" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"restaurant_id" uuid NOT NULL,
	"branch_id" uuid NOT NULL,
	"customer_id" uuid NOT NULL,
	"bill_id" uuid NOT NULL,
	"verified_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX "bills_id_restaurant_uq" ON "bills" USING btree ("id","restaurant_id");--> statement-breakpoint
CREATE UNIQUE INDEX "loyalty_accounts_id_restaurant_uq" ON "loyalty_accounts" USING btree ("id","restaurant_id");--> statement-breakpoint
ALTER TABLE "bills" ADD CONSTRAINT "bills_branch_tenant_fk" FOREIGN KEY ("branch_id","restaurant_id") REFERENCES "public"."branches"("id","restaurant_id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bills" ADD CONSTRAINT "bills_customer_tenant_fk" FOREIGN KEY ("customer_id","restaurant_id") REFERENCES "public"."customers"("id","restaurant_id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bills" ADD CONSTRAINT "bills_coupon_tenant_fk" FOREIGN KEY ("coupon_id","restaurant_id") REFERENCES "public"."coupons"("id","restaurant_id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "loyalty_accounts" ADD CONSTRAINT "loyalty_accounts_customer_tenant_fk" FOREIGN KEY ("customer_id","restaurant_id") REFERENCES "public"."customers"("id","restaurant_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "loyalty_programs" ADD CONSTRAINT "loyalty_programs_restaurant_id_restaurants_id_fk" FOREIGN KEY ("restaurant_id") REFERENCES "public"."restaurants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "loyalty_transactions" ADD CONSTRAINT "loyalty_transactions_account_tenant_fk" FOREIGN KEY ("account_id","restaurant_id") REFERENCES "public"."loyalty_accounts"("id","restaurant_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "loyalty_transactions" ADD CONSTRAINT "loyalty_transactions_customer_tenant_fk" FOREIGN KEY ("customer_id","restaurant_id") REFERENCES "public"."customers"("id","restaurant_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "loyalty_transactions" ADD CONSTRAINT "loyalty_transactions_bill_tenant_fk" FOREIGN KEY ("bill_id","restaurant_id") REFERENCES "public"."bills"("id","restaurant_id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "redemptions" ADD CONSTRAINT "redemptions_branch_tenant_fk" FOREIGN KEY ("branch_id","restaurant_id") REFERENCES "public"."branches"("id","restaurant_id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "redemptions" ADD CONSTRAINT "redemptions_coupon_tenant_fk" FOREIGN KEY ("coupon_id","restaurant_id") REFERENCES "public"."coupons"("id","restaurant_id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "redemptions" ADD CONSTRAINT "redemptions_bill_tenant_fk" FOREIGN KEY ("bill_id","restaurant_id") REFERENCES "public"."bills"("id","restaurant_id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "visits" ADD CONSTRAINT "visits_branch_tenant_fk" FOREIGN KEY ("branch_id","restaurant_id") REFERENCES "public"."branches"("id","restaurant_id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "visits" ADD CONSTRAINT "visits_customer_tenant_fk" FOREIGN KEY ("customer_id","restaurant_id") REFERENCES "public"."customers"("id","restaurant_id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "visits" ADD CONSTRAINT "visits_bill_tenant_fk" FOREIGN KEY ("bill_id","restaurant_id") REFERENCES "public"."bills"("id","restaurant_id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "bills_idempotency_uq" ON "bills" USING btree ("restaurant_id","idempotency_key");--> statement-breakpoint
CREATE INDEX "bills_branch_created_idx" ON "bills" USING btree ("restaurant_id","branch_id","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "loyalty_accounts_customer_uq" ON "loyalty_accounts" USING btree ("restaurant_id","customer_id");--> statement-breakpoint
CREATE UNIQUE INDEX "loyalty_programs_id_restaurant_uq" ON "loyalty_programs" USING btree ("id","restaurant_id");--> statement-breakpoint
CREATE UNIQUE INDEX "loyalty_programs_one_active_uq" ON "loyalty_programs" USING btree ("restaurant_id") WHERE "loyalty_programs"."active";--> statement-breakpoint
CREATE UNIQUE INDEX "loyalty_transactions_id_restaurant_uq" ON "loyalty_transactions" USING btree ("id","restaurant_id");--> statement-breakpoint
CREATE UNIQUE INDEX "loyalty_transactions_idempotency_uq" ON "loyalty_transactions" USING btree ("restaurant_id","idempotency_key");--> statement-breakpoint
CREATE INDEX "loyalty_transactions_account_time_idx" ON "loyalty_transactions" USING btree ("restaurant_id","account_id","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "redemptions_id_restaurant_uq" ON "redemptions" USING btree ("id","restaurant_id");--> statement-breakpoint
CREATE UNIQUE INDEX "redemptions_coupon_uq" ON "redemptions" USING btree ("coupon_id");--> statement-breakpoint
CREATE UNIQUE INDEX "redemptions_bill_uq" ON "redemptions" USING btree ("bill_id");--> statement-breakpoint
CREATE INDEX "redemptions_branch_time_idx" ON "redemptions" USING btree ("restaurant_id","branch_id","redeemed_at");--> statement-breakpoint
CREATE UNIQUE INDEX "visits_id_restaurant_uq" ON "visits" USING btree ("id","restaurant_id");--> statement-breakpoint
CREATE UNIQUE INDEX "visits_bill_uq" ON "visits" USING btree ("bill_id");--> statement-breakpoint
CREATE INDEX "visits_customer_time_idx" ON "visits" USING btree ("restaurant_id","customer_id","verified_at");
--> statement-breakpoint
ALTER TABLE public.bills ADD CONSTRAINT bills_cashier_auth_user_fk FOREIGN KEY (cashier_user_id) REFERENCES auth.users(id) ON DELETE RESTRICT;--> statement-breakpoint
ALTER TABLE public.redemptions ADD CONSTRAINT redemptions_cashier_auth_user_fk FOREIGN KEY (cashier_user_id) REFERENCES auth.users(id) ON DELETE RESTRICT;--> statement-breakpoint
ALTER TABLE public.bills ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE public.redemptions ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE public.visits ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE public.loyalty_programs ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE public.loyalty_accounts ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE public.loyalty_transactions ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE POLICY bills_read_scoped ON public.bills FOR SELECT TO authenticated USING (public.current_user_has_role(restaurant_id, ARRAY['OWNER','MANAGER']::public.member_role[]) OR public.current_user_has_branch(restaurant_id, branch_id));--> statement-breakpoint
CREATE POLICY redemptions_read_scoped ON public.redemptions FOR SELECT TO authenticated USING (public.current_user_has_role(restaurant_id, ARRAY['OWNER','MANAGER']::public.member_role[]) OR public.current_user_has_branch(restaurant_id, branch_id));--> statement-breakpoint
CREATE POLICY visits_read_management ON public.visits FOR SELECT TO authenticated USING (public.current_user_has_role(restaurant_id, ARRAY['OWNER','MANAGER']::public.member_role[]));--> statement-breakpoint
CREATE POLICY loyalty_programs_read_management ON public.loyalty_programs FOR SELECT TO authenticated USING (public.current_user_has_role(restaurant_id, ARRAY['OWNER','MANAGER']::public.member_role[]));--> statement-breakpoint
CREATE POLICY loyalty_accounts_read_management ON public.loyalty_accounts FOR SELECT TO authenticated USING (public.current_user_has_role(restaurant_id, ARRAY['OWNER','MANAGER']::public.member_role[]));--> statement-breakpoint
CREATE POLICY loyalty_transactions_read_management ON public.loyalty_transactions FOR SELECT TO authenticated USING (public.current_user_has_role(restaurant_id, ARRAY['OWNER','MANAGER']::public.member_role[]));--> statement-breakpoint
CREATE OR REPLACE FUNCTION public.configure_loyalty_program(
  p_restaurant_id uuid, p_earn_spend_paise integer, p_earn_points integer,
  p_welcome_points integer, p_redemption_threshold integer, p_paise_per_point integer
)
RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE v_program_id uuid;
BEGIN
  IF NOT public.current_user_has_role(p_restaurant_id, ARRAY['OWNER','MANAGER']::public.member_role[]) THEN
    RAISE EXCEPTION 'Restaurant manager access required' USING ERRCODE = '42501';
  END IF;
  IF p_earn_spend_paise <= 0 OR p_earn_points <= 0 OR p_welcome_points < 0 OR p_redemption_threshold <= 0 OR p_paise_per_point <= 0 THEN
    RAISE EXCEPTION 'Loyalty settings are invalid' USING ERRCODE = '22023';
  END IF;
  UPDATE public.loyalty_programs SET active=false WHERE restaurant_id=p_restaurant_id AND active;
  INSERT INTO public.loyalty_programs(restaurant_id, active, earn_spend_paise, earn_points, welcome_points, redemption_threshold, paise_per_point)
  VALUES (p_restaurant_id, true, p_earn_spend_paise, p_earn_points, p_welcome_points, p_redemption_threshold, p_paise_per_point)
  RETURNING id INTO v_program_id;
  RETURN v_program_id;
END;
$$;--> statement-breakpoint
REVOKE ALL ON FUNCTION public.configure_loyalty_program(uuid, integer, integer, integer, integer, integer) FROM PUBLIC, anon;--> statement-breakpoint
GRANT EXECUTE ON FUNCTION public.configure_loyalty_program(uuid, integer, integer, integer, integer, integer) TO authenticated;--> statement-breakpoint
CREATE OR REPLACE FUNCTION public.quote_coupon(p_code text, p_branch_id uuid, p_bill_total_paise integer)
RETURNS TABLE(restaurant_id uuid, branch_id uuid, coupon_id uuid, customer_id uuid, customer_name text, reward_label text,
  bill_total_paise integer, discount_paise integer, net_paise integer, minimum_bill_paise integer, expires_at timestamptz)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE v_coupon public.coupons%ROWTYPE; v_branch public.branches%ROWTYPE; v_discount bigint; v_value integer; v_minimum integer; v_maximum integer; v_type text; v_label text; v_customer_name text;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Authentication required' USING ERRCODE = '42501'; END IF;
  IF p_bill_total_paise <= 0 OR p_bill_total_paise > 2000000000 THEN RAISE EXCEPTION 'Bill amount is invalid' USING ERRCODE = '22023'; END IF;
  SELECT c.* INTO v_coupon FROM public.coupons c WHERE upper(c.code)=upper(trim(p_code)) FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Coupon not found' USING ERRCODE = 'P0001'; END IF;
  IF NOT public.current_user_has_role(v_coupon.restaurant_id, ARRAY['OWNER','MANAGER']::public.member_role[])
    AND NOT public.current_user_has_branch(v_coupon.restaurant_id, p_branch_id) THEN
    RAISE EXCEPTION 'Branch access denied' USING ERRCODE = '42501';
  END IF;
  SELECT b.* INTO v_branch FROM public.branches b WHERE b.id=p_branch_id AND b.restaurant_id=v_coupon.restaurant_id AND b.active;
  IF NOT FOUND THEN RAISE EXCEPTION 'Branch is unavailable' USING ERRCODE = 'P0001'; END IF;
  IF v_coupon.status <> 'ACTIVE' THEN RAISE EXCEPTION 'Coupon is not active' USING ERRCODE = 'P0001'; END IF;
  IF v_coupon.expires_at IS NOT NULL AND v_coupon.expires_at <= now() THEN RAISE EXCEPTION 'Coupon has expired' USING ERRCODE = 'P0001'; END IF;
  v_type := v_coupon.reward_snapshot->>'type';
  v_label := v_coupon.reward_snapshot->>'label';
  v_value := nullif(v_coupon.reward_snapshot->>'value','')::integer;
  v_minimum := nullif(v_coupon.reward_snapshot->>'minimumBillPaise','')::integer;
  v_maximum := nullif(v_coupon.reward_snapshot->>'maximumDiscountPaise','')::integer;
  IF v_minimum IS NOT NULL AND p_bill_total_paise < v_minimum THEN RAISE EXCEPTION 'Minimum bill is not met' USING ERRCODE = 'P0001'; END IF;
  IF v_value IS NULL OR v_value <= 0 THEN RAISE EXCEPTION 'Reward value is not configured for cashier redemption' USING ERRCODE = 'P0001'; END IF;
  IF v_type = 'PERCENTAGE' THEN
    IF v_value > 100 THEN RAISE EXCEPTION 'Reward percentage is invalid' USING ERRCODE = 'P0001'; END IF;
    v_discount := floor(p_bill_total_paise::numeric * v_value / 100)::bigint;
  ELSIF v_type IN ('FIXED','FREE_ITEM','CUSTOM') THEN
    v_discount := least(v_value, p_bill_total_paise)::bigint;
  ELSE RAISE EXCEPTION 'Reward type cannot be redeemed' USING ERRCODE = 'P0001';
  END IF;
  IF v_maximum IS NOT NULL THEN v_discount := least(v_discount, v_maximum); END IF;
  SELECT c.name INTO v_customer_name FROM public.customers c WHERE c.id=v_coupon.customer_id AND c.restaurant_id=v_coupon.restaurant_id;
  RETURN QUERY SELECT v_coupon.restaurant_id, p_branch_id, v_coupon.id, v_coupon.customer_id, v_customer_name, v_label,
    p_bill_total_paise, v_discount::integer, p_bill_total_paise-v_discount::integer, v_minimum, v_coupon.expires_at;
END;
$$;--> statement-breakpoint
REVOKE ALL ON FUNCTION public.quote_coupon(text, uuid, integer) FROM PUBLIC, anon;--> statement-breakpoint
GRANT EXECUTE ON FUNCTION public.quote_coupon(text, uuid, integer) TO authenticated;--> statement-breakpoint
CREATE OR REPLACE FUNCTION public.redeem_coupon(p_code text, p_branch_id uuid, p_bill_total_paise integer, p_idempotency_key uuid)
RETURNS TABLE(bill_id uuid, bill_total_paise integer, discount_paise integer, net_paise integer, reward_label text,
  loyalty_earned integer, loyalty_balance integer)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE
  v_quote record; v_existing public.bills%ROWTYPE; v_user_id uuid := auth.uid(); v_bill_id uuid; v_coupon_status public.coupon_status;
  v_program public.loyalty_programs%ROWTYPE; v_account_id uuid; v_balance integer; v_earned integer := 0; v_earn_numeric numeric; v_inserted integer;
BEGIN
  IF v_user_id IS NULL THEN RAISE EXCEPTION 'Authentication required' USING ERRCODE = '42501'; END IF;
  IF p_idempotency_key IS NULL THEN RAISE EXCEPTION 'Idempotency key required' USING ERRCODE = '22023'; END IF;
  SELECT b.* INTO v_existing FROM public.bills b JOIN public.coupons c ON c.id=b.coupon_id AND c.restaurant_id=b.restaurant_id
  WHERE b.idempotency_key=p_idempotency_key AND upper(c.code)=upper(trim(p_code));
  IF FOUND THEN
    IF v_existing.branch_id<>p_branch_id OR v_existing.bill_total_paise<>p_bill_total_paise THEN RAISE EXCEPTION 'Idempotency key does not match the original bill' USING ERRCODE = '22023'; END IF;
    IF NOT public.current_user_has_role(v_existing.restaurant_id, ARRAY['OWNER','MANAGER']::public.member_role[]) AND NOT public.current_user_has_branch(v_existing.restaurant_id,p_branch_id) THEN RAISE EXCEPTION 'Branch access denied' USING ERRCODE = '42501'; END IF;
    SELECT coalesce(sum(lt.points) FILTER (WHERE lt.type='EARN'),0)::integer, coalesce(la.balance,0)
    INTO v_earned,v_balance FROM public.loyalty_accounts la LEFT JOIN public.loyalty_transactions lt ON lt.account_id=la.id AND lt.restaurant_id=la.restaurant_id AND lt.bill_id=v_existing.id
    WHERE la.restaurant_id=v_existing.restaurant_id AND la.customer_id=v_existing.customer_id GROUP BY la.balance;
    RETURN QUERY SELECT v_existing.id,v_existing.bill_total_paise,v_existing.discount_paise,v_existing.net_paise,
      (SELECT coalesce(cp.reward_snapshot->>'label','Reward') FROM public.coupons cp WHERE cp.id=v_existing.coupon_id),coalesce(v_earned,0),coalesce(v_balance,0);
    RETURN;
  END IF;
  SELECT * INTO v_quote FROM public.quote_coupon(p_code,p_branch_id,p_bill_total_paise);
  INSERT INTO public.bills(restaurant_id,branch_id,customer_id,coupon_id,cashier_user_id,idempotency_key,bill_total_paise,discount_paise,net_paise)
  VALUES (v_quote.restaurant_id,v_quote.branch_id,v_quote.customer_id,v_quote.coupon_id,v_user_id,p_idempotency_key,v_quote.bill_total_paise,v_quote.discount_paise,v_quote.net_paise)
  RETURNING id INTO v_bill_id;
  UPDATE public.coupons SET status='REDEEMED' WHERE id=v_quote.coupon_id AND restaurant_id=v_quote.restaurant_id AND status='ACTIVE';
  GET DIAGNOSTICS v_inserted = ROW_COUNT;
  IF v_inserted<>1 THEN RAISE EXCEPTION 'Coupon was already redeemed' USING ERRCODE = 'P0001'; END IF;
  INSERT INTO public.redemptions(restaurant_id,branch_id,coupon_id,bill_id,cashier_user_id)
  VALUES (v_quote.restaurant_id,v_quote.branch_id,v_quote.coupon_id,v_bill_id,v_user_id);
  INSERT INTO public.visits(restaurant_id,branch_id,customer_id,bill_id)
  VALUES (v_quote.restaurant_id,v_quote.branch_id,v_quote.customer_id,v_bill_id);

  SELECT lp.* INTO v_program FROM public.loyalty_programs lp WHERE lp.restaurant_id=v_quote.restaurant_id AND lp.active LIMIT 1;
  IF FOUND THEN
    INSERT INTO public.loyalty_accounts(restaurant_id,customer_id,balance) VALUES (v_quote.restaurant_id,v_quote.customer_id,0)
    ON CONFLICT (restaurant_id,customer_id) DO NOTHING;
    GET DIAGNOSTICS v_inserted = ROW_COUNT;
    SELECT la.id,la.balance INTO v_account_id,v_balance FROM public.loyalty_accounts la
    WHERE la.restaurant_id=v_quote.restaurant_id AND la.customer_id=v_quote.customer_id FOR UPDATE;
    IF v_inserted=1 AND v_program.welcome_points>0 THEN
      IF v_balance::bigint+v_program.welcome_points>2147483647 THEN RAISE EXCEPTION 'Loyalty balance limit exceeded' USING ERRCODE = '22003'; END IF;
      v_balance := v_balance+v_program.welcome_points;
      UPDATE public.loyalty_accounts SET balance=v_balance,updated_at=now() WHERE id=v_account_id;
      INSERT INTO public.loyalty_transactions(restaurant_id,account_id,customer_id,bill_id,type,points,balance_after,idempotency_key)
      VALUES (v_quote.restaurant_id,v_account_id,v_quote.customer_id,v_bill_id,'BONUS',v_program.welcome_points,v_balance,md5(v_bill_id::text||':WELCOME')::uuid);
    END IF;
    v_earn_numeric := floor(v_quote.net_paise::numeric/v_program.earn_spend_paise)*v_program.earn_points;
    IF v_earn_numeric>2147483647 OR v_balance::numeric+v_earn_numeric>2147483647 THEN RAISE EXCEPTION 'Loyalty balance limit exceeded' USING ERRCODE = '22003'; END IF;
    v_earned := v_earn_numeric::integer;
    IF v_earned>0 THEN
      v_balance := v_balance+v_earned;
      UPDATE public.loyalty_accounts SET balance=v_balance,updated_at=now() WHERE id=v_account_id;
      INSERT INTO public.loyalty_transactions(restaurant_id,account_id,customer_id,bill_id,type,points,balance_after,idempotency_key)
      VALUES (v_quote.restaurant_id,v_account_id,v_quote.customer_id,v_bill_id,'EARN',v_earned,v_balance,md5(v_bill_id::text||':EARN')::uuid);
    END IF;
  ELSE v_balance := 0; END IF;
  RETURN QUERY SELECT v_bill_id,v_quote.bill_total_paise,v_quote.discount_paise,v_quote.net_paise,v_quote.reward_label,v_earned,v_balance;
END;
$$;--> statement-breakpoint
REVOKE ALL ON FUNCTION public.redeem_coupon(text, uuid, integer, uuid) FROM PUBLIC, anon;--> statement-breakpoint
GRANT EXECUTE ON FUNCTION public.redeem_coupon(text, uuid, integer, uuid) TO authenticated;
--> statement-breakpoint
