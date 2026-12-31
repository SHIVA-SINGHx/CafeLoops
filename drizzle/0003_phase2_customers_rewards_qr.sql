CREATE TYPE "public"."campaign_status" AS ENUM('DRAFT', 'SCHEDULED', 'ACTIVE', 'PAUSED', 'ENDED');--> statement-breakpoint
CREATE TYPE "public"."coupon_status" AS ENUM('GENERATED', 'ACTIVE', 'REDEEMED', 'EXPIRED', 'CANCELLED', 'REVOKED');--> statement-breakpoint
CREATE TYPE "public"."reward_type" AS ENUM('PERCENTAGE', 'FIXED', 'FREE_ITEM', 'CUSTOM');--> statement-breakpoint
CREATE TABLE "campaigns" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"restaurant_id" uuid NOT NULL,
	"name" text NOT NULL,
	"status" "campaign_status" DEFAULT 'DRAFT' NOT NULL,
	"starts_at" timestamp with time zone,
	"ends_at" timestamp with time zone,
	"quota" integer,
	"issued_count" integer DEFAULT 0 NOT NULL,
	"per_customer_limit" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "campaigns_quota_check" CHECK ("campaigns"."quota" IS NULL OR "campaigns"."quota" > 0),
	CONSTRAINT "campaigns_limits_check" CHECK ("campaigns"."issued_count" >= 0 AND "campaigns"."per_customer_limit" > 0),
	CONSTRAINT "campaigns_window_check" CHECK ("campaigns"."ends_at" IS NULL OR "campaigns"."starts_at" IS NULL OR "campaigns"."ends_at" > "campaigns"."starts_at")
);
--> statement-breakpoint
CREATE TABLE "coupons" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"restaurant_id" uuid NOT NULL,
	"customer_id" uuid NOT NULL,
	"campaign_id" uuid NOT NULL,
	"reward_rule_id" uuid NOT NULL,
	"code" text NOT NULL,
	"status" "coupon_status" DEFAULT 'ACTIVE' NOT NULL,
	"reward_snapshot" jsonb NOT NULL,
	"expires_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "customers" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"restaurant_id" uuid NOT NULL,
	"name" text NOT NULL,
	"phone_normalized" text NOT NULL,
	"date_of_birth" date,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "marketing_consents" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"restaurant_id" uuid NOT NULL,
	"customer_id" uuid NOT NULL,
	"purpose" text NOT NULL,
	"status" text NOT NULL,
	"source" text NOT NULL,
	"captured_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "marketing_consents_status_check" CHECK ("marketing_consents"."status" IN ('GRANTED', 'WITHDRAWN')),
	CONSTRAINT "marketing_consents_purpose_check" CHECK ("marketing_consents"."purpose" = 'WHATSAPP_PROMOTIONS')
);
--> statement-breakpoint
CREATE TABLE "qr_codes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"restaurant_id" uuid NOT NULL,
	"branch_id" uuid NOT NULL,
	"table_id" uuid NOT NULL,
	"public_slug" text NOT NULL,
	"active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "reward_rules" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"restaurant_id" uuid NOT NULL,
	"campaign_id" uuid NOT NULL,
	"reward_type" "reward_type" NOT NULL,
	"label" text NOT NULL,
	"value" integer,
	"probability_bps" integer NOT NULL,
	"minimum_bill_paise" integer,
	"maximum_discount_paise" integer,
	"active" boolean DEFAULT true NOT NULL,
	CONSTRAINT "reward_rules_probability_check" CHECK ("reward_rules"."probability_bps" BETWEEN 0 AND 10000),
	CONSTRAINT "reward_rules_value_check" CHECK ("reward_rules"."value" IS NULL OR "reward_rules"."value" > 0),
	CONSTRAINT "reward_rules_bill_check" CHECK ("reward_rules"."minimum_bill_paise" IS NULL OR "reward_rules"."minimum_bill_paise" >= 0),
	CONSTRAINT "reward_rules_discount_check" CHECK ("reward_rules"."maximum_discount_paise" IS NULL OR "reward_rules"."maximum_discount_paise" > 0)
);
--> statement-breakpoint
CREATE UNIQUE INDEX "campaigns_id_restaurant_uq" ON "campaigns" USING btree ("id","restaurant_id");--> statement-breakpoint
CREATE UNIQUE INDEX "customers_id_restaurant_uq" ON "customers" USING btree ("id","restaurant_id");--> statement-breakpoint
CREATE UNIQUE INDEX "reward_rules_id_campaign_uq" ON "reward_rules" USING btree ("id","campaign_id");--> statement-breakpoint
CREATE UNIQUE INDEX "dining_tables_id_branch_uq" ON "dining_tables" USING btree ("id","branch_id");--> statement-breakpoint
ALTER TABLE "campaigns" ADD CONSTRAINT "campaigns_restaurant_id_restaurants_id_fk" FOREIGN KEY ("restaurant_id") REFERENCES "public"."restaurants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "coupons" ADD CONSTRAINT "coupons_customer_tenant_fk" FOREIGN KEY ("customer_id","restaurant_id") REFERENCES "public"."customers"("id","restaurant_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "coupons" ADD CONSTRAINT "coupons_campaign_tenant_fk" FOREIGN KEY ("campaign_id","restaurant_id") REFERENCES "public"."campaigns"("id","restaurant_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "coupons" ADD CONSTRAINT "coupons_reward_rule_campaign_fk" FOREIGN KEY ("reward_rule_id","campaign_id") REFERENCES "public"."reward_rules"("id","campaign_id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "customers" ADD CONSTRAINT "customers_restaurant_id_restaurants_id_fk" FOREIGN KEY ("restaurant_id") REFERENCES "public"."restaurants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "marketing_consents" ADD CONSTRAINT "marketing_consents_customer_tenant_fk" FOREIGN KEY ("customer_id","restaurant_id") REFERENCES "public"."customers"("id","restaurant_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "qr_codes" ADD CONSTRAINT "qr_codes_branch_tenant_fk" FOREIGN KEY ("branch_id","restaurant_id") REFERENCES "public"."branches"("id","restaurant_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "qr_codes" ADD CONSTRAINT "qr_codes_table_tenant_fk" FOREIGN KEY ("table_id","restaurant_id") REFERENCES "public"."dining_tables"("id","restaurant_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "qr_codes" ADD CONSTRAINT "qr_codes_table_branch_fk" FOREIGN KEY ("table_id","branch_id") REFERENCES "public"."dining_tables"("id","branch_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reward_rules" ADD CONSTRAINT "reward_rules_campaign_tenant_fk" FOREIGN KEY ("campaign_id","restaurant_id") REFERENCES "public"."campaigns"("id","restaurant_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "campaigns_claimable_idx" ON "campaigns" USING btree ("restaurant_id","status","starts_at","ends_at");--> statement-breakpoint
CREATE UNIQUE INDEX "coupons_code_uq" ON "coupons" USING btree ("code");--> statement-breakpoint
CREATE UNIQUE INDEX "coupons_id_restaurant_uq" ON "coupons" USING btree ("id","restaurant_id");--> statement-breakpoint
CREATE INDEX "coupons_customer_history_idx" ON "coupons" USING btree ("restaurant_id","customer_id","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "customers_restaurant_phone_uq" ON "customers" USING btree ("restaurant_id","phone_normalized");--> statement-breakpoint
CREATE INDEX "customers_restaurant_created_idx" ON "customers" USING btree ("restaurant_id","created_at");--> statement-breakpoint
CREATE INDEX "marketing_consents_customer_idx" ON "marketing_consents" USING btree ("restaurant_id","customer_id","captured_at");--> statement-breakpoint
CREATE UNIQUE INDEX "qr_codes_public_slug_uq" ON "qr_codes" USING btree ("public_slug");--> statement-breakpoint
CREATE UNIQUE INDEX "qr_codes_id_restaurant_uq" ON "qr_codes" USING btree ("id","restaurant_id");--> statement-breakpoint
CREATE INDEX "qr_codes_restaurant_branch_idx" ON "qr_codes" USING btree ("restaurant_id","branch_id","active");--> statement-breakpoint
CREATE INDEX "reward_rules_campaign_idx" ON "reward_rules" USING btree ("restaurant_id","campaign_id","active");--> statement-breakpoint
ALTER TABLE public.qr_codes ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE public.customers ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE public.marketing_consents ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE public.campaigns ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE public.reward_rules ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE public.coupons ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE POLICY qr_codes_read_staff ON public.qr_codes FOR SELECT TO authenticated USING (public.current_user_has_role(restaurant_id, ARRAY['OWNER','MANAGER','CASHIER']::public.member_role[]));--> statement-breakpoint
CREATE POLICY qr_codes_manage ON public.qr_codes FOR ALL TO authenticated USING (public.current_user_has_role(restaurant_id, ARRAY['OWNER','MANAGER']::public.member_role[])) WITH CHECK (public.current_user_has_role(restaurant_id, ARRAY['OWNER','MANAGER']::public.member_role[]));--> statement-breakpoint
CREATE POLICY customers_read_management ON public.customers FOR SELECT TO authenticated USING (public.current_user_has_role(restaurant_id, ARRAY['OWNER','MANAGER']::public.member_role[]));--> statement-breakpoint
CREATE POLICY customers_update_management ON public.customers FOR UPDATE TO authenticated USING (public.current_user_has_role(restaurant_id, ARRAY['OWNER','MANAGER']::public.member_role[])) WITH CHECK (public.current_user_has_role(restaurant_id, ARRAY['OWNER','MANAGER']::public.member_role[]));--> statement-breakpoint
CREATE POLICY marketing_consents_read_management ON public.marketing_consents FOR SELECT TO authenticated USING (public.current_user_has_role(restaurant_id, ARRAY['OWNER','MANAGER']::public.member_role[]));--> statement-breakpoint
CREATE POLICY campaigns_read_staff ON public.campaigns FOR SELECT TO authenticated USING (public.current_user_has_role(restaurant_id, ARRAY['OWNER','MANAGER','CASHIER']::public.member_role[]));--> statement-breakpoint
CREATE POLICY campaigns_manage ON public.campaigns FOR ALL TO authenticated USING (public.current_user_has_role(restaurant_id, ARRAY['OWNER','MANAGER']::public.member_role[])) WITH CHECK (public.current_user_has_role(restaurant_id, ARRAY['OWNER','MANAGER']::public.member_role[]));--> statement-breakpoint
CREATE POLICY reward_rules_read_staff ON public.reward_rules FOR SELECT TO authenticated USING (public.current_user_has_role(restaurant_id, ARRAY['OWNER','MANAGER','CASHIER']::public.member_role[]));--> statement-breakpoint
CREATE POLICY reward_rules_manage ON public.reward_rules FOR ALL TO authenticated USING (public.current_user_has_role(restaurant_id, ARRAY['OWNER','MANAGER']::public.member_role[])) WITH CHECK (public.current_user_has_role(restaurant_id, ARRAY['OWNER','MANAGER']::public.member_role[]));--> statement-breakpoint
CREATE POLICY coupons_read_management ON public.coupons FOR SELECT TO authenticated USING (public.current_user_has_role(restaurant_id, ARRAY['OWNER','MANAGER']::public.member_role[]));--> statement-breakpoint
CREATE OR REPLACE FUNCTION public.resolve_public_qr(p_slug text)
RETURNS TABLE(restaurant_name text, branch_name text, table_label text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, pg_temp AS $$
  SELECT r.name, b.name, t.label
  FROM public.qr_codes q
  JOIN public.restaurants r ON r.id = q.restaurant_id
  JOIN public.branches b ON b.id = q.branch_id AND b.restaurant_id = q.restaurant_id
  JOIN public.dining_tables t ON t.id = q.table_id AND t.restaurant_id = q.restaurant_id AND t.branch_id = q.branch_id
  WHERE q.public_slug = p_slug AND q.active AND b.active AND t.active
  LIMIT 1
$$;--> statement-breakpoint
REVOKE ALL ON FUNCTION public.resolve_public_qr(text) FROM PUBLIC, authenticated;--> statement-breakpoint
GRANT EXECUTE ON FUNCTION public.resolve_public_qr(text) TO anon;
--> statement-breakpoint
CREATE OR REPLACE FUNCTION public.create_table_qr(p_restaurant_id uuid, p_table_id uuid, p_public_slug text)
RETURNS text
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE v_branch_id uuid;
BEGIN
  IF NOT public.current_user_has_role(p_restaurant_id, ARRAY['OWNER','MANAGER']::public.member_role[]) THEN
    RAISE EXCEPTION 'Restaurant manager access required' USING ERRCODE = '42501';
  END IF;
  IF p_public_slug !~ '^[a-f0-9]{48}$' THEN RAISE EXCEPTION 'Invalid public QR token' USING ERRCODE = '22023'; END IF;
  SELECT t.branch_id INTO v_branch_id
  FROM public.dining_tables t JOIN public.branches b ON b.id=t.branch_id AND b.restaurant_id=t.restaurant_id
  WHERE t.id=p_table_id AND t.restaurant_id=p_restaurant_id AND t.active AND b.active FOR UPDATE OF t;
  IF v_branch_id IS NULL THEN RAISE EXCEPTION 'Active table not found' USING ERRCODE = '22023'; END IF;
  UPDATE public.qr_codes SET active=false WHERE table_id=p_table_id AND restaurant_id=p_restaurant_id AND active;
  INSERT INTO public.qr_codes(restaurant_id, branch_id, table_id, public_slug)
  VALUES (p_restaurant_id, v_branch_id, p_table_id, p_public_slug);
  RETURN p_public_slug;
END;
$$;--> statement-breakpoint
REVOKE ALL ON FUNCTION public.create_table_qr(uuid, uuid, text) FROM PUBLIC, anon;--> statement-breakpoint
GRANT EXECUTE ON FUNCTION public.create_table_qr(uuid, uuid, text) TO authenticated;
