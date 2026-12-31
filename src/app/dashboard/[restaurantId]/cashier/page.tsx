import Link from "next/link";
import { ArrowLeft, Coffee } from "lucide-react";
import { CashierPortal } from "@/components/cashier-portal";
import { requireRestaurantMembership } from "@/modules/auth/authorization";

export default async function CashierPage({ params }: { params: Promise<{ restaurantId: string }> }) {
  const { restaurantId } = await params;
  const { supabase, membership } = await requireRestaurantMembership(restaurantId);
  const [{ data: restaurant }, { data: branches, error }] = await Promise.all([
    supabase.from("restaurants").select("id, name").eq("id", restaurantId).maybeSingle(),
    supabase.from("branches").select("id, name, city").eq("restaurant_id", restaurantId).eq("active", true).order("name"),
  ]);
  if (!restaurant) return <main className="simple-error">Restaurant workspace not found.</main>;
  return <div className="app-shell"><aside className="sidebar"><Link className="brand sidebar-brand" href={`/dashboard/${restaurantId}`}>cafe<span>loops</span><i>.</i></Link><div className="workspace-switch"><span className="workspace-icon"><Coffee size={18} /></span><span className="workspace-name">{restaurant.name}<small>{membership.role.toLowerCase()}</small></span></div><p className="nav-heading">Workspace</p><nav className="side-nav"><Link className="nav-item" href={`/dashboard/${restaurantId}`}>Overview</Link><Link className="nav-item" href={`/dashboard/${restaurantId}/tables`}>Tables & QR</Link><Link className="nav-item" href={`/dashboard/${restaurantId}/campaigns`}>Rewards</Link><Link className="nav-item nav-item-active" href={`/dashboard/${restaurantId}/cashier`}>Cashier</Link></nav></aside><main className="dashboard-main"><header className="topbar"><Link className="back-link" href={`/dashboard/${restaurantId}`}><ArrowLeft size={15} /> Overview</Link><span className="role-pill">{membership.role}</span></header><div className="page-content cashier-page-content"><div className="page-title"><p className="eyebrow">At the counter</p><h1>Coupon redemption</h1><p>Validate the guest’s coupon, review the server-calculated discount, and confirm once.</p></div>{error && <p className="form-error" role="alert">Branch access could not be loaded.</p>}{branches?.length ? <CashierPortal restaurantId={restaurantId} branches={branches} /> : <div className="info-card"><h2>No branch available</h2><p>Set up an active branch or ask an owner to assign your cashier access.</p></div>}</div></main></div>;
}
