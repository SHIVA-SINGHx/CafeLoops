"use client";

import { useActionState } from "react";
import { createBranchAction, createTableAction } from "@/modules/restaurants/operations-actions";

type Result = { error?: string; success?: boolean };
const empty: Result = {};

export function BranchForm({ restaurantId }: { restaurantId: string }) {
  const action = createBranchAction.bind(null, restaurantId);
  const [state, formAction, pending] = useActionState(action, empty);
  return <form action={formAction} className="form-card space-y-4"><div><p className="eyebrow">New location</p><h2>Add a branch</h2></div><label className="field-label">Branch name<input className="field" name="name" required minLength={2} maxLength={120} /></label><label className="field-label">Address<input className="field" name="addressLine1" required minLength={3} maxLength={200} /></label><label className="field-label">Address line 2 <span className="muted">(optional)</span><input className="field" name="addressLine2" maxLength={200} /></label><div className="grid gap-4 sm:grid-cols-2"><label className="field-label">City<input className="field" name="city" required /></label><label className="field-label">State<input className="field" name="state" required /></label><label className="field-label">Postal code<input className="field" name="postalCode" required /></label><label className="field-label">Timezone<select className="field" name="timezone" defaultValue="Asia/Kolkata"><option value="Asia/Kolkata">India Standard Time</option><option value="Asia/Dubai">Gulf Standard Time</option><option value="Europe/London">United Kingdom</option><option value="America/New_York">Eastern Time</option></select></label></div>{state.error && <p className="form-error" role="alert">{state.error}</p>}{state.success && <p className="form-success" role="status">Branch added.</p>}<button className="button-primary" disabled={pending}>{pending ? "Saving…" : "Add branch"}</button></form>;
}

export function TableForm({ restaurantId, branches }: { restaurantId: string; branches: { id: string; name: string }[] }) {
  const action = createTableAction.bind(null, restaurantId);
  const [state, formAction, pending] = useActionState(action, empty);
  return <form action={formAction} className="table-create"><label className="field-label">Table label<input className="field" name="label" required maxLength={40} placeholder="e.g. Patio 1" /></label><label className="field-label">Branch<select className="field" name="branchId" required defaultValue=""><option value="" disabled>Choose a branch</option>{branches.map((branch) => <option value={branch.id} key={branch.id}>{branch.name}</option>)}</select></label><div>{state.error && <p className="form-error" role="alert">{state.error}</p>}{state.success && <p className="form-success" role="status">Table added.</p>}<button className="button-primary" disabled={pending || branches.length === 0}>{pending ? "Saving…" : "Add table"}</button></div></form>;
}
