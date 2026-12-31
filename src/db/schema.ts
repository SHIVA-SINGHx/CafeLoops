import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  foreignKey,
  index,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

export const memberRole = pgEnum("member_role", ["OWNER", "MANAGER", "CASHIER"]);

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
    foreignKey({ columns: [table.branchId, table.restaurantId], foreignColumns: [branches.id, branches.restaurantId], name: "dining_tables_branch_tenant_fk" }).onDelete("cascade"),
    check("dining_tables_label_not_empty", sql`length(trim(${table.label})) > 0`),
    index("dining_tables_restaurant_branch_idx").on(table.restaurantId, table.branchId),
  ],
);
