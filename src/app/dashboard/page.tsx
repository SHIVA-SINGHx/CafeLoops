import { redirect } from "next/navigation";
import { requireCurrentRestaurant } from "@/modules/auth/authorization";

export default async function DashboardRedirectPage() {
  const { membership } = await requireCurrentRestaurant();
  if (membership) {
    if (membership.role === "CASHIER") redirect(`/dashboard/${membership.restaurant_id}/cashier`);
    redirect(`/dashboard/${membership.restaurant_id}`);
  }
  redirect("/onboarding");
}
