import Link from "next/link";
import { ArrowLeft, Users } from "lucide-react";
import { StaffForm } from "@/components/staff-form";
import { requireRestaurantMembership } from "@/modules/auth/authorization";

export default async function TeamPage({ params }: { params: Promise<{ restaurantId: string }> }) {
  const { restaurantId } = await params;
  const { supabase, membership } = await requireRestaurantMembership(restaurantId);
  const [{ data: restaurant }, { data: members, error: memberError }, { data: branches }] = await Promise.all([
    supabase.from("restaurants").select("id, name").eq("id", restaurantId).maybeSingle(),
    supabase.from("restaurant_members").select("id, email, role, active, created_at").eq("restaurant_id", restaurantId).order("created_at"),
    supabase.from("branches").select("id, name").eq("restaurant_id", restaurantId).eq("active", true).order("name"),
  ]);
  if (!restaurant) return <main className="simple-error">Restaurant workspace not found.</main>;
  const canInvite = membership.role === "OWNER" || membership.role === "MANAGER";
  const hasServerSecret = Boolean(process.env.SUPABASE_SECRET_KEY && process.env.APP_URL);

  return <div className="app-shell"><aside className="sidebar"><Link className="brand sidebar-brand" href={`/dashboard/${restaurantId}`}>cafe<span>loops</span><i>.</i></Link><div className="workspace-switch"><span className="workspace-icon"><Users size={18} /></span><span className="workspace-name">{restaurant.name}<small>{membership.role.toLowerCase()}</small></span></div><p className="nav-heading">Workspace</p><nav className="side-nav"><Link className="nav-item" href={`/dashboard/${restaurantId}`}>Overview</Link><Link className="nav-item" href={`/dashboard/${restaurantId}/branches`}>Branches</Link><Link className="nav-item" href={`/dashboard/${restaurantId}/tables`}>Tables</Link><Link className="nav-item nav-item-active" href={`/dashboard/${restaurantId}/team`}>Team</Link></nav></aside><main className="dashboard-main"><header className="topbar"><Link className="back-link" href={`/dashboard/${restaurantId}`}><ArrowLeft size={15} /> Overview</Link><span className="role-pill">{membership.role}</span></header><div className="page-content"><div className="page-title"><p className="eyebrow">People and access</p><h1>Your team</h1><p>Restaurant roles are checked on the server and by PostgreSQL policies.</p></div>{memberError && <p role="alert" className="form-error">Team members could not be loaded.</p>}<section className="management-list team-list"><div className="section-heading"><div><h2>Members</h2><p>{members?.length ?? 0} team member{members?.length === 1 ? "" : "s"}</p></div></div>{members?.length ? members.map((member) => <article className="management-row" key={member.id}><span className="avatar">{member.role[0]}</span><div className="management-row-content"><div className="row-title"><b>{member.email ?? "Restaurant team member"}</b><span className={`status-dot ${member.active ? "" : "status-off"}`}>{member.active ? "Active" : "Inactive"}</span></div><p>{member.role.toLowerCase()}</p></div></article>) : <p className="empty-copy">No team members are visible to your account.</p>}</section>{canInvite && (hasServerSecret ? <div className="team-invite"><StaffForm restaurantId={restaurantId} branches={branches ?? []} canInviteManagers={membership.role === "OWNER"} /></div> : <div className="info-card team-invite"><p className="eyebrow">Invitations are paused</p><h2>Finish server setup</h2><p>Configure the server-only Supabase secret key and APP_URL to send team invitations. No secret belongs in browser code.</p></div>)}</div></main></div>;
}
