"use client";

import { useActionState, useState } from "react";
import { inviteStaffAction, type InviteStaffState } from "@/modules/restaurants/staff-actions";

const empty: InviteStaffState = {};

export function StaffForm({ restaurantId, branches, canInviteManagers }: {
  restaurantId: string;
  branches: { id: string; name: string }[];
  canInviteManagers: boolean;
}) {
  const [role, setRole] = useState("CASHIER");
  const [state, formAction, pending] = useActionState(inviteStaffAction.bind(null, restaurantId), empty);
  const needsBranches = role === "CASHIER";
  return <form action={formAction} className="form-card space-y-4">
    <div><p className="eyebrow">Restaurant team</p><h2>Invite a teammate</h2><p className="form-card-copy">They’ll receive a secure email invitation to create or access their staff account.</p></div>
    <label className="field-label">Email address<input className="field" name="email" type="email" autoComplete="email" required maxLength={254} /></label>
    <label className="field-label">Role<select className="field" name="role" value={role} onChange={(event) => setRole(event.target.value)}><option value="CASHIER">Cashier</option>{canInviteManagers && <><option value="MANAGER">Manager</option><option value="OWNER">Owner</option></>}</select></label>
    {needsBranches && <fieldset className="branch-checks"><legend>Cashier branches</legend><p>Cashiers can work only at the branches selected here.</p>{branches.length ? branches.map((branch) => <label className="check-row" key={branch.id}><input type="checkbox" name="branchIds" value={branch.id} /><span>{branch.name}</span></label>) : <p className="empty-copy">Add an active branch before inviting a cashier.</p>}</fieldset>}
    {state.error && <p className="form-error" role="alert">{state.error}</p>}
    {state.message && <p className="form-success" role="status">{state.message}</p>}
    <button className="button-primary" disabled={pending || (needsBranches && branches.length === 0)}>{pending ? "Sending invitation…" : "Send invitation"}</button>
  </form>;
}
