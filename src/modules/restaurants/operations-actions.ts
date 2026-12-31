"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireRestaurantMembership } from "@/modules/auth/authorization";

const branchSchema = z.object({
  name: z.string().trim().min(2).max(120),
  addressLine1: z.string().trim().min(3).max(200),
  addressLine2: z.string().trim().max(200).optional().or(z.literal("")),
  city: z.string().trim().min(2).max(100),
  state: z.string().trim().min(2).max(100),
  postalCode: z.string().trim().min(3).max(16),
  timezone: z.string().trim().min(3).max(100),
});

export async function createBranchAction(restaurantId: string, _previous: { error?: string; success?: boolean }, formData: FormData) {
  const { supabase } = await requireRestaurantMembership(restaurantId, ["OWNER", "MANAGER"]);
  const parsed = branchSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Check the branch details." };
  const value = parsed.data;
  const { error } = await supabase.from("branches").insert({
    restaurant_id: restaurantId,
    name: value.name,
    address_line_1: value.addressLine1,
    address_line_2: value.addressLine2 || null,
    city: value.city,
    state: value.state,
    postal_code: value.postalCode,
    timezone: value.timezone,
  });
  if (error) return { error: "Branch could not be saved. Check its details and try again." };
  revalidatePath(`/dashboard/${restaurantId}`);
  revalidatePath(`/dashboard/${restaurantId}/branches`);
  return { success: true };
}

export async function setBranchActiveAction(restaurantId: string, branchId: string, active: boolean) {
  const { supabase } = await requireRestaurantMembership(restaurantId, ["OWNER", "MANAGER"]);
  const { error } = await supabase.from("branches").update({ active }).eq("restaurant_id", restaurantId).eq("id", branchId);
  if (error) return { error: "Branch status could not be updated." };
  revalidatePath(`/dashboard/${restaurantId}`);
  revalidatePath(`/dashboard/${restaurantId}/branches`);
  return { success: true };
}

const tableSchema = z.object({ branchId: z.uuid(), label: z.string().trim().min(1).max(40) });

export async function createTableAction(restaurantId: string, _previous: { error?: string; success?: boolean }, formData: FormData) {
  const { supabase } = await requireRestaurantMembership(restaurantId, ["OWNER", "MANAGER"]);
  const parsed = tableSchema.safeParse({ branchId: formData.get("branchId"), label: formData.get("label") });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Check the table details." };
  const { error } = await supabase.from("dining_tables").insert({ restaurant_id: restaurantId, branch_id: parsed.data.branchId, label: parsed.data.label });
  if (error) return { error: "Table could not be saved. Confirm that the branch is active and the label is unique." };
  revalidatePath(`/dashboard/${restaurantId}/tables`);
  revalidatePath(`/dashboard/${restaurantId}`);
  return { success: true };
}

export async function setTableActiveAction(restaurantId: string, tableId: string, active: boolean) {
  const { supabase } = await requireRestaurantMembership(restaurantId, ["OWNER", "MANAGER"]);
  const { error } = await supabase.from("dining_tables").update({ active }).eq("restaurant_id", restaurantId).eq("id", tableId);
  if (error) return { error: "Table status could not be updated." };
  revalidatePath(`/dashboard/${restaurantId}/tables`);
  revalidatePath(`/dashboard/${restaurantId}`);
  return { success: true };
}
