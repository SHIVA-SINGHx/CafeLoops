import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { randomBytes, randomUUID } from "node:crypto";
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
  let tableB = "";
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
    if (table.error || !table.data) throw new Error("Could not create Tenant B test table.");
    tableB = table.data.id;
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
    for (const id of [restaurantA, restaurantB].filter(Boolean)) {
      await admin.from("loyalty_transactions").delete().eq("restaurant_id", id);
      await admin.from("visits").delete().eq("restaurant_id", id);
      await admin.from("redemptions").delete().eq("restaurant_id", id);
      await admin.from("bills").delete().eq("restaurant_id", id);
      await admin.from("loyalty_accounts").delete().eq("restaurant_id", id);
    }
    if (restaurantA) await admin.from("reward_claims").delete().eq("restaurant_id", restaurantA);
    if (restaurantB) await admin.from("reward_claims").delete().eq("restaurant_id", restaurantB);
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

  it("keeps QR records tenant scoped and exposes only the deliberately public QR resolution", async () => {
    const slug = randomBytes(24).toString("hex");
    const issued = await tenantB.rpc("create_table_qr", {
      p_restaurant_id: restaurantB,
      p_table_id: tableB,
      p_public_slug: slug,
    });
    expect(issued.error).toBeNull();
    expect(issued.data).toBe(slug);

    const hidden = await tenantA.from("qr_codes").select("id").eq("public_slug", slug);
    expect(hidden.error).toBeNull();
    expect(hidden.data).toHaveLength(0);
    const crossTenantRotation = await tenantA.rpc("create_table_qr", {
      p_restaurant_id: restaurantB,
      p_table_id: tableB,
      p_public_slug: randomBytes(24).toString("hex"),
    });
    expect(crossTenantRotation.error).not.toBeNull();

    const publicClient = createClient<Database>(url!, publishableKey!, { auth: { autoRefreshToken: false, persistSession: false } });
    const resolved = await publicClient.rpc("resolve_public_qr", { p_slug: slug });
    expect(resolved.error).toBeNull();
    expect(resolved.data).toEqual([{ restaurant_name: `Tenant B ${suffix}`, branch_name: "B Branch", table_label: "B Table" }]);
    const unknown = await publicClient.rpc("resolve_public_qr", { p_slug: randomBytes(24).toString("hex") });
    expect(unknown.data).toHaveLength(0);

    const unassignedSlug = randomBytes(24).toString("hex");
    const unassignedQr = await tenantA.rpc("create_table_qr", {
      p_restaurant_id: restaurantA,
      p_table_id: (await tenantA.from("dining_tables").select("id").eq("branch_id", branchAUnassigned).single()).data!.id,
      p_public_slug: unassignedSlug,
    });
    expect(unassignedQr.error).toBeNull();
    const cashierCannotReadUnassignedQr = await cashier.from("qr_codes").select("id").eq("public_slug", unassignedSlug);
    expect(cashierCannotReadUnassignedQr.error).toBeNull();
    expect(cashierCannotReadUnassignedQr.data).toHaveLength(0);
  });

  it("atomically enforces campaign quota, persists independent consent, and replays idempotent claims", async () => {
    const slug = randomBytes(24).toString("hex");
    const qr = await tenantB.rpc("create_table_qr", {
      p_restaurant_id: restaurantB,
      p_table_id: tableB,
      p_public_slug: slug,
    });
    expect(qr.error).toBeNull();

    const campaign = await tenantB.rpc("create_reward_campaign", {
      p_restaurant_id: restaurantB,
      p_name: `Quota test ${suffix}`,
      p_starts_at: null,
      p_ends_at: null,
      p_quota: 1,
      p_per_customer_limit: 1,
      p_reward_rules: [{
        reward_type: "PERCENTAGE",
        label: "10% off",
        value: 10,
        probability_bps: 10000,
        minimum_bill_paise: 50000,
        maximum_discount_paise: 20000,
      }],
    });
    expect(campaign.error).toBeNull();
    expect(campaign.data).toBeTruthy();

    const firstKey = randomUUID();
    const secondKey = randomUUID();
    const fingerprint = randomBytes(32).toString("hex");
    const input = (phone: string, key: string, marketing: boolean) => ({
      p_slug: slug,
      p_name: "Reward Test Guest",
      p_phone_normalized: phone,
      p_date_of_birth: null,
      p_marketing_opt_in: marketing,
      p_idempotency_key: key,
      p_client_fingerprint: fingerprint,
    });
    const results = await Promise.all([
      admin.rpc("claim_public_reward", input("+919999111101", firstKey, true)),
      admin.rpc("claim_public_reward", input("+919999111102", secondKey, false)),
    ]);
    expect(results.map((result) => result.error)).toEqual([null, null]);
    const outcomes = results.map((result) => result.data?.[0]);
    expect(outcomes.filter((outcome) => Boolean(outcome?.coupon_code))).toHaveLength(1);
    expect(outcomes.filter((outcome) => outcome?.reward_label === "No reward this time")).toHaveLength(1);
    const winnerIndex = outcomes.findIndex((outcome) => Boolean(outcome?.coupon_code));
    const winnerInput = winnerIndex === 0 ? input("+919999111101", firstKey, true) : input("+919999111102", secondKey, false);
    const replay = await admin.rpc("claim_public_reward", winnerInput);
    expect(replay.error).toBeNull();
    expect(replay.data?.[0]?.coupon_code).toBe(outcomes[winnerIndex]?.coupon_code);
    expect(outcomes[winnerIndex]?.coupon_code).toMatch(/^[a-f0-9]{32}$/);

    const visibleFromA = await tenantA.from("customers").select("id").in("phone_normalized", ["+919999111101", "+919999111102"]);
    expect(visibleFromA.error).toBeNull();
    expect(visibleFromA.data).toHaveLength(0);
    const consent = await admin.from("marketing_consents").select("status").in("customer_id", (await admin.from("customers").select("id").in("phone_normalized", ["+919999111101", "+919999111102"])).data?.map((row) => row.id) ?? []);
    expect(consent.data?.map((row) => row.status).sort()).toEqual(["GRANTED", "WITHDRAWN"]);

    const assignedCashier = await tenantB.rpc("create_staff_member", {
      p_restaurant_id: restaurantB,
      p_user_id: userCashier,
      p_role: "CASHIER",
      p_branch_ids: [branchB],
    });
    expect(assignedCashier.error).toBeNull();
    const program = await tenantB.rpc("configure_loyalty_program", {
      p_restaurant_id: restaurantB,
      p_earn_spend_paise: 10000,
      p_earn_points: 5,
      p_welcome_points: 10,
      p_redemption_threshold: 500,
      p_paise_per_point: 100,
    });
    expect(program.error).toBeNull();

    const couponCode = outcomes[winnerIndex]?.coupon_code;
    if (!couponCode) throw new Error("The test campaign did not issue its expected coupon.");
    const crossTenantQuote = await tenantA.rpc("quote_coupon", { p_code: couponCode, p_branch_id: branchA, p_bill_total_paise: 100000 });
    expect(crossTenantQuote.error).not.toBeNull();
    const cashierQuote = await cashier.rpc("quote_coupon", { p_code: couponCode, p_branch_id: branchB, p_bill_total_paise: 100000 });
    expect(cashierQuote.error).toBeNull();
    expect(cashierQuote.data?.[0]).toMatchObject({ bill_total_paise: 100000, discount_paise: 10000, net_paise: 90000 });
    const firstRedemptionKey = randomUUID();
    const secondRedemptionKey = randomUUID();
    const redemptionResults = await Promise.all([
      cashier.rpc("redeem_coupon", { p_code: couponCode, p_branch_id: branchB, p_bill_total_paise: 100000, p_idempotency_key: firstRedemptionKey }),
      cashier.rpc("redeem_coupon", { p_code: couponCode, p_branch_id: branchB, p_bill_total_paise: 100000, p_idempotency_key: secondRedemptionKey }),
    ]);
    expect(redemptionResults.filter((result) => !result.error)).toHaveLength(1);
    expect(redemptionResults.filter((result) => result.error)).toHaveLength(1);
    const redemptionWinner = redemptionResults.find((result) => !result.error)!;
    expect(redemptionWinner.data?.[0]).toMatchObject({ bill_total_paise: 100000, discount_paise: 10000, net_paise: 90000, loyalty_earned: 45, loyalty_balance: 55 });
    const winnerKey = redemptionResults[0].error ? secondRedemptionKey : firstRedemptionKey;
    const replayedRedemption = await cashier.rpc("redeem_coupon", { p_code: couponCode, p_branch_id: branchB, p_bill_total_paise: 100000, p_idempotency_key: winnerKey });
    expect(replayedRedemption.error).toBeNull();
    expect(replayedRedemption.data?.[0]?.bill_id).toBe(redemptionWinner.data?.[0]?.bill_id);
    const billId = redemptionWinner.data?.[0]?.bill_id;
    const [billRows, visitRows, redemptionRows, ledgerRows] = await Promise.all([
      admin.from("bills").select("id, discount_paise, net_paise").eq("id", billId!),
      admin.from("visits").select("id").eq("bill_id", billId!),
      admin.from("redemptions").select("id").eq("bill_id", billId!),
      admin.from("loyalty_transactions").select("type, points").eq("bill_id", billId!),
    ]);
    expect(billRows.data).toHaveLength(1);
    expect(visitRows.data).toHaveLength(1);
    expect(redemptionRows.data).toHaveLength(1);
    expect(ledgerRows.data?.map((row) => row.type).sort()).toEqual(["BONUS", "EARN"]);
  });

  it("persists request rate limits even when a claim is not attempted", async () => {
    const fingerprint = randomBytes(32).toString("hex");
    const results = [];
    for (let i = 0; i < 11; i += 1) {
      results.push(await admin.rpc("check_public_claim_rate_limit", { p_client_fingerprint: fingerprint }));
    }
    expect(results.slice(0, 10).every((result) => result.data === true && result.error === null)).toBe(true);
    expect(results[10].data).toBe(false);
    expect(results[10].error).toBeNull();
  });
});

if (!configured) {
  console.info("Tenant isolation tests skipped: configure a disposable Supabase project, its test secret, and CAFELOOPS_ALLOW_DISPOSABLE_DB_TESTS=true.");
}
