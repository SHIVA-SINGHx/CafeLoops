import Link from "next/link";
import { ArrowLeft, Coffee, CreditCard } from "lucide-react";
import { CashierPortal } from "@/components/cashier-portal";
import { PointsRedemptionPanel } from "@/components/points-redemption-panel";
import { signOutAction } from "@/modules/auth/actions";
import { requireRestaurantMembership } from "@/modules/auth/authorization";

export default async function CashierPage({ params }: { params: Promise<{ restaurantId: string }> }) {
  const { restaurantId } = await params;
  const { supabase, membership } = await requireRestaurantMembership(restaurantId);
  const [{ data: restaurant }, { data: branches, error }] = await Promise.all([
    supabase.from("restaurants").select("id, name").eq("id", restaurantId).maybeSingle(),
    supabase.from("branches").select("id, name, city").eq("restaurant_id", restaurantId).eq("active", true).order("name"),
  ]);
  if (!restaurant) return <main className="simple-error">Restaurant workspace not found.</main>;
  const isCashier = membership.role === "CASHIER";
  const homeHref = isCashier ? `/dashboard/${restaurantId}/cashier` : `/dashboard/${restaurantId}`;

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <Link className="brand sidebar-brand" href={homeHref}>
          cafe<span>loops</span><i>.</i>
        </Link>
        <div className="workspace-switch">
          <span className="workspace-icon"><Coffee size={18} /></span>
          <span className="workspace-name">
            {restaurant.name}
            <small>{membership.role.toLowerCase()}</small>
          </span>
        </div>
        <p className="nav-heading">{isCashier ? "Counter" : "Workspace"}</p>
        <nav className="side-nav">
          {!isCashier && (
            <>
              <Link className="nav-item" href={`/dashboard/${restaurantId}`}>Overview</Link>
              <Link className="nav-item" href={`/dashboard/${restaurantId}/branches`}>Branches</Link>
              <Link className="nav-item" href={`/dashboard/${restaurantId}/tables`}>Tables &amp; QR</Link>
              <Link className="nav-item" href={`/dashboard/${restaurantId}/campaigns`}>Rewards</Link>
              <Link className="nav-item" href={`/dashboard/${restaurantId}/customers`}>Customers</Link>
            </>
          )}
          <Link className="nav-item nav-item-active" href={`/dashboard/${restaurantId}/cashier`}>
            <CreditCard size={17} />Cashier
          </Link>
          {!isCashier && (
            <Link className="nav-item" href={`/dashboard/${restaurantId}/team`}>Team</Link>
          )}
        </nav>
        <div className="sidebar-bottom">
          <div className="profile-chip">
            <span className="avatar">{membership.role[0]}</span>
            <span>
              <b>{membership.role.toLowerCase()}</b>
              <small>{isCashier ? "Counter staff" : "Restaurant team"}</small>
            </span>
          </div>
          <form action={signOutAction}>
            <button className="signout-button">Sign out</button>
          </form>
        </div>
      </aside>
      <main className="dashboard-main">
        <header className="topbar">
          {isCashier ? (
            <div className="breadcrumb">Counter <span>/</span> Redemption</div>
          ) : (
            <Link className="back-link" href={`/dashboard/${restaurantId}`}>
              <ArrowLeft size={15} /> Overview
            </Link>
          )}
          <span className="role-pill">{membership.role}</span>
        </header>
        <div className="page-content cashier-page-content space-y-10">
          <div>
            <div className="page-title">
              <p className="eyebrow">At the counter</p>
              <h1>Coupon redemption</h1>
              <p>Validate the guest’s coupon, review the server-calculated discount, and confirm once.</p>
            </div>
            {error && <p className="form-error" role="alert">Branch access could not be loaded.</p>}
            {branches?.length ? (
              <CashierPortal restaurantId={restaurantId} branches={branches} />
            ) : (
              <div className="info-card">
                <h2>No branch available</h2>
                <p>Set up an active branch or ask an owner to assign your cashier access.</p>
              </div>
            )}
          </div>
          {branches?.length ? (
            <section className="space-y-4">
              <div className="page-title">
                <p className="eyebrow">Loyalty</p>
                <h2>Redeem loyalty points</h2>
                <p>Look up a guest by mobile number and redeem eligible points using your restaurant’s active conversion rate.</p>
              </div>
              <PointsRedemptionPanel restaurantId={restaurantId} branches={branches} />
            </section>
          ) : null}
        </div>
      </main>
    </div>
  );
}
