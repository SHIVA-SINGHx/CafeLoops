"use server";

import { revalidatePath } from "next/cache";
import { randomBytes } from "node:crypto";
import { requireRestaurantMembership } from "@/modules/auth/authorization";

export async function createTableQrAction(restaurantId: string, tableId: string) {
  const { supabase } = await requireRestaurantMembership(restaurantId, ["OWNER", "MANAGER"]);
  const publicSlug = randomBytes(24).toString("hex");
  const { data, error } = await supabase.rpc("create_table_qr", {
    p_restaurant_id: restaurantId,
    p_table_id: tableId,
    p_public_slug: publicSlug,
  });
  if (error || !data) return { error: "QR code could not be created. Confirm the table and branch are active." };
  revalidatePath(`/dashboard/${restaurantId}/tables`);
  return { success: true };
}
