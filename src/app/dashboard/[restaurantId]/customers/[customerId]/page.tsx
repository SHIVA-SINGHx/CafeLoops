import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, Coffee, UserRound } from "lucide-react";
import { LoyaltyAdjustmentForm } from "@/components/loyalty-adjustment-form";
import { signOutAction } from "@/modules/auth/actions";
import { requireRestaurantMembership } from "@/modules/auth/authorization";

const money = (paise: number) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" }).format(paise / 100);
const dateTime = (iso: string) =>
  new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short" }).format(new Date(iso));

export default async function CustomerDetailPage({
  params,
}: {
  params: Promise<{ restaurantId: string; customerId: string }>;
}) {
  const { restaurantId, customerId } = await params;
  const { supabase, membership } = await requireRestaurantMembership(restaurantId);
  if (membership.role === "CASHIER") redirect(`/dashboard/${restaurantId}/cashier`);

  const [
    { data: restaurant },
    { data: customer },
    { data: consents },
    { data: account },
    { data: transactions },
    { data: coupons },
    { data: bills },
    { data: visits },
  ] = await Promise.all([
    supabase.from("restaurants").select("id, name").eq("id", restaurantId).maybeSingle(),
    supabase
      .from("customers")
      .select("id, name, phone_normalized, date_of_birth, created_at")
      .eq("restaurant_id", restaurantId)
      .eq("id", customerId)
      .maybeSingle(),
    supabase
      .from("marketing_consents")
      .select("id, purpose, status, source, captured_at")
      .eq("restaurant_id", restaurantId)
      .eq("customer_id", customerId)
      .order("captured_at", { ascending: false }),
    supabase
      .from("loyalty_accounts")
      .select("id, balance, updated_at")
      .eq("restaurant_id", restaurantId)
      .eq("customer_id", customerId)
      .maybeSingle(),
    supabase
      .from("loyalty_transactions")
      .select("id, type, points, balance_after, reason, created_at")
      .eq("restaurant_id", restaurantId)
      .eq("customer_id", customerId)
      .order("created_at", { ascending: false })
      .limit(100),
    supabase
      .from("coupons")
      .select("id, code, status, reward_snapshot, expires_at, created_at")
      .eq("restaurant_id", restaurantId)
      .eq("customer_id", customerId)
      .order("created_at", { ascending: false })
      .limit(50),
    supabase
      .from("bills")
      .select("id, bill_total_paise, discount_paise, net_paise, created_at")
      .eq("restaurant_id", restaurantId)
      .eq("customer_id", customerId)
      .order("created_at", { ascending: false })
      .limit(50),
    supabase
      .from("visits")
      .select("id, verified_at")
      .eq("restaurant_id", restaurantId)
      .eq("customer_id", customerId)
      .order("verified_at", { ascending: false }),
  ]);

  if (!restaurant || !customer) notFound();

  const latestConsent = consents?.[0];
  const balance = account?.balance ?? 0;
  const totalNetPaise = (bills ?? []).reduce((sum, bill) => sum + bill.net_paise, 0);

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <Link className="brand sidebar-brand" href={`/dashboard/${restaurantId}`}>
          cafe<span>loops</span><i>.</i>
        </Link>
        <div className="workspace-switch">
          <span className="workspace-icon"><Coffee size={18} /></span>
          <span className="workspace-name">
            {restaurant.name}
            <small>{membership.role.toLowerCase()}</small>
          </span>
        </div>
        <p className="nav-heading">Workspace</p>
        <nav className="side-nav">
          <Link className="nav-item" href={`/dashboard/${restaurantId}`}>Overview</Link>
          <Link className="nav-item" href={`/dashboard/${restaurantId}/branches`}>Branches</Link>
          <Link className="nav-item" href={`/dashboard/${restaurantId}/tables`}>Tables &amp; QR</Link>
          <Link className="nav-item" href={`/dashboard/${restaurantId}/campaigns`}>Rewards</Link>
          <Link className="nav-item nav-item-active" href={`/dashboard/${restaurantId}/customers`}>
            <UserRound size={17} />Customers
          </Link>
          <Link className="nav-item" href={`/dashboard/${restaurantId}/cashier`}>Cashier</Link>
          <Link className="nav-item" href={`/dashboard/${restaurantId}/team`}>Team</Link>
        </nav>
        <div className="sidebar-bottom">
          <div className="profile-chip">
            <span className="avatar">{membership.role[0]}</span>
            <span>
              <b>{membership.role.toLowerCase()}</b>
              <small>Restaurant team</small>
            </span>
          </div>
          <form action={signOutAction}>
            <button className="signout-button">Sign out</button>
          </form>
        </div>
      </aside>
      <main className="dashboard-main">
        <header className="topbar">
          <Link className="back-link" href={`/dashboard/${restaurantId}/customers`}>
            <ArrowLeft size={15} /> Customers
          </Link>
          <span className="role-pill">{membership.role}</span>
        </header>
        <div className="page-content space-y-8">
          <div className="page-title">
            <p className="eyebrow">Customer profile</p>
            <h1>{customer.name}</h1>
            <p>
              {customer.phone_normalized}
              {customer.date_of_birth ? ` · DOB ${customer.date_of_birth}` : ""} · Joined {dateTime(customer.created_at)}
            </p>
          </div>

          <section className="metric-grid" aria-label="Customer summary">
            <article className="metric-card">
              <div className="metric-top"><span>Loyalty balance</span></div>
              <strong>{balance} pts</strong>
              <small>Immutable ledger total</small>
            </article>
            <article className="metric-card">
              <div className="metric-top"><span>Verified visits</span></div>
              <strong>{visits?.length ?? 0}</strong>
              <small>{money(totalNetPaise)} net spend</small>
            </article>
            <article className="metric-card">
              <div className="metric-top"><span>WhatsApp consent</span></div>
              <strong className="metric-role">
                {latestConsent?.status === "GRANTED" ? "Opted in" : "Not opted in"}
              </strong>
              <small>{latestConsent ? dateTime(latestConsent.captured_at) : "No record yet"}</small>
            </article>
          </section>

          <section className="info-card space-y-4">
            <div>
              <p className="eyebrow">Owner / manager action</p>
              <h2>Record loyalty adjustment or refund</h2>
              <p>Every adjustment appends a new immutable ledger entry with your reason and user ID.</p>
            </div>
            <LoyaltyAdjustmentForm restaurantId={restaurantId} customerId={customer.id} />
          </section>

          <section className="management-list">
            <div className="section-heading">
              <div>
                <h2>Loyalty ledger</h2>
                <p>{transactions?.length ?? 0} immutable entr{transactions?.length === 1 ? "y" : "ies"}</p>
              </div>
            </div>
            {transactions?.length ? (
              transactions.map((tx) => (
                <article className="management-row" key={tx.id}>
                  <div className="management-row-content">
                    <div className="row-title">
                      <b>{tx.type}</b>
                      <span className="status-dot">{tx.points} pts · Balance {tx.balance_after}</span>
                    </div>
                    <p>
                      {tx.reason ? `${tx.reason} · ` : ""}
                      {dateTime(tx.created_at)}
                    </p>
                  </div>
                </article>
              ))
            ) : (
              <p className="empty-copy">No loyalty transactions recorded yet.</p>
            )}
          </section>

          <section className="management-list">
            <div className="section-heading">
              <div>
                <h2>Bills &amp; redemptions</h2>
                <p>{bills?.length ?? 0} verified bill{bills?.length === 1 ? "" : "s"}</p>
              </div>
            </div>
            {bills?.length ? (
              bills.map((bill) => (
                <article className="management-row" key={bill.id}>
                  <div className="management-row-content">
                    <div className="row-title">
                      <b>Net {money(bill.net_paise)}</b>
                      <span className="status-dot">
                        Bill {money(bill.bill_total_paise)} · Discount −{money(bill.discount_paise)}
                      </span>
                    </div>
                    <p>{dateTime(bill.created_at)}</p>
                  </div>
                </article>
              ))
            ) : (
              <p className="empty-copy">No verified bills yet.</p>
            )}
          </section>

          <section className="management-list">
            <div className="section-heading">
              <div>
                <h2>Coupons issued</h2>
                <p>{coupons?.length ?? 0} coupon{coupons?.length === 1 ? "" : "s"}</p>
              </div>
            </div>
            {coupons?.length ? (
              coupons.map((coupon) => {
                const label =
                  typeof coupon.reward_snapshot?.label === "string"
                    ? coupon.reward_snapshot.label
                    : "Reward";
                return (
                  <article className="management-row" key={coupon.id}>
                    <div className="management-row-content">
                      <div className="row-title">
                        <b>{label}</b>
                        <span className={`status-dot ${coupon.status === "ACTIVE" ? "" : "status-off"}`}>
                          {coupon.status}
                        </span>
                      </div>
                      <p>
                        Code <code>{coupon.code}</code> · {dateTime(coupon.created_at)}
                      </p>
                    </div>
                  </article>
                );
              })
            ) : (
              <p className="empty-copy">No coupons issued to this guest yet.</p>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}
