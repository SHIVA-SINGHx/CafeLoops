import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export type RestaurantRole = "OWNER" | "MANAGER" | "CASHIER";

export async function requireUser() {
  const supabase = await createSupabaseServerClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) redirect("/login");
  return { supabase, user };
}

export async function requireRestaurantMembership(restaurantId: string, roles?: RestaurantRole[]) {
  const context = await requireUser();
  const { data, error } = await context.supabase
    .from("restaurant_members")
    .select("id, restaurant_id, role, active")
    .eq("restaurant_id", restaurantId)
    .eq("user_id", context.user.id)
    .eq("active", true)
    .maybeSingle();

  if (error || !data || (roles && !roles.includes(data.role as RestaurantRole))) {
    throw new Error("You do not have access to this restaurant.");
  }
  return { ...context, membership: data };
}

export async function requireCurrentRestaurant(roles?: RestaurantRole[]) {
  const context = await requireUser();
  const { data: memberships, error } = await context.supabase
    .from("restaurant_members")
    .select("restaurant_id, role, created_at")
    .eq("user_id", context.user.id)
    .eq("active", true)
    .order("created_at", { ascending: true });
  if (error) throw new Error("Could not load restaurant membership.");
  const current = memberships?.find((m) => !roles || roles.includes(m.role as RestaurantRole));
  return { ...context, membership: current ?? null, memberships: memberships ?? [] };
}
