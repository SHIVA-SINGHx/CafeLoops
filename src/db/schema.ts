import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  date,
  foreignKey,
  integer,
  index,
  jsonb,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

export const memberRole = pgEnum("member_role", ["OWNER", "MANAGER", "CASHIER"]);
export const campaignStatus = pgEnum("campaign_status", ["DRAFT", "SCHEDULED", "ACTIVE", "PAUSED", "ENDED"]);
export const rewardType = pgEnum("reward_type", ["PERCENTAGE", "FIXED", "FREE_ITEM", "CUSTOM"]);
export const couponStatus = pgEnum("coupon_status", ["GENERATED", "ACTIVE", "REDEEMED", "EXPIRED", "CANCELLED", "REVOKED"]);
export const loyaltyTransactionType = pgEnum("loyalty_transaction_type", ["EARN", "REDEEM", "BONUS", "REFUND", "ADJUSTMENT", "EXPIRY"]);

export const restaurants = pgTable(
  "restaurants",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    name: text("name").notNull(),
    businessType: text("business_type").notNull(),
    contactEmail: text("contact_email"),
    contactPhone: text("contact_phone"),
    logoUrl: text("logo_url"),
    createdBy: uuid("created_by").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [uniqueIndex("restaurants_id_creator_uq").on(table.id, table.createdBy)],
);

export const restaurantMembers = pgTable(
  "restaurant_members",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    restaurantId: uuid("restaurant_id").notNull().references(() => restaurants.id, { onDelete: "cascade" }),
    userId: uuid("user_id").notNull(),
    email: text("email"),
    role: memberRole("role").notNull(),
    active: boolean("active").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("restaurant_members_restaurant_user_uq").on(table.restaurantId, table.userId),
    uniqueIndex("restaurant_members_restaurant_email_uq").on(table.restaurantId, sql`lower(${table.email})`).where(sql`${table.email} IS NOT NULL`),
    uniqueIndex("restaurant_members_id_restaurant_uq").on(table.id, table.restaurantId),
    index("restaurant_members_user_active_idx").on(table.userId, table.active),
  ],
);

export const branches = pgTable(
  "branches",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    restaurantId: uuid("restaurant_id").notNull().references(() => restaurants.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    addressLine1: text("address_line_1").notNull(),
    addressLine2: text("address_line_2"),
    city: text("city").notNull(),
    state: text("state").notNull(),
    postalCode: text("postal_code").notNull(),
    timezone: text("timezone").notNull().default("Asia/Kolkata"),
    contactPhone: text("contact_phone"),
    active: boolean("active").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("branches_id_restaurant_uq").on(table.id, table.restaurantId),
    index("branches_restaurant_active_idx").on(table.restaurantId, table.active),
  ],
);

export const memberBranches = pgTable(
  "member_branches",
  {
    restaurantId: uuid("restaurant_id").notNull(),
    memberId: uuid("member_id").notNull(),
    branchId: uuid("branch_id").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("member_branches_member_branch_uq").on(table.memberId, table.branchId),
    foreignKey({ columns: [table.memberId, table.restaurantId], foreignColumns: [restaurantMembers.id, restaurantMembers.restaurantId], name: "member_branches_member_tenant_fk" }).onDelete("cascade"),
    foreignKey({ columns: [table.branchId, table.restaurantId], foreignColumns: [branches.id, branches.restaurantId], name: "member_branches_branch_tenant_fk" }).onDelete("cascade"),
  ],
);

export const diningTables = pgTable(
  "dining_tables",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    restaurantId: uuid("restaurant_id").notNull(),
    branchId: uuid("branch_id").notNull(),
    label: text("label").notNull(),
    active: boolean("active").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("dining_tables_branch_label_uq").on(table.branchId, table.label),
    uniqueIndex("dining_tables_id_restaurant_uq").on(table.id, table.restaurantId),
  uniqueIndex("dining_tables_id_branch_uq").on(table.id, table.branchId),
    foreignKey({ columns: [table.branchId, table.restaurantId], foreignColumns: [branches.id, branches.restaurantId], name: "dining_tables_branch_tenant_fk" }).onDelete("cascade"),
    check("dining_tables_label_not_empty", sql`length(trim(${table.label})) > 0`),
    index("dining_tables_restaurant_branch_idx").on(table.restaurantId, table.branchId),
  ],
);

