"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireRestaurantMembership } from "@/modules/auth/authorization";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

export type InviteStaffState = { error?: string; message?: string };

const inviteSchema = z.object({
  email: z.email().trim().toLowerCase().max(254),
  role: z.enum(["OWNER", "MANAGER", "CASHIER"]),
  branchIds: z.array(z.uuid()).max(50),
});

export async function inviteStaffAction(
  restaurantId: string,
  _previous: InviteStaffState,
  formData: FormData,
): Promise<InviteStaffState> {
  const { supabase, membership } = await requireRestaurantMembership(restaurantId, ["OWNER", "MANAGER"]);
  const parsed = inviteSchema.safeParse({
    email: String(formData.get("email") ?? "").trim(),
    role: formData.get("role"),
    branchIds: formData.getAll("branchIds").map(String),
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Check the invitation details." };
  const { email, role, branchIds } = parsed.data;

  if (membership.role === "MANAGER" && role !== "CASHIER") {
    return { error: "Managers can invite cashiers only." };
  }
  if (role === "CASHIER" && new Set(branchIds).size !== branchIds.length) {
    return { error: "A branch was selected more than once." };
  }
  if (role === "CASHIER" && branchIds.length === 0) {
    return { error: "Assign a cashier to at least one active branch." };
  }
  if (role !== "CASHIER" && branchIds.length > 0) {
    return { error: "Branch assignments apply to cashier accounts." };
  }

  if (role === "CASHIER") {
    const { data: branches, error } = await supabase
      .from("branches")
      .select("id")
      .eq("restaurant_id", restaurantId)
      .eq("active", true)
      .in("id", branchIds);
    if (error || branches?.length !== branchIds.length) {
      return { error: "Choose active branches in this restaurant." };
    }
  }

  const { data: existingMember, error: lookupError } = await supabase
    .from("restaurant_members")
    .select("id")
    .eq("restaurant_id", restaurantId)
    .eq("email", email)
    .maybeSingle();
  if (lookupError) return { error: "Could not verify the restaurant team. Try again." };
  if (existingMember) return { error: "This email already belongs to the restaurant team." };

  const admin = createSupabaseAdminClient();
  if (!admin) return { error: "Team invitations are unavailable until the server-side Supabase secret is configured." };
  const appUrl = process.env.APP_URL;
  if (!appUrl) return { error: "Team invitations are unavailable until APP_URL is configured." };

  const invitation = await admin.auth.admin.inviteUserByEmail(email, {
    redirectTo: `${appUrl.replace(/\/+$/, "")}/auth/callback?next=/auth/set-password%3Fnext%3D%2Fdashboard%2F${restaurantId}%2Fteam`,
  });
  if (invitation.error || !invitation.data.user) {
    return { error: "The invitation could not be sent. The address may already have a CafeLoops account, or email delivery may need configuration." };
  }

  const { error: membershipError } = await supabase.rpc("create_staff_member", {
    p_restaurant_id: restaurantId,
    p_user_id: invitation.data.user.id,
    p_role: role,
    p_branch_ids: branchIds,
  });
  if (membershipError) {
    return { error: "The invitation email was sent, but restaurant access could not be assigned. Ask the invitee not to accept yet and contact an owner." };
  }

  revalidatePath(`/dashboard/${restaurantId}/team`);
  return { message: `Invitation sent to ${email}.` };
}
