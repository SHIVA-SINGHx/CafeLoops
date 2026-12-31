"use server";

import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createRestaurantSchema } from "@/modules/restaurants/schema";

export type ActionState = { error?: string };

export async function createRestaurantAction(_previous: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = createRestaurantSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Check the restaurant details." };
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Please sign in again." };

  const input = parsed.data;
  const { data, error } = await supabase.rpc("create_restaurant_with_branch", {
    p_restaurant_name: input.restaurantName,
    p_business_type: input.businessType,
    p_contact_phone: input.contactPhone || null,
    p_branch_name: input.branchName,
    p_address_line_1: input.addressLine1,
    p_address_line_2: input.addressLine2 || null,
    p_city: input.city,
    p_state: input.state,
    p_postal_code: input.postalCode,
    p_timezone: input.timezone,
  });
  if (error || !data) return { error: "Restaurant setup could not be completed. Please try again." };
  redirect(`/dashboard/${data}`);
}
