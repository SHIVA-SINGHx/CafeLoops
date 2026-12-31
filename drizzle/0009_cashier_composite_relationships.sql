CREATE UNIQUE INDEX "bills_id_restaurant_customer_uq" ON "bills" USING btree ("id","restaurant_id","customer_id");--> statement-breakpoint
CREATE UNIQUE INDEX "bills_id_restaurant_branch_coupon_uq" ON "bills" USING btree ("id","restaurant_id","branch_id","coupon_id");--> statement-breakpoint
CREATE UNIQUE INDEX "coupons_id_restaurant_customer_uq" ON "coupons" USING btree ("id","restaurant_id","customer_id");--> statement-breakpoint
ALTER TABLE "bills" DROP CONSTRAINT "bills_coupon_tenant_fk";
--> statement-breakpoint
ALTER TABLE "loyalty_transactions" DROP CONSTRAINT "loyalty_transactions_bill_tenant_fk";
--> statement-breakpoint
ALTER TABLE "redemptions" DROP CONSTRAINT "redemptions_bill_tenant_fk";
--> statement-breakpoint
ALTER TABLE "visits" DROP CONSTRAINT "visits_bill_tenant_fk";
--> statement-breakpoint
ALTER TABLE "bills" ADD CONSTRAINT "bills_coupon_customer_tenant_fk" FOREIGN KEY ("coupon_id","restaurant_id","customer_id") REFERENCES "public"."coupons"("id","restaurant_id","customer_id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "loyalty_transactions" ADD CONSTRAINT "loyalty_transactions_bill_customer_fk" FOREIGN KEY ("bill_id","restaurant_id","customer_id") REFERENCES "public"."bills"("id","restaurant_id","customer_id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "redemptions" ADD CONSTRAINT "redemptions_bill_coupon_branch_fk" FOREIGN KEY ("bill_id","restaurant_id","branch_id","coupon_id") REFERENCES "public"."bills"("id","restaurant_id","branch_id","coupon_id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "visits" ADD CONSTRAINT "visits_bill_customer_fk" FOREIGN KEY ("bill_id","restaurant_id","customer_id") REFERENCES "public"."bills"("id","restaurant_id","customer_id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
