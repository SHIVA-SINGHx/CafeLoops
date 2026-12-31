import Link from "next/link";
import { ArrowLeft, Coffee } from "lucide-react";
import { TableForm } from "@/components/operation-forms";
import { TableStatusButton } from "@/components/status-action";
import { requireRestaurantMembership } from "@/modules/auth/authorization";

export default async function TablesPage({ params }: { params: Promise<{ restaurantId: string }> }) {
  const { restaurantId } = await params;
  const { supabase, membership } = await requireRestaurantMembership(restaurantId);
  const [{ data: restaurant }, { data: branches, error: branchError }, { data: tables, error: tableError }] = await Promise.all([
    supabase.from("restaurants").select("id, name").eq("id", restaurantId).maybeSingle(),
    supabase.from("branches").select("id, name").eq("restaurant_id", restaurantId).eq("active", true).order("name"),
    supabase.from("dining_tables").select("id, branch_id, label, active, created_at").eq("restaurant_id", restaurantId).order("created_at"),
  ]);
  if (!restaurant) return <main className="simple-error">Restaurant workspace not found.</main>;
  const canManage = membership.role === "OWNER" || membership.role === "MANAGER";
  const branchNames = new Map((branches ?? []).map((branch) => [branch.id, branch.name]));
  return <div className="app-shell"><aside className="sidebar"><Link className="brand sidebar-brand" href={`/dashboard/${restaurantId}`}>cafe<span>loops</span><i>.</i></Link><div className="workspace-switch"><span className="workspace-icon"><Coffee size={18} /></span><span className="workspace-name">{restaurant.name}<small>{membership.role.toLowerCase()}</small></span></div><p className="nav-heading">Workspace</p><nav className="side-nav"><Link className="nav-item" href={`/dashboard/${restaurantId}`}>Overview</Link><Link className="nav-item" href={`/dashboard/${restaurantId}/branches`}>Branches</Link><Link className="nav-item nav-item-active" href={`/dashboard/${restaurantId}/tables`}>Tables</Link><Link className="nav-item" href={`/dashboard/${restaurantId}/team`}>Team</Link></nav></aside><main className="dashboard-main"><header className="topbar"><Link className="back-link" href={`/dashboard/${restaurantId}`}><ArrowLeft size={15} /> Overview</Link><span className="role-pill">{membership.role}</span></header><div className="page-content"><div className="page-title"><p className="eyebrow">Floor setup</p><h1>Tables</h1><p>Organize your tables by branch. QR codes are part of the next product phase.</p></div>{(branchError || tableError) && <p role="alert" className="form-error">Table data could not be loaded.</p>}<section className="management-list table-list"><div className="section-heading"><div><h2>All tables</h2><p>{tables?.length ?? 0} table{tables?.length === 1 ? "" : "s"}</p></div></div>{tables?.length ? tables.map((table) => <article className="management-row" key={table.id}><span className="branch-mark"><Coffee size={17} /></span><div className="management-row-content"><div className="row-title"><b>{table.label}</b><span className={`status-dot ${table.active ? "" : "status-off"}`}>{table.active ? "Active" : "Inactive"}</span></div><p>{branchNames.get(table.branch_id) ?? "Branch unavailable"}</p></div>{canManage && <TableStatusButton restaurantId={restaurantId} tableId={table.id} active={table.active} />}</article>) : <p className="empty-copy">No tables yet. Add your first table below.</p>}</section>{canManage && <section className="form-card table-form-card"><div><p className="eyebrow">New table</p><h2>Add a table</h2></div>{branches?.length ? <TableForm restaurantId={restaurantId} branches={branches} /> : <p className="empty-copy">Add an active branch before creating tables.</p>}</section>}</div></main></div>;
}
