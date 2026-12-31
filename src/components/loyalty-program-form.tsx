"use client";

import { useActionState } from "react";
import { configureLoyaltyProgramAction } from "@/modules/restaurants/loyalty-actions";

const initialState: { error?: string; success?: boolean } = {};

export function LoyaltyProgramForm({ restaurantId, program }: { restaurantId: string; program?: { earn_spend_paise: number; earn_points: number; welcome_points: number; redemption_threshold: number; paise_per_point: number } | null }) {
  const [state, action, pending] = useActionState(configureLoyaltyProgramAction.bind(null, restaurantId), initialState);
  return <form className="campaign-form" action={action}>
    <div className="campaign-settings-grid">
      <label className="field-label">Spend per earning step (₹)<input className="field" name="earnSpend" type="number" min="0.01" step="0.01" defaultValue={program ? (program.earn_spend_paise / 100).toFixed(2) : undefined} required /></label>
      <label className="field-label">Points per step<input className="field" name="earnPoints" type="number" min="1" max="1000000" step="1" defaultValue={program?.earn_points} required /></label>
      <label className="field-label">Welcome points<input className="field" name="welcomePoints" type="number" min="0" max="1000000" step="1" defaultValue={program?.welcome_points} required /></label>
      <label className="field-label">Redemption threshold (points)<input className="field" name="redemptionThreshold" type="number" min="1" step="1" defaultValue={program?.redemption_threshold} required /></label>
      <label className="field-label">Value per point (₹)<input className="field" name="rupeesPerPoint" type="number" min="0.01" step="0.01" defaultValue={program ? (program.paise_per_point / 100).toFixed(2) : undefined} required /></label>
    </div>
    <p className="form-card-copy">Points are credited only after a verified bill. Cashier point redemption is not available yet; threshold and point value are saved for that feature.</p>
    {state.error && <p className="form-error" role="alert">{state.error}</p>}
    {state.success && <p className="form-success" role="status">Loyalty earning settings saved.</p>}
    <button className="button-primary" type="submit" disabled={pending}>{pending ? "Saving…" : "Save loyalty settings"}</button>
  </form>;
}
