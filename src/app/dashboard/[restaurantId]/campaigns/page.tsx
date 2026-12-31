import Link from "next/link";
import { ArrowLeft, Coffee } from "lucide-react";
import { CampaignForm } from "@/components/campaign-form";
import { CampaignActionButton } from "@/components/campaign-action-button";
import { LoyaltyProgramForm } from "@/components/loyalty-program-form";
import { requireRestaurantMembership } from "@/modules/auth/authorization";

function indiaDate(value: string | null) {
  if (!value) return "No date limit";
  return new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" }).format(new Date(value));
}

function rewardSummary(type: string, label: string, probabilityBps: number) {
  return `${label} · ${(probabilityBps / 100).toFixed(2)}%`;
}

export default async function CampaignsPage({ params }: { params: Promise<{ restaurantId: string }> }) {
  const { restaurantId } = await params;
  const { supabase, membership } = await requireRestaurantMembership(restaurantId, ["OWNER", "MANAGER"]);
  const [{ data: restaurant }, { data: campaigns, error }, { data: loyaltyProgram }] = await Promise.all([
    supabase.from("restaurants").select("id, name").eq("id", restaurantId).maybeSingle(),
    supabase.from("campaigns").select("id, name, status, starts_at, ends_at, quota, issued_count, per_customer_limit, created_at").eq("restaurant_id", restaurantId).order("created_at", { ascending: false }),
    supabase.from("loyalty_programs").select("earn_spend_paise, earn_points, welcome_points, redemption_threshold, paise_per_point").eq("restaurant_id", restaurantId).eq("active", true).maybeSingle(),
  ]);
  if (!restaurant) return <main className="simple-error">Restaurant workspace not found.</main>;
  const campaignIds = (campaigns ?? []).map((campaign) => campaign.id);
  const { data: rules, error: rulesError } = campaignIds.length
    ? await supabase.from("reward_rules").select("campaign_id, reward_type, label, probability_bps, minimum_bill_paise, maximum_discount_paise").eq("restaurant_id", restaurantId).in("campaign_id", campaignIds)
    : { data: [], error: null };
  const rulesByCampaign = new Map<string, typeof rules>();
  for (const rule of rules ?? []) rulesByCampaign.set(rule.campaign_id, [...(rulesByCampaign.get(rule.campaign_id) ?? []), rule]);

  return <div className="app-shell"><aside className="sidebar"><Link className="brand sidebar-brand" href={`/dashboard/${restaurantId}`}>cafe<span>loops</span><i>.</i></Link><div className="workspace-switch"><span className="workspace-icon"><Coffee size={18} /></span><span className="workspace-name">{restaurant.name}<small>{membership.role.toLowerCase()}</small></span></div><p className="nav-heading">Workspace</p><nav className="side-nav"><Link className="nav-item" href={`/dashboard/${restaurantId}`}>Overview</Link><Link className="nav-item" href={`/dashboard/${restaurantId}/branches`}>Branches</Link><Link className="nav-item" href={`/dashboard/${restaurantId}/tables`}>Tables & QR</Link><Link className="nav-item nav-item-active" href={`/dashboard/${restaurantId}/campaigns`}>Rewards</Link><Link className="nav-item" href={`/dashboard/${restaurantId}/cashier`}>Cashier</Link><Link className="nav-item" href={`/dashboard/${restaurantId}/team`}>Team</Link></nav></aside><main className="dashboard-main"><header className="topbar"><Link className="back-link" href={`/dashboard/${restaurantId}`}><ArrowLeft size={15} /> Overview</Link><span className="role-pill">{membership.role}</span></header><div className="page-content"><div className="page-title"><p className="eyebrow">Customer rewards</p><h1>Reward campaigns</h1><p>Set your reward outcomes and odds. CafeLoops does not choose business defaults for you.</p></div>{(error || rulesError) && <p className="form-error" role="alert">Campaign details could not be loaded.</p>}<section className="management-list campaign-list"><div className="section-heading"><div><h2>Your campaigns</h2><p>{campaigns?.length ?? 0} campaign{campaigns?.length === 1 ? "" : "s"}</p></div></div>{campaigns?.length ? campaigns.map((campaign) => <article className="campaign-row" key={campaign.id}><div className="campaign-row-main"><div className="row-title"><b>{campaign.name}</b><span className={`campaign-status campaign-${campaign.status.toLowerCase()}`}>{campaign.status}</span></div><p>Starts {indiaDate(campaign.starts_at)}{campaign.ends_at ? ` · Ends ${indiaDate(campaign.ends_at)}` : " · No end date"}</p><p>{campaign.quota === null ? "No reward quota" : `${campaign.issued_count} of ${campaign.quota} rewards issued`} · {campaign.per_customer_limit} claim{campaign.per_customer_limit === 1 ? "" : "s"} per customer</p><ul className="reward-rule-list">{(rulesByCampaign.get(campaign.id) ?? []).map((rule) => <li key={`${campaign.id}-${rule.label}`}>{rewardSummary(rule.reward_type, rule.label, rule.probability_bps)}{rule.minimum_bill_paise !== null ? ` · Minimum bill ₹${(rule.minimum_bill_paise / 100).toFixed(2)}` : ""}{rule.maximum_discount_paise !== null ? ` · Max discount ₹${(rule.maximum_discount_paise / 100).toFixed(2)}` : ""}</li>)}</ul></div><CampaignActionButton restaurantId={restaurantId} campaignId={campaign.id} status={campaign.status} /></article>) : <p className="empty-copy">No campaigns yet. Configure the reward outcomes and probabilities you want to offer.</p>}</section><section className="form-card campaign-create-card"><div><p className="eyebrow">New campaign</p><h2>Configure a reward draw</h2><p className="form-card-copy">Campaign times use India Standard Time. A probability total below 100% leaves a chance of no reward.</p></div><CampaignForm restaurantId={restaurantId} /></section><section className="form-card loyalty-program-card"><div><p className="eyebrow">Verified billing</p><h2>Loyalty earning</h2><p className="form-card-copy">Choose the earning and welcome-points rules for your cafe. Each setting is required and has no built-in rate.</p></div><LoyaltyProgramForm restaurantId={restaurantId} program={loyaltyProgram} /></section></div></main></div>;
}
