import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "../src/types/database";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const testSecret = process.env.SUPABASE_TEST_SECRET_KEY;
const explicitDisposableOptIn = process.env.CAFELOOPS_ALLOW_DISPOSABLE_DB_TESTS === "true";
const configured = Boolean(url && publishableKey && testSecret && explicitDisposableOptIn);
const password = "CafeLoops-Isolation-Test-Only-943!";
const suffix = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
const emailA = `tenant-a-${suffix}@example.test`;
const emailB = `tenant-b-${suffix}@example.test`;

describe.skipIf(!configured)("restaurant tenant isolation (disposable Supabase project only)", () => {
  let admin: SupabaseClient<Database>;
  let tenantA: SupabaseClient<Database>;
  let tenantB: SupabaseClient<Database>;
  let userA = "";
  let userB = "";
  let userCashier = "";
  let restaurantA = "";
  let restaurantB = "";
  let branchA = "";
  let branchAUnassigned = "";
  let branchB = "";
  let cashier: SupabaseClient<Database>;

  beforeAll(async () => {
    admin = createClient<Database>(url!, testSecret!, { auth: { autoRefreshToken: false, persistSession: false } });
    const createdA = await admin.auth.admin.createUser({ email: emailA, password, email_confirm: true });
    if (createdA.error || !createdA.data.user) throw new Error("Could not create the first disposable tenant-isolation test user.");
    userA = createdA.data.user.id;
    const createdB = await admin.auth.admin.createUser({ email: emailB, password, email_confirm: true });
    if (createdB.error || !createdB.data.user) throw new Error("Could not create the second disposable tenant-isolation test user.");
    userB = createdB.data.user.id;
    const createdCashier = await admin.auth.admin.createUser({ email: `cashier-${suffix}@example.test`, password, email_confirm: true });
    if (createdCashier.error || !createdCashier.data.user) throw new Error("Could not create the disposable cashier test user.");
    userCashier = createdCashier.data.user.id;
    tenantA = createClient<Database>(url!, publishableKey!, { auth: { autoRefreshToken: false, persistSession: false } });
    tenantB = createClient<Database>(url!, publishableKey!, { auth: { autoRefreshToken: false, persistSession: false } });
    const [sessionA, sessionB] = await Promise.all([
      tenantA.auth.signInWithPassword({ email: emailA, password }),
      tenantB.auth.signInWithPassword({ email: emailB, password }),
    ]);
    if (sessionA.error || sessionB.error) throw new Error("Could not authenticate disposable tenant-isolation test users.");

    const createdRestaurantA = await tenantA.rpc("create_restaurant_with_branch", {
      p_restaurant_name: `Tenant A ${suffix}`, p_business_type: "CAFE", p_contact_phone: null,
      p_branch_name: "A Branch", p_address_line_1: "1 Test Road", p_address_line_2: null,
      p_city: "Test City", p_state: "Test State", p_postal_code: "10001", p_timezone: "Asia/Kolkata",
    });
    if (createdRestaurantA.error || !createdRestaurantA.data) throw new Error("Could not create Tenant A through the onboarding RPC.");
    restaurantA = createdRestaurantA.data;
    const branchAResult = await tenantA.from("branches").select("id").eq("restaurant_id", restaurantA).single();
    if (branchAResult.error || !branchAResult.data) throw new Error("Could not load Tenant A test branch.");
    branchA = branchAResult.data.id;
    const branchA2 = await tenantA.from("branches").insert({
      restaurant_id: restaurantA,
      name: "A Unassigned Branch",
      address_line_1: "4 Test Road",
      city: "Test City",
      state: "Test State",
      postal_code: "10004",
      timezone: "Asia/Kolkata",
    }).select("id").single();
    if (branchA2.error || !branchA2.data) throw new Error("Could not create Tenant A unassigned branch.");
    branchAUnassigned = branchA2.data.id;
    const createdRestaurantB = await tenantB.rpc("create_restaurant_with_branch", {
      p_restaurant_name: `Tenant B ${suffix}`, p_business_type: "CAFE", p_contact_phone: null,
      p_branch_name: "B Branch", p_address_line_1: "2 Test Road", p_address_line_2: null,
      p_city: "Test City", p_state: "Test State", p_postal_code: "10002", p_timezone: "Asia/Kolkata",
    });
    if (createdRestaurantB.error || !createdRestaurantB.data) throw new Error("Could not create Tenant B through the onboarding RPC.");
    restaurantB = createdRestaurantB.data;
    const branch = await tenantB.from("branches").select("id").eq("restaurant_id", restaurantB).single();
    if (branch.error || !branch.data) throw new Error("Could not load Tenant B test branch.");
    branchB = branch.data.id;
    const table = await tenantB.from("dining_tables").insert({ restaurant_id: restaurantB, branch_id: branchB, label: "B Table" }).select("id").single();
    if (table.error) throw new Error("Could not create Tenant B test table.");
    const tableA = await tenantA.from("dining_tables").insert({ restaurant_id: restaurantA, branch_id: branchA, label: "A Table" });
    if (tableA.error) throw new Error("Could not create Tenant A test table.");
    const tableA2 = await tenantA.from("dining_tables").insert({ restaurant_id: restaurantA, branch_id: branchAUnassigned, label: "A Unassigned Table" });
    if (tableA2.error) throw new Error("Could not create Tenant A unassigned test table.");
    const staff = await tenantA.rpc("create_staff_member", {
      p_restaurant_id: restaurantA,
      p_user_id: userCashier,
      p_role: "CASHIER",
      p_branch_ids: [branchA],
    });
    if (staff.error) throw new Error("Could not create the scoped cashier test membership.");
    cashier = createClient<Database>(url!, publishableKey!, { auth: { autoRefreshToken: false, persistSession: false } });
    const cashierSession = await cashier.auth.signInWithPassword({ email: `cashier-${suffix}@example.test`, password });
    if (cashierSession.error) throw new Error("Could not authenticate the disposable cashier test user.");
  }, 30_000);

  afterAll(async () => {
    if (!admin) return;
    if (restaurantA) await admin.from("restaurants").delete().eq("id", restaurantA);
    if (restaurantB) await admin.from("restaurants").delete().eq("id", restaurantB);
    if (userA) await admin.auth.admin.deleteUser(userA);
    if (userB) await admin.auth.admin.deleteUser(userB);
    if (userCashier) await admin.auth.admin.deleteUser(userCashier);
  }, 30_000);

  it("does not expose another tenant's restaurant, branch, or table rows", async () => {
    const [restaurants, branches, tables] = await Promise.all([
      tenantA.from("restaurants").select("id").eq("id", restaurantB),
      tenantA.from("branches").select("id").eq("restaurant_id", restaurantB),
      tenantA.from("dining_tables").select("id").eq("restaurant_id", restaurantB),
    ]);
    expect(restaurants.error).toBeNull();
    expect(branches.error).toBeNull();
    expect(tables.error).toBeNull();
    expect(restaurants.data).toHaveLength(0);
    expect(branches.data).toHaveLength(0);
    expect(tables.data).toHaveLength(0);
  });

  it("rejects cross-tenant branch inserts and hides cross-tenant updates/deletes", async () => {
    const deniedInsert = await tenantA.from("branches").insert({
      restaurant_id: restaurantB,
      name: "Unauthorized branch",
      address_line_1: "3 Test Road",
      city: "Test City",
      state: "Test State",
      postal_code: "10003",
      timezone: "Asia/Kolkata",
    });
    expect(deniedInsert.error).not.toBeNull();

    const deniedUpdate = await tenantA.from("restaurants").update({ name: "Changed by A" }).eq("id", restaurantB).select("id");
    const deniedDelete = await tenantA.from("branches").delete().eq("id", branchB).select("id");
    expect(deniedUpdate.error).toBeNull();
    expect(deniedDelete.error).toBeNull();
    expect(deniedUpdate.data).toHaveLength(0);
    expect(deniedDelete.data).toHaveLength(0);
  });

  it("rejects a table whose branch belongs to another restaurant", async () => {
    const crossTenantReference = await tenantA.from("dining_tables").insert({
      restaurant_id: restaurantA,
      branch_id: branchB,
      label: "Cross tenant table",
    });
    expect(crossTenantReference.error).not.toBeNull();
  });

  it("limits cashiers to their assigned branches and rejects cross-tenant assignments", async () => {
    const [visibleAssigned, visibleAssignedTables, hiddenUnassigned, hiddenOtherTenant, hiddenOtherTenantTables] = await Promise.all([
      cashier.from("branches").select("id").eq("id", branchA),
      cashier.from("dining_tables").select("id").eq("branch_id", branchA),
      cashier.from("branches").select("id").eq("id", branchAUnassigned),
      cashier.from("branches").select("id").eq("id", branchB),
      cashier.from("dining_tables").select("id").eq("restaurant_id", restaurantB),
    ]);
    expect(visibleAssigned.data).toHaveLength(1);
    expect(visibleAssignedTables.data).toHaveLength(1);
    expect(hiddenUnassigned.data).toHaveLength(0);
    expect(hiddenOtherTenant.data).toHaveLength(0);
    expect(hiddenOtherTenantTables.data).toHaveLength(0);

    const crossTenantAssignment = await tenantA.rpc("create_staff_member", {
      p_restaurant_id: restaurantA,
      p_user_id: userB,
      p_role: "CASHIER",
      p_branch_ids: [branchB],
    });
    expect(crossTenantAssignment.error).not.toBeNull();
  });
});

if (!configured) {
  console.info("Tenant isolation tests skipped: configure a disposable Supabase project, its test secret, and CAFELOOPS_ALLOW_DISPOSABLE_DB_TESTS=true.");
}
