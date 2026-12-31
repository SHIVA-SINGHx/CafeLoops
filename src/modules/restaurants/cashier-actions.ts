"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireRestaurantMembership } from "@/modules/auth/authorization";

const codeSchema = z.string().trim().regex(/^[a-f0-9]{32}$/i);
const amountSchema = z.string().trim().regex(/^\d{1,8}(\.\d{1,2})?$/);

function paiseFromRupees(value: string) {
  const paise = Math.round(Number(value) * 100);
  return Number.isSafeInteger(paise) && paise > 0 && paise <= 2_000_000_000 ? paise : null;
}

export async function previewCouponAction(restaurantId: string, branchId: string, codeInput: string, amountInput: string) {
  const { supabase } = await requireRestaurantMembership(restaurantId);
  const code = codeSchema.safeParse(codeInput);
  const branch = z.uuid().safeParse(branchId);
  const amount = amountSchema.safeParse(amountInput);
  if (!code.success || !branch.success || !amount.success) return { error: "Enter a valid coupon code and bill amount." };
  const billTotalPaise = paiseFromRupees(amount.data);
  if (!billTotalPaise) return { error: "Bill amount is outside the supported range." };
  const { data, error } = await supabase.rpc("quote_coupon", {
    p_code: code.data,
    p_branch_id: branch.data,
    p_bill_total_paise: billTotalPaise,
  });
  if (error || !data?.[0]) return { error: "Coupon cannot be used for this branch or bill. Check its status, expiry and minimum bill." };
  const quote = data[0];
  return {
    quote: {
      customerName: quote.customer_name,
      rewardLabel: quote.reward_label,
      billTotalPaise: quote.bill_total_paise,
      discountPaise: quote.discount_paise,
      netPaise: quote.net_paise,
    },
  };
}

export async function confirmCouponRedemptionAction(
  restaurantId: string,
  branchId: string,
  codeInput: string,
  billTotalPaise: number,
  idempotencyKey: string,
) {
  const { supabase } = await requireRestaurantMembership(restaurantId);
  const code = codeSchema.safeParse(codeInput);
  const branch = z.uuid().safeParse(branchId);
  const total = z.number().int().positive().max(2_000_000_000).safeParse(billTotalPaise);
  const key = z.uuid().safeParse(idempotencyKey);
  if (!code.success || !branch.success || !total.success || !key.success) return { error: "Redemption details are invalid. Validate the coupon again." };
  const { data, error } = await supabase.rpc("redeem_coupon", {
    p_code: code.data,
    p_branch_id: branch.data,
    p_bill_total_paise: total.data,
    p_idempotency_key: key.data,
  });
  if (error || !data?.[0]) return { error: "Coupon redemption failed. It may have expired or already been redeemed." };
  revalidatePath(`/dashboard/${restaurantId}/cashier`);
  revalidatePath(`/dashboard/${restaurantId}`);
  return { receipt: data[0] };
}
