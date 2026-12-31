import { redirect } from "next/navigation";
import Link from "next/link";
import { OnboardingForm } from "@/modules/restaurants/onboarding-form";
import { requireCurrentRestaurant } from "@/modules/auth/authorization";

export default async function OnboardingPage() {
  const { memberships } = await requireCurrentRestaurant();
  if (memberships.length) redirect(`/dashboard/${memberships[0].restaurant_id}`);
  return <main className="onboarding-page"><header className="onboarding-header"><Link className="brand" href="/">cafe<span>loops</span><i>.</i></Link><div className="progress"><span className="progress-active" /><span /><span /></div><span className="step-copy">Setup · 1 of 3</span></header><div className="onboarding-wrap"><div className="onboarding-intro"><p className="eyebrow">Let’s get your space ready</p><h1>Start with the essentials.</h1><p>Set up your restaurant and first branch. Tables, rewards, and the rest can come next.</p></div><div className="onboarding-card"><OnboardingForm /></div></div></main>;
}
