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

export async function configureLoyaltyProgramAction(restaurantId: string, _previous: { error?: string; success?: boolean }, formData: FormData) {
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
