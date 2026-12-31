import { createHmac } from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

const requestSchema = z.object({
  slug: z.string().regex(/^[a-f0-9]{48}$/),
  name: z.string().trim().min(2).max(120),
  phone: z.string().trim().min(8).max(24),
  dateOfBirth: z.string().date().optional().or(z.literal("")),
  marketingOptIn: z.boolean(),
  idempotencyKey: z.uuid(),
});

function normalizeIndianPhone(input: string) {
  const compact = input.replace(/[\s()-]/g, "");
  if (/^[6-9][0-9]{9}$/.test(compact)) return `+91${compact}`;
  if (/^91[6-9][0-9]{9}$/.test(compact)) return `+${compact}`;
  if (/^\+91[6-9][0-9]{9}$/.test(compact)) return compact;
  return null;
}

export async function POST(request: Request) {
  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return NextResponse.json({ error: "Enter valid claim details." }, { status: 400 });
  }
  const parsed = requestSchema.safeParse(raw);
  if (!parsed.success) return NextResponse.json({ error: "Check the details and try again." }, { status: 400 });

  const phone = normalizeIndianPhone(parsed.data.phone);
  if (!phone) return NextResponse.json({ error: "Enter a valid Indian mobile number." }, { status: 400 });
  const dateOfBirth = parsed.data.dateOfBirth || null;
  if (dateOfBirth && dateOfBirth > new Date().toISOString().slice(0, 10)) {
    return NextResponse.json({ error: "Date of birth cannot be in the future." }, { status: 400 });
  }

  const supabase = createSupabaseAdminClient();
  const secret = process.env.SUPABASE_SECRET_KEY;
  if (!supabase || !secret) return NextResponse.json({ error: "Reward claiming is not configured yet." }, { status: 503 });

  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  const ip = forwarded || request.headers.get("x-real-ip") || "unknown";
  const clientFingerprint = createHmac("sha256", secret).update(ip).digest("hex");
  const { data: allowed, error: limitError } = await supabase.rpc("check_public_claim_rate_limit", {
    p_client_fingerprint: clientFingerprint,
  });
  if (limitError) return NextResponse.json({ error: "Reward claiming is temporarily unavailable." }, { status: 503 });
  if (!allowed) return NextResponse.json({ error: "Too many attempts. Please wait a minute and try again." }, { status: 429 });
  const { data, error } = await supabase.rpc("claim_public_reward", {
    p_slug: parsed.data.slug,
    p_name: parsed.data.name,
    p_phone_normalized: phone,
    p_date_of_birth: dateOfBirth,
    p_marketing_opt_in: parsed.data.marketingOptIn,
    p_idempotency_key: parsed.data.idempotencyKey,
    p_client_fingerprint: clientFingerprint,
  });
  if (error || !data?.[0]) {
    const message = error?.message ?? "Unable to complete this claim.";
    if (message.includes("Too many claim attempts")) return NextResponse.json({ error: "Too many attempts. Please wait a minute and try again." }, { status: 429 });
    if (message.includes("No active reward campaign")) return NextResponse.json({ error: "This cafe has no active reward campaign right now." }, { status: 409 });
    if (message.includes("not active")) return NextResponse.json({ error: "This table QR code is no longer active." }, { status: 410 });
    if (message.includes("claim limit")) return NextResponse.json({ error: "This phone number has reached the claim limit for this campaign." }, { status: 409 });
    return NextResponse.json({ error: "Unable to complete this claim. Check your details and try again." }, { status: 400 });
  }

  const result = data[0];
  return NextResponse.json({
    reward: {
      campaignName: result.campaign_name,
      type: result.reward_type,
      label: result.reward_label,
      value: result.reward_value,
      minimumBillPaise: result.minimum_bill_paise,
      maximumDiscountPaise: result.maximum_discount_paise,
      couponCode: result.coupon_code,
    },
  }, { status: 200, headers: { "Cache-Control": "no-store" } });
}
