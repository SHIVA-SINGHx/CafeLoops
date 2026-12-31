"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireRestaurantMembership } from "@/modules/auth/authorization";

const baseSchema = z.object({
  name: z.string().trim().min(2).max(120),
  startsAt: z.string().optional(),
  endsAt: z.string().optional(),
  quota: z.string().optional(),
  perCustomerLimit: z.coerce.number().int().min(1).max(100),
});

const ruleSchema = z.object({
  rewardType: z.enum(["PERCENTAGE", "FIXED", "FREE_ITEM", "CUSTOM"]),
  label: z.string().trim().min(2).max(120),
  value: z.number().int().nullable(),
  probabilityBps: z.number().int().min(1).max(10000),
  minimumBillPaise: z.number().int().min(0).nullable(),
  maximumDiscountPaise: z.number().int().positive().nullable(),
});

function parseIndiaDateTime(value: string | undefined) {
  if (!value) return null;
  const parsed = new Date(`${value}:00+05:30`);
  return Number.isNaN(parsed.getTime()) ? null : parsed.toISOString();
}

function rupeesToPaise(value: FormDataEntryValue | null, allowZero = false) {
  if (value === null || value === "") return null;
  const rupees = Number(value);
  if (!Number.isFinite(rupees) || rupees < (allowZero ? 0 : 0.01) || rupees > 100000000) return Number.NaN;
  return Math.round(rupees * 100);
}

export async function createRewardCampaignAction(
  restaurantId: string,
  _previous: { error?: string; success?: boolean },
  formData: FormData,
) {
  const { supabase } = await requireRestaurantMembership(restaurantId, ["OWNER", "MANAGER"]);
  const parsed = baseSchema.safeParse({
    name: formData.get("name"),
    startsAt: formData.get("startsAt") || "",
    endsAt: formData.get("endsAt") || "",
    quota: formData.get("quota") || "",
    perCustomerLimit: formData.get("perCustomerLimit"),
  });
  if (!parsed.success) return { error: "Check the campaign details and claim limit." };

  const ruleCount = Number(formData.get("ruleCount"));
  if (!Number.isInteger(ruleCount) || ruleCount < 1 || ruleCount > 10) return { error: "Add between 1 and 10 reward outcomes." };
  const rules = [];
  for (let i = 0; i < ruleCount; i += 1) {
    const rewardType = formData.get(`rewardType_${i}`);
    const valueRaw = formData.get(`value_${i}`);
    const valueNumber = valueRaw === "" || valueRaw === null ? null : Number(valueRaw);
    const probabilityPercent = Number(formData.get(`probability_${i}`));
    const minimumBillPaise = rupeesToPaise(formData.get(`minimumBill_${i}`), true);
    const maximumDiscountPaise = rupeesToPaise(formData.get(`maximumDiscount_${i}`));
    const value = ["FIXED", "FREE_ITEM", "CUSTOM"].includes(String(rewardType)) && valueNumber !== null ? Math.round(valueNumber * 100) : valueNumber;
    const rule = ruleSchema.safeParse({
      rewardType,
      label: formData.get(`label_${i}`),
      value,
      probabilityBps: Math.round(probabilityPercent * 100),
      minimumBillPaise,
      maximumDiscountPaise,
    });
    if (!rule.success || Number.isNaN(minimumBillPaise) || Number.isNaN(maximumDiscountPaise)) return { error: `Check reward outcome ${i + 1}.` };
    if (rule.data.rewardType === "PERCENTAGE" && (!rule.data.value || rule.data.value > 100)) return { error: "Percentage reward values must be between 1 and 100." };
    if (rule.data.rewardType !== "PERCENTAGE" && (!rule.data.value || rule.data.value <= 0)) return { error: "Fixed, free item, and custom reward values must be greater than ₹0." };
    if (!(probabilityPercent > 0 && probabilityPercent <= 100)) return { error: "Each outcome probability must be above 0% and at most 100%." };
    rules.push({
      reward_type: rule.data.rewardType,
      label: rule.data.label,
      value: rule.data.value,
      probability_bps: rule.data.probabilityBps,
      minimum_bill_paise: rule.data.minimumBillPaise,
      maximum_discount_paise: rule.data.maximumDiscountPaise,
    });
  }
  if (rules.reduce((sum, rule) => sum + rule.probability_bps, 0) > 10000) return { error: "Reward outcome probabilities cannot total more than 100%." };

  const startsAt = parseIndiaDateTime(parsed.data.startsAt);
  const endsAt = parseIndiaDateTime(parsed.data.endsAt);
  if ((parsed.data.startsAt && !startsAt) || (parsed.data.endsAt && !endsAt)) return { error: "Check the campaign dates." };
  const quota = parsed.data.quota ? Number(parsed.data.quota) : null;
  if (quota !== null && (!Number.isInteger(quota) || quota < 1 || quota > 100000000)) return { error: "Reward quota must be a positive whole number." };

  const { data, error } = await supabase.rpc("create_reward_campaign", {
    p_restaurant_id: restaurantId,
    p_name: parsed.data.name,
    p_starts_at: startsAt,
    p_ends_at: endsAt,
    p_quota: quota,
    p_per_customer_limit: parsed.data.perCustomerLimit,
    p_reward_rules: rules,
  });
  if (error || !data) return { error: error?.message.includes("probabilities") ? "Reward outcome probabilities cannot total more than 100%." : "Campaign could not be created. Review the campaign details." };
  revalidatePath(`/dashboard/${restaurantId}/campaigns`);
  revalidatePath(`/dashboard/${restaurantId}`);
  return { success: true };
}

export async function toggleRewardCampaignAction(restaurantId: string, campaignId: string) {
  const { supabase } = await requireRestaurantMembership(restaurantId, ["OWNER", "MANAGER"]);
  const { data: campaign, error: readError } = await supabase.from("campaigns")
    .select("status, starts_at, ends_at").eq("restaurant_id", restaurantId).eq("id", campaignId).maybeSingle();
  if (readError || !campaign) return { error: "Campaign could not be found." };
  let status: "ACTIVE" | "SCHEDULED" | "PAUSED" | "ENDED";
  if (campaign.status === "ACTIVE" || campaign.status === "SCHEDULED") status = "PAUSED";
  else if (campaign.ends_at && new Date(campaign.ends_at) <= new Date()) status = "ENDED";
  else if (campaign.starts_at && new Date(campaign.starts_at) > new Date()) status = "SCHEDULED";
  else status = "ACTIVE";
  const { error } = await supabase.from("campaigns").update({ status }).eq("restaurant_id", restaurantId).eq("id", campaignId);
  if (error) return { error: "Campaign status could not be changed." };
  revalidatePath(`/dashboard/${restaurantId}/campaigns`);
  return { success: true };
}
