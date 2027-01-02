"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireRestaurantMembership } from "@/modules/auth/authorization";

const programSchema = z.object({
  earnSpend: z.string().regex(/^\d{1,8}(\.\d{1,2})?$/),
  earnPoints: z.coerce.number().int().positive().max(1000000),
  welcomePoints: z.coerce.number().int().min(0).max(1000000),
  redemptionThreshold: z.coerce.number().int().positive().max(100000000),
  rupeesPerPoint: z.string().regex(/^\d{1,6}(\.\d{1,2})?$/),
});

export async function configureLoyaltyProgramAction(
  restaurantId: string,
  _previous: { error?: string; success?: boolean },
  formData: FormData,
) {
  const { supabase } = await requireRestaurantMembership(restaurantId, ["OWNER", "MANAGER"]);
  const parsed = programSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: "Check the loyalty earning and conversion values." };
  const earnSpendPaise = Math.round(Number(parsed.data.earnSpend) * 100);
  const paisePerPoint = Math.round(Number(parsed.data.rupeesPerPoint) * 100);
  if (!Number.isSafeInteger(earnSpendPaise) || earnSpendPaise <= 0 || !Number.isSafeInteger(paisePerPoint) || paisePerPoint <= 0) {
    return { error: "Money values must be greater than ₹0." };
  }
  const { error } = await supabase.rpc("configure_loyalty_program", {
    p_restaurant_id: restaurantId,
    p_earn_spend_paise: earnSpendPaise,
    p_earn_points: parsed.data.earnPoints,
    p_welcome_points: parsed.data.welcomePoints,
    p_redemption_threshold: parsed.data.redemptionThreshold,
    p_paise_per_point: paisePerPoint,
  });
  if (error) return { error: "Loyalty settings could not be saved." };
  revalidatePath(`/dashboard/${restaurantId}/campaigns`);
  return { success: true };
}

const redeemPointsSchema = z.object({
  branchId: z.uuid(),
  phone: z.string().trim().min(10).max(16),
  points: z.coerce.number().int().positive().max(1000000),
  reason: z.string().trim().max(280).optional(),
  idempotencyKey: z.uuid(),
});

export type RedeemPointsState = {
  error?: string;
  receipt?: {
    transaction_id: string;
    customer_id: string;
    customer_name: string;
    points_redeemed: number;
    discount_paise: number;
    balance_after: number;
  };
};

export async function redeemLoyaltyPointsAction(
  restaurantId: string,
  _previous: RedeemPointsState,
  formData: FormData,
): Promise<RedeemPointsState> {
  const { supabase } = await requireRestaurantMembership(restaurantId);
  const parsed = redeemPointsSchema.safeParse({
    branchId: formData.get("branchId"),
    phone: formData.get("phone"),
    points: formData.get("points"),
    reason: String(formData.get("reason") ?? "").trim() || undefined,
    idempotencyKey: formData.get("idempotencyKey"),
  });
  if (!parsed.success) {
    return { error: "Enter a valid branch, 10-digit phone number, and points amount." };
  }
  const { data, error } = await supabase.rpc("redeem_loyalty_points", {
    p_restaurant_id: restaurantId,
    p_branch_id: parsed.data.branchId,
    p_customer_phone: parsed.data.phone,
    p_points: parsed.data.points,
    p_idempotency_key: parsed.data.idempotencyKey,
    p_reason: parsed.data.reason ?? null,
  });
  if (error || !data?.[0]) {
    return { error: error?.message ?? "Points could not be redeemed. Check balance and threshold." };
  }
  revalidatePath(`/dashboard/${restaurantId}/cashier`);
  revalidatePath(`/dashboard/${restaurantId}/customers`);
  revalidatePath(`/dashboard/${restaurantId}/customers/${data[0].customer_id}`);
  return { receipt: data[0] };
}

const adjustmentSchema = z.object({
  type: z.enum(["ADJUSTMENT", "REFUND", "BONUS"]),
  direction: z.enum(["CREDIT", "DEBIT"]),
  points: z.coerce.number().int().positive().max(1000000),
  reason: z.string().trim().min(3).max(280),
  idempotencyKey: z.uuid(),
});

export type AdjustPointsState = {
  error?: string;
  success?: boolean;
  balanceAfter?: number;
};

export async function adjustLoyaltyPointsAction(
  restaurantId: string,
  customerId: string,
  _previous: AdjustPointsState,
  formData: FormData,
): Promise<AdjustPointsState> {
  const { supabase } = await requireRestaurantMembership(restaurantId, ["OWNER", "MANAGER"]);
  const validCustomerId = z.uuid().safeParse(customerId);
  const parsed = adjustmentSchema.safeParse({
    type: formData.get("type"),
    direction: formData.get("direction"),
    points: formData.get("points"),
    reason: String(formData.get("reason") ?? "").trim(),
    idempotencyKey: formData.get("idempotencyKey"),
  });
  if (!validCustomerId.success || !parsed.success) {
    return { error: "Check the adjustment type, points, and reason (3–280 characters)." };
  }
  if (parsed.data.type === "BONUS" && parsed.data.direction !== "CREDIT") {
    return { error: "Bonus entries must be credits." };
  }
  const { data, error } = await supabase.rpc("adjust_loyalty_points", {
    p_restaurant_id: restaurantId,
    p_customer_id: validCustomerId.data,
    p_type: parsed.data.type,
    p_points: parsed.data.points,
    p_direction: parsed.data.direction,
    p_reason: parsed.data.reason,
    p_idempotency_key: parsed.data.idempotencyKey,
  });
  if (error || !data?.[0]) {
    return { error: error?.message ?? "Adjustment could not be recorded." };
  }
  revalidatePath(`/dashboard/${restaurantId}/customers`);
  revalidatePath(`/dashboard/${restaurantId}/customers/${validCustomerId.data}`);
  return { success: true, balanceAfter: data[0].balance_after };
}