export const qrCodes = pgTable("qr_codes", {
  id: uuid("id").defaultRandom().primaryKey(),
  restaurantId: uuid("restaurant_id").notNull(),
  branchId: uuid("branch_id").notNull(),
  tableId: uuid("table_id").notNull(),
  publicSlug: text("public_slug").notNull(),
  active: boolean("active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  uniqueIndex("qr_codes_public_slug_uq").on(table.publicSlug),
  uniqueIndex("qr_codes_id_restaurant_uq").on(table.id, table.restaurantId),
  foreignKey({ columns: [table.branchId, table.restaurantId], foreignColumns: [branches.id, branches.restaurantId], name: "qr_codes_branch_tenant_fk" }).onDelete("cascade"),
  foreignKey({ columns: [table.tableId, table.restaurantId], foreignColumns: [diningTables.id, diningTables.restaurantId], name: "qr_codes_table_tenant_fk" }).onDelete("cascade"),
  foreignKey({ columns: [table.tableId, table.branchId], foreignColumns: [diningTables.id, diningTables.branchId], name: "qr_codes_table_branch_fk" }).onDelete("cascade"),
  index("qr_codes_restaurant_branch_idx").on(table.restaurantId, table.branchId, table.active),
]);

export const customers = pgTable("customers", {
  id: uuid("id").defaultRandom().primaryKey(),
  restaurantId: uuid("restaurant_id").notNull().references(() => restaurants.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  phoneNormalized: text("phone_normalized").notNull(),
  dateOfBirth: date("date_of_birth", { mode: "string" }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  uniqueIndex("customers_restaurant_phone_uq").on(table.restaurantId, table.phoneNormalized),
  uniqueIndex("customers_id_restaurant_uq").on(table.id, table.restaurantId),
  index("customers_restaurant_created_idx").on(table.restaurantId, table.createdAt),
]);

export const marketingConsents = pgTable("marketing_consents", {
  id: uuid("id").defaultRandom().primaryKey(),
  restaurantId: uuid("restaurant_id").notNull(),
  customerId: uuid("customer_id").notNull(),
  purpose: text("purpose").notNull(),
  status: text("status").notNull(),
  source: text("source").notNull(),
  capturedAt: timestamp("captured_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  foreignKey({ columns: [table.customerId, table.restaurantId], foreignColumns: [customers.id, customers.restaurantId], name: "marketing_consents_customer_tenant_fk" }).onDelete("cascade"),
  check("marketing_consents_status_check", sql`${table.status} IN ('GRANTED', 'WITHDRAWN')`),
  check("marketing_consents_purpose_check", sql`${table.purpose} = 'WHATSAPP_PROMOTIONS'`),
  index("marketing_consents_customer_idx").on(table.restaurantId, table.customerId, table.capturedAt),
]);

export const campaigns = pgTable("campaigns", {
  id: uuid("id").defaultRandom().primaryKey(),
  restaurantId: uuid("restaurant_id").notNull().references(() => restaurants.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  status: campaignStatus("status").notNull().default("DRAFT"),
  startsAt: timestamp("starts_at", { withTimezone: true }),
  endsAt: timestamp("ends_at", { withTimezone: true }),
  quota: integer("quota"),
  issuedCount: integer("issued_count").notNull().default(0),
  perCustomerLimit: integer("per_customer_limit").notNull().default(1),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  uniqueIndex("campaigns_id_restaurant_uq").on(table.id, table.restaurantId),
  check("campaigns_quota_check", sql`${table.quota} IS NULL OR ${table.quota} > 0`),
  check("campaigns_limits_check", sql`${table.issuedCount} >= 0 AND ${table.perCustomerLimit} > 0`),
  check("campaigns_window_check", sql`${table.endsAt} IS NULL OR ${table.startsAt} IS NULL OR ${table.endsAt} > ${table.startsAt}`),
  index("campaigns_claimable_idx").on(table.restaurantId, table.status, table.startsAt, table.endsAt),
]);

export const rewardRules = pgTable("reward_rules", {
  id: uuid("id").defaultRandom().primaryKey(),
  restaurantId: uuid("restaurant_id").notNull(),
  campaignId: uuid("campaign_id").notNull(),
  rewardType: rewardType("reward_type").notNull(),
  label: text("label").notNull(),
  value: integer("value"),
  probabilityBps: integer("probability_bps").notNull(),
  minimumBillPaise: integer("minimum_bill_paise"),
  maximumDiscountPaise: integer("maximum_discount_paise"),
  active: boolean("active").notNull().default(true),
}, (table) => [
  uniqueIndex("reward_rules_id_campaign_uq").on(table.id, table.campaignId),
  foreignKey({ columns: [table.campaignId, table.restaurantId], foreignColumns: [campaigns.id, campaigns.restaurantId], name: "reward_rules_campaign_tenant_fk" }).onDelete("cascade"),
  check("reward_rules_probability_check", sql`${table.probabilityBps} BETWEEN 0 AND 10000`),
  check("reward_rules_value_check", sql`${table.value} IS NULL OR ${table.value} > 0`),
  check("reward_rules_cashier_value_check", sql`(${table.rewardType} = 'PERCENTAGE' AND ${table.value} BETWEEN 1 AND 100) OR (${table.rewardType} IN ('FIXED','FREE_ITEM','CUSTOM') AND ${table.value} > 0)`),
  check("reward_rules_bill_check", sql`${table.minimumBillPaise} IS NULL OR ${table.minimumBillPaise} >= 0`),
  check("reward_rules_discount_check", sql`${table.maximumDiscountPaise} IS NULL OR ${table.maximumDiscountPaise} > 0`),
  index("reward_rules_campaign_idx").on(table.restaurantId, table.campaignId, table.active),
]);

export const coupons = pgTable("coupons", {
  id: uuid("id").defaultRandom().primaryKey(),
  restaurantId: uuid("restaurant_id").notNull(),
  customerId: uuid("customer_id").notNull(),
  campaignId: uuid("campaign_id").notNull(),
  rewardRuleId: uuid("reward_rule_id").notNull(),
  code: text("code").notNull(),
  status: couponStatus("status").notNull().default("ACTIVE"),
  rewardSnapshot: jsonb("reward_snapshot").notNull(),
  expiresAt: timestamp("expires_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  uniqueIndex("coupons_code_uq").on(table.code),
  uniqueIndex("coupons_id_restaurant_uq").on(table.id, table.restaurantId),
  uniqueIndex("coupons_id_restaurant_customer_uq").on(table.id, table.restaurantId, table.customerId),
  foreignKey({ columns: [table.customerId, table.restaurantId], foreignColumns: [customers.id, customers.restaurantId], name: "coupons_customer_tenant_fk" }).onDelete("cascade"),
  foreignKey({ columns: [table.campaignId, table.restaurantId], foreignColumns: [campaigns.id, campaigns.restaurantId], name: "coupons_campaign_tenant_fk" }).onDelete("cascade"),
  foreignKey({ columns: [table.rewardRuleId, table.campaignId], foreignColumns: [rewardRules.id, rewardRules.campaignId], name: "coupons_reward_rule_campaign_fk" }).onDelete("restrict"),
  index("coupons_customer_history_idx").on(table.restaurantId, table.customerId, table.createdAt),
]);

export const rewardClaims = pgTable("reward_claims", {
  id: uuid("id").defaultRandom().primaryKey(),
  restaurantId: uuid("restaurant_id").notNull(),
  branchId: uuid("branch_id").notNull(),
  tableId: uuid("table_id").notNull(),
  customerId: uuid("customer_id").notNull(),
  campaignId: uuid("campaign_id").notNull(),
  rewardRuleId: uuid("reward_rule_id"),
  couponId: uuid("coupon_id"),
  idempotencyKey: uuid("idempotency_key").notNull(),
  outcomeType: rewardType("outcome_type"),
  outcomeLabel: text("outcome_label").notNull(),
  outcomeValue: integer("outcome_value"),
  minimumBillPaise: integer("minimum_bill_paise"),
  maximumDiscountPaise: integer("maximum_discount_paise"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  uniqueIndex("reward_claims_id_restaurant_uq").on(table.id, table.restaurantId),
  uniqueIndex("reward_claims_idempotency_uq").on(table.restaurantId, table.idempotencyKey),
  uniqueIndex("reward_claims_coupon_uq").on(table.couponId).where(sql`${table.couponId} IS NOT NULL`),
  foreignKey({ columns: [table.branchId, table.restaurantId], foreignColumns: [branches.id, branches.restaurantId], name: "reward_claims_branch_tenant_fk" }).onDelete("restrict"),
  foreignKey({ columns: [table.tableId, table.branchId], foreignColumns: [diningTables.id, diningTables.branchId], name: "reward_claims_table_branch_fk" }).onDelete("restrict"),
  foreignKey({ columns: [table.customerId, table.restaurantId], foreignColumns: [customers.id, customers.restaurantId], name: "reward_claims_customer_tenant_fk" }).onDelete("cascade"),
  foreignKey({ columns: [table.campaignId, table.restaurantId], foreignColumns: [campaigns.id, campaigns.restaurantId], name: "reward_claims_campaign_tenant_fk" }).onDelete("restrict"),
  foreignKey({ columns: [table.rewardRuleId, table.campaignId], foreignColumns: [rewardRules.id, rewardRules.campaignId], name: "reward_claims_reward_campaign_fk" }).onDelete("restrict"),
  foreignKey({ columns: [table.couponId, table.restaurantId], foreignColumns: [coupons.id, coupons.restaurantId], name: "reward_claims_coupon_tenant_fk" }).onDelete("restrict"),
  check("reward_claims_outcome_value_check", sql`${table.outcomeValue} IS NULL OR ${table.outcomeValue} > 0`),
  index("reward_claims_customer_campaign_idx").on(table.restaurantId, table.customerId, table.campaignId),
]);

export const claimRateLimits = pgTable("claim_rate_limits", {
  fingerprint: text("fingerprint").notNull(),
  bucketStart: timestamp("bucket_start", { withTimezone: true }).notNull(),
  hitCount: integer("hit_count").notNull().default(0),
}, (table) => [
  primaryKey({ columns: [table.fingerprint, table.bucketStart], name: "claim_rate_limits_pk" }),
  check("claim_rate_limits_hit_count_check", sql`${table.hitCount} >= 0`),
]);

export const claimRequestLimits = pgTable("claim_request_limits", {
  fingerprint: text("fingerprint").notNull(),
  bucketStart: timestamp("bucket_start", { withTimezone: true }).notNull(),
  hitCount: integer("hit_count").notNull().default(0),
}, (table) => [
  primaryKey({ columns: [table.fingerprint, table.bucketStart], name: "claim_request_limits_pk" }),
  check("claim_request_limits_hit_count_check", sql`${table.hitCount} >= 0`),
]);

export const bills = pgTable("bills", {
  id: uuid("id").defaultRandom().primaryKey(),
  restaurantId: uuid("restaurant_id").notNull(),
  branchId: uuid("branch_id").notNull(),
  customerId: uuid("customer_id").notNull(),
  couponId: uuid("coupon_id").notNull(),
  cashierUserId: uuid("cashier_user_id").notNull(),
  idempotencyKey: uuid("idempotency_key").notNull(),
  billTotalPaise: integer("bill_total_paise").notNull(),
  discountPaise: integer("discount_paise").notNull(),
  netPaise: integer("net_paise").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  uniqueIndex("bills_id_restaurant_uq").on(table.id, table.restaurantId),
  uniqueIndex("bills_id_restaurant_customer_uq").on(table.id, table.restaurantId, table.customerId),
  uniqueIndex("bills_id_restaurant_branch_coupon_uq").on(table.id, table.restaurantId, table.branchId, table.couponId),
  uniqueIndex("bills_idempotency_uq").on(table.restaurantId, table.idempotencyKey),
  foreignKey({ columns: [table.branchId, table.restaurantId], foreignColumns: [branches.id, branches.restaurantId], name: "bills_branch_tenant_fk" }).onDelete("restrict"),
  foreignKey({ columns: [table.customerId, table.restaurantId], foreignColumns: [customers.id, customers.restaurantId], name: "bills_customer_tenant_fk" }).onDelete("restrict"),
  foreignKey({ columns: [table.couponId, table.restaurantId, table.customerId], foreignColumns: [coupons.id, coupons.restaurantId, coupons.customerId], name: "bills_coupon_customer_tenant_fk" }).onDelete("restrict"),
  check("bills_amounts_check", sql`${table.billTotalPaise} > 0 AND ${table.discountPaise} >= 0 AND ${table.discountPaise} <= ${table.billTotalPaise} AND ${table.netPaise} = ${table.billTotalPaise} - ${table.discountPaise}`),
  index("bills_branch_created_idx").on(table.restaurantId, table.branchId, table.createdAt),
]);

export const redemptions = pgTable("redemptions", {
  id: uuid("id").defaultRandom().primaryKey(),
  restaurantId: uuid("restaurant_id").notNull(),
  branchId: uuid("branch_id").notNull(),
  couponId: uuid("coupon_id").notNull(),
  billId: uuid("bill_id").notNull(),
  cashierUserId: uuid("cashier_user_id").notNull(),
  redeemedAt: timestamp("redeemed_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  uniqueIndex("redemptions_id_restaurant_uq").on(table.id, table.restaurantId),
  uniqueIndex("redemptions_coupon_uq").on(table.couponId),
  uniqueIndex("redemptions_bill_uq").on(table.billId),
  foreignKey({ columns: [table.branchId, table.restaurantId], foreignColumns: [branches.id, branches.restaurantId], name: "redemptions_branch_tenant_fk" }).onDelete("restrict"),
  foreignKey({ columns: [table.couponId, table.restaurantId], foreignColumns: [coupons.id, coupons.restaurantId], name: "redemptions_coupon_tenant_fk" }).onDelete("restrict"),
  foreignKey({ columns: [table.billId, table.restaurantId, table.branchId, table.couponId], foreignColumns: [bills.id, bills.restaurantId, bills.branchId, bills.couponId], name: "redemptions_bill_coupon_branch_fk" }).onDelete("restrict"),
  index("redemptions_branch_time_idx").on(table.restaurantId, table.branchId, table.redeemedAt),
]);

export const visits = pgTable("visits", {
  id: uuid("id").defaultRandom().primaryKey(),
  restaurantId: uuid("restaurant_id").notNull(),
  branchId: uuid("branch_id").notNull(),
  customerId: uuid("customer_id").notNull(),
  billId: uuid("bill_id").notNull(),
  verifiedAt: timestamp("verified_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  uniqueIndex("visits_id_restaurant_uq").on(table.id, table.restaurantId),
  uniqueIndex("visits_bill_uq").on(table.billId),
  foreignKey({ columns: [table.branchId, table.restaurantId], foreignColumns: [branches.id, branches.restaurantId], name: "visits_branch_tenant_fk" }).onDelete("restrict"),
  foreignKey({ columns: [table.customerId, table.restaurantId], foreignColumns: [customers.id, customers.restaurantId], name: "visits_customer_tenant_fk" }).onDelete("restrict"),
  foreignKey({ columns: [table.billId, table.restaurantId, table.customerId], foreignColumns: [bills.id, bills.restaurantId, bills.customerId], name: "visits_bill_customer_fk" }).onDelete("restrict"),
  index("visits_customer_time_idx").on(table.restaurantId, table.customerId, table.verifiedAt),
]);

export const loyaltyPrograms = pgTable("loyalty_programs", {
  id: uuid("id").defaultRandom().primaryKey(),
  restaurantId: uuid("restaurant_id").notNull().references(() => restaurants.id, { onDelete: "cascade" }),
  active: boolean("active").notNull().default(false),
  earnSpendPaise: integer("earn_spend_paise").notNull(),
  earnPoints: integer("earn_points").notNull(),
  welcomePoints: integer("welcome_points").notNull().default(0),
  redemptionThreshold: integer("redemption_threshold").notNull(),
  paisePerPoint: integer("paise_per_point").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  uniqueIndex("loyalty_programs_id_restaurant_uq").on(table.id, table.restaurantId),
  uniqueIndex("loyalty_programs_one_active_uq").on(table.restaurantId).where(sql`${table.active}`),
  check("loyalty_programs_values_check", sql`${table.earnSpendPaise} > 0 AND ${table.earnPoints} > 0 AND ${table.welcomePoints} >= 0 AND ${table.redemptionThreshold} > 0 AND ${table.paisePerPoint} > 0`),
]);

export const loyaltyAccounts = pgTable("loyalty_accounts", {
  id: uuid("id").defaultRandom().primaryKey(),
  restaurantId: uuid("restaurant_id").notNull(),
  customerId: uuid("customer_id").notNull(),
  balance: integer("balance").notNull().default(0),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  uniqueIndex("loyalty_accounts_customer_uq").on(table.restaurantId, table.customerId),
  uniqueIndex("loyalty_accounts_id_restaurant_uq").on(table.id, table.restaurantId),
  foreignKey({ columns: [table.customerId, table.restaurantId], foreignColumns: [customers.id, customers.restaurantId], name: "loyalty_accounts_customer_tenant_fk" }).onDelete("cascade"),
  check("loyalty_accounts_balance_check", sql`${table.balance} >= 0`),
]);

export const loyaltyTransactions = pgTable("loyalty_transactions", {
  id: uuid("id").defaultRandom().primaryKey(),
  restaurantId: uuid("restaurant_id").notNull(),
  accountId: uuid("account_id").notNull(),
  customerId: uuid("customer_id").notNull(),
  billId: uuid("bill_id"),
  type: loyaltyTransactionType("type").notNull(),
  points: integer("points").notNull(),
  balanceAfter: integer("balance_after").notNull(),
  idempotencyKey: uuid("idempotency_key").notNull(),
  reason: text("reason"),
  createdBy: uuid("created_by"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  uniqueIndex("loyalty_transactions_id_restaurant_uq").on(table.id, table.restaurantId),
  uniqueIndex("loyalty_transactions_idempotency_uq").on(table.restaurantId, table.idempotencyKey),
  foreignKey({ columns: [table.accountId, table.restaurantId], foreignColumns: [loyaltyAccounts.id, loyaltyAccounts.restaurantId], name: "loyalty_transactions_account_tenant_fk" }).onDelete("cascade"),
  foreignKey({ columns: [table.customerId, table.restaurantId], foreignColumns: [customers.id, customers.restaurantId], name: "loyalty_transactions_customer_tenant_fk" }).onDelete("cascade"),
  foreignKey({ columns: [table.billId, table.restaurantId, table.customerId], foreignColumns: [bills.id, bills.restaurantId, bills.customerId], name: "loyalty_transactions_bill_customer_fk" }).onDelete("restrict"),
  check("loyalty_transactions_points_check", sql`${table.points} > 0 AND ${table.balanceAfter} >= 0`),
  check("loyalty_transactions_reason_length_check", sql`${table.reason} IS NULL OR length(trim(${table.reason})) <= 280`),
  index("loyalty_transactions_account_time_idx").on(table.restaurantId, table.accountId, table.createdAt),
]);
