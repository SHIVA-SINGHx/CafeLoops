"use client";

import { useState, useTransition } from "react";
import { setBranchActiveAction, setTableActiveAction } from "@/modules/restaurants/operations-actions";

export function BranchStatusButton({ restaurantId, branchId, active }: { restaurantId: string; branchId: string; active: boolean }) {
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  return <span className="status-action-wrap">{error && <span role="alert" className="inline-error">{error}</span>}<button className="button-quiet" disabled={pending} onClick={() => start(async () => { const result = await setBranchActiveAction(restaurantId, branchId, !active); setError(result.error ?? ""); })}>{pending ? "Saving…" : active ? "Deactivate" : "Reactivate"}</button></span>;
}

export function TableStatusButton({ restaurantId, tableId, active }: { restaurantId: string; tableId: string; active: boolean }) {
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  return <span className="status-action-wrap">{error && <span role="alert" className="inline-error">{error}</span>}<button className="button-quiet" disabled={pending} onClick={() => start(async () => { const result = await setTableActiveAction(restaurantId, tableId, !active); setError(result.error ?? ""); })}>{pending ? "Saving…" : active ? "Deactivate" : "Reactivate"}</button></span>;
}
