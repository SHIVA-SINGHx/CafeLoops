"use client";

import { useActionState, useState } from "react";
import { adjustLoyaltyPointsAction, type AdjustPointsState } from "@/modules/restaurants/loyalty-actions";

const empty: AdjustPointsState = {};

export function LoyaltyAdjustmentForm({
  restaurantId,
  customerId,
}: {
  restaurantId: string;
  customerId: string;
}) {
  const action = adjustLoyaltyPointsAction.bind(null, restaurantId, customerId);
  const [state, formAction, pending] = useActionState(action, empty);
  const [idempotencyKey, setIdempotencyKey] = useState(() => crypto.randomUUID());
  const [txType, setTxType] = useState<"ADJUSTMENT" | "REFUND" | "BONUS">("ADJUSTMENT");
  const [direction, setDirection] = useState<"CREDIT" | "DEBIT">("CREDIT");

  return (
    <form
      action={formAction}
      onSubmit={() => {
        if (state.success) setIdempotencyKey(crypto.randomUUID());
      }}
      className="space-y-4"
    >
      <input type="hidden" name="idempotencyKey" value={idempotencyKey} />
      <div className="grid gap-4 sm:grid-cols-3">
        <label className="field-label">
          Entry type
          <select
            className="field"
            name="type"
            value={txType}
            onChange={(event) => {
              const next = event.target.value as "ADJUSTMENT" | "REFUND" | "BONUS";
              setTxType(next);
              if (next === "BONUS") setDirection("CREDIT");
            }}
          >
            <option value="ADJUSTMENT">Adjustment</option>
            <option value="REFUND">Refund</option>
            <option value="BONUS">Bonus</option>
          </select>
        </label>
        <label className="field-label">
          Direction
          <select
            className="field"
            name="direction"
            value={direction}
            onChange={(event) => setDirection(event.target.value as "CREDIT" | "DEBIT")}
          >
            <option value="CREDIT">Credit (+)</option>
            {txType !== "BONUS" && <option value="DEBIT">Debit (−)</option>}
          </select>
        </label>
        <label className="field-label">
          Points
          <input className="field" name="points" type="number" min={1} max={1000000} step={1} required />
        </label>
      </div>
      <label className="field-label">
        Reason (required for audit ledger)
        <input
          className="field"
          name="reason"
          minLength={3}
          maxLength={280}
          placeholder="e.g. Refund for cancelled bill #1042"
          required
        />
      </label>
      {state.error && <p className="form-error" role="alert">{state.error}</p>}
      {state.success && (
        <p className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800" role="status">
          Ledger entry recorded. New balance: <strong>{state.balanceAfter} pts</strong>.
        </p>
      )}
      <button className="button-primary" type="submit" disabled={pending}>
        {pending ? "Recording…" : "Record immutable entry"}
      </button>
    </form>
  );
}
