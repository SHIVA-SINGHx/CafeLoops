CREATE TYPE "public"."member_role" AS ENUM('OWNER', 'MANAGER', 'CASHIER');--> statement-breakpoint
CREATE TABLE "branches" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"restaurant_id" uuid NOT NULL,
	"name" text NOT NULL,
	"address_line_1" text NOT NULL,
	"address_line_2" text,
	"city" text NOT NULL,
	"state" text NOT NULL,
	"postal_code" text NOT NULL,
	"timezone" text DEFAULT 'Asia/Kolkata' NOT NULL,
	"contact_phone" text,
	"active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "dining_tables" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"restaurant_id" uuid NOT NULL,
	"branch_id" uuid NOT NULL,
	"label" text NOT NULL,
	"active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "dining_tables_label_not_empty" CHECK (length(trim("dining_tables"."label")) > 0)
);
--> statement-breakpoint
CREATE TABLE "member_branches" (
	"restaurant_id" uuid NOT NULL,
	"member_id" uuid NOT NULL,
	"branch_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "restaurant_members" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"restaurant_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"role" "member_role" NOT NULL,
	"active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "restaurants" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"business_type" text NOT NULL,
	"contact_email" text,
	"contact_phone" text,
	"logo_url" text,
	"created_by" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX "branches_id_restaurant_uq" ON "branches" USING btree ("id","restaurant_id");--> statement-breakpoint
CREATE INDEX "branches_restaurant_active_idx" ON "branches" USING btree ("restaurant_id","active");--> statement-breakpoint
CREATE UNIQUE INDEX "dining_tables_branch_label_uq" ON "dining_tables" USING btree ("branch_id","label");--> statement-breakpoint
CREATE UNIQUE INDEX "dining_tables_id_restaurant_uq" ON "dining_tables" USING btree ("id","restaurant_id");--> statement-breakpoint
CREATE INDEX "dining_tables_restaurant_branch_idx" ON "dining_tables" USING btree ("restaurant_id","branch_id");--> statement-breakpoint
CREATE UNIQUE INDEX "member_branches_member_branch_uq" ON "member_branches" USING btree ("member_id","branch_id");--> statement-breakpoint
CREATE UNIQUE INDEX "restaurant_members_restaurant_user_uq" ON "restaurant_members" USING btree ("restaurant_id","user_id");--> statement-breakpoint
CREATE UNIQUE INDEX "restaurant_members_id_restaurant_uq" ON "restaurant_members" USING btree ("id","restaurant_id");--> statement-breakpoint
CREATE INDEX "restaurant_members_user_active_idx" ON "restaurant_members" USING btree ("user_id","active");--> statement-breakpoint
CREATE UNIQUE INDEX "restaurants_id_creator_uq" ON "restaurants" USING btree ("id","created_by");--> statement-breakpoint
ALTER TABLE "branches" ADD CONSTRAINT "branches_restaurant_id_restaurants_id_fk" FOREIGN KEY ("restaurant_id") REFERENCES "public"."restaurants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "dining_tables" ADD CONSTRAINT "dining_tables_branch_tenant_fk" FOREIGN KEY ("branch_id","restaurant_id") REFERENCES "public"."branches"("id","restaurant_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "member_branches" ADD CONSTRAINT "member_branches_member_tenant_fk" FOREIGN KEY ("member_id","restaurant_id") REFERENCES "public"."restaurant_members"("id","restaurant_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "member_branches" ADD CONSTRAINT "member_branches_branch_tenant_fk" FOREIGN KEY ("branch_id","restaurant_id") REFERENCES "public"."branches"("id","restaurant_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "restaurant_members" ADD CONSTRAINT "restaurant_members_restaurant_id_restaurants_id_fk" FOREIGN KEY ("restaurant_id") REFERENCES "public"."restaurants"("id") ON DELETE cascade ON UPDATE no action;