import { redirect } from "next/navigation";
import { requireCurrentRestaurant } from "@/modules/auth/authorization";

export default async function DashboardRedirectPage() {
  const { membership } = await requireCurrentRestaurant();
  if (membership) redirect(`/dashboard/${membership.restaurant_id}`);
  redirect("/onboarding");
}
