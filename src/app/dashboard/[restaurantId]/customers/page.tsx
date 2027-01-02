import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight, Coffee, Search, UserRound } from "lucide-react";
import { signOutAction } from "@/modules/auth/actions";
import { requireRestaurantMembership } from "@/modules/auth/authorization";

const money = (paise: number) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(paise / 100);

export default async function CustomersPage({
  params,
  searchParams,
}: {
  params: Promise<{ restaurantId: string }>;
  searchParams: Promise<{ q?: string }>;
}) {
  const { restaurantId } = await params;
  const { q } = await searchParams;
  const query = (q ?? "").trim();
  const { supabase, membership } = await requireRestaurantMembership(restaurantId);
  if (membership.role === "CASHIER") redirect(`/dashboard/${restaurantId}/cashier`);

  const [
    { data: restaurant },
    { data: customers, error: customersError },
    { data: consents },
    { data: accounts },
    { data: visits },
    { data: bills },
  ] = await Promise.all([
    supabase.from("restaurants").select("id, name").eq("id", restaurantId).maybeSingle(),
    supabase
      .from("customers")
      .select("id, name, phone_normalized, date_of_birth, created_at")
      .eq("restaurant_id", restaurantId)
      .order("created_at", { ascending: false })
      .limit(200),
    supabase
      .from("marketing_consents")
      .select("customer_id, status, captured_at")
      .eq("restaurant_id", restaurantId)
      .eq("purpose", "WHATSAPP_PROMOTIONS")
      .order("captured_at", { ascending: false }),
    supabase.from("loyalty_accounts").select("customer_id, balance").eq("restaurant_id", restaurantId),
    supabase.from("visits").select("customer_id").eq("restaurant_id", restaurantId),
    supabase.from("bills").select("customer_id, net_paise").eq("restaurant_id", restaurantId),
  ]);

  if (!restaurant) return <main className="simple-error">Restaurant workspace not found.</main>;

  const consentByCustomer = new Map<string, string>();
  for (const row of consents ?? []) {
    if (!consentByCustomer.has(row.customer_id)) consentByCustomer.set(row.customer_id, row.status);
  }
  const balanceByCustomer = new Map<string, number>();
  for (const row of accounts ?? []) balanceByCustomer.set(row.customer_id, row.balance);
  const visitsByCustomer = new Map<string, number>();
  for (const row of visits ?? []) visitsByCustomer.set(row.customer_id, (visitsByCustomer.get(row.customer_id) ?? 0) + 1);
  const spendByCustomer = new Map<string, number>();
  for (const row of bills ?? []) spendByCustomer.set(row.customer_id, (spendByCustomer.get(row.customer_id) ?? 0) + row.net_paise);

  const normalizedQuery = query.toLowerCase();
  const rows = (customers ?? []).filter((customer) => {
    if (!normalizedQuery) return true;
    return (
      customer.name.toLowerCase().includes(normalizedQuery) ||
      customer.phone_normalized.toLowerCase().includes(normalizedQuery)
    );
  });

  const optedInCount = rows.filter((c) => consentByCustomer.get(c.id) === "GRANTED").length;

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
          <div className="breadcrumb">Workspace <span>/</span> Customers</div>
          <span className="role-pill">{membership.role}</span>
        </header>
        <div className="page-content space-y-6">
          <div className="page-title">
            <p className="eyebrow">Guest CRM</p>
            <h1>Your customers</h1>
            <p>
              {rows.length} guest{rows.length === 1 ? "" : "s"} · {optedInCount} opted in for WhatsApp updates
            </p>
          </div>

          <form method="GET" className="flex flex-wrap items-center gap-3">
            <div className="relative flex-1 min-w-[220px]">
              <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" />
              <input
                className="field pl-9"
                name="q"
                defaultValue={query}
                placeholder="Search by name or phone (+91...)"
              />
            </div>
            <button className="button-secondary" type="submit">Search</button>
            {query && (
              <Link className="text-link text-sm" href={`/dashboard/${restaurantId}/customers`}>
                Clear
              </Link>
            )}
          </form>

          {customersError && <p className="form-error" role="alert">Customers could not be loaded.</p>}

          <section className="management-list">
            {rows.length ? (
              rows.map((customer) => {
                const consent = consentByCustomer.get(customer.id);
                const balance = balanceByCustomer.get(customer.id) ?? 0;
                const visitCount = visitsByCustomer.get(customer.id) ?? 0;
                const spend = spendByCustomer.get(customer.id) ?? 0;

                return (
                  <article className="management-row" key={customer.id}>
                    <span className="avatar">{customer.name[0]?.toUpperCase() ?? "G"}</span>
                    <div className="management-row-content">
                      <div className="row-title">
                        <b>{customer.name}</b>
                        <span className={`status-dot ${consent === "GRANTED" ? "" : "status-off"}`}>
                          {consent === "GRANTED" ? "WhatsApp Opt-in" : "No marketing consent"}
                        </span>
                      </div>
                      <p>
                        {customer.phone_normalized} · {visitCount} visit{visitCount === 1 ? "" : "s"} · {money(spend)} ·{" "}
                        <strong>{balance} pts</strong>
                      </p>
                    </div>
                    <Link
                      className="button-secondary text-sm shrink-0"
                      href={`/dashboard/${restaurantId}/customers/${customer.id}`}
                    >
                      History <ArrowRight size={14} />
                    </Link>
                  </article>
                );
              })
            ) : (
              <p className="empty-copy">
                {query ? "No customers match that search." : "No guests yet. Customers appear here after scanning a table QR code."}
              </p>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}
