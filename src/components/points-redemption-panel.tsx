"use client";

import { useActionState, useState } from "react";
import { CheckCircle2, Gift } from "lucide-react";
import { redeemLoyaltyPointsAction, type RedeemPointsState } from "@/modules/restaurants/loyalty-actions";

type Branch = { id: string; name: string; city: string };
const empty: RedeemPointsState = {};
const money = (paise: number) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" }).format(paise / 100);

export function PointsRedemptionPanel({
  restaurantId,
  branches,
}: {
  restaurantId: string;
  branches: Branch[];
}) {
  const action = redeemLoyaltyPointsAction.bind(null, restaurantId);
  const [state, formAction, pending] = useActionState(action, empty);
  const [idempotencyKey, setIdempotencyKey] = useState(() => crypto.randomUUID());
  const [dismissedTxId, setDismissedTxId] = useState<string | null>(null);

  const activeReceipt =
    state.receipt && state.receipt.transaction_id !== dismissedTxId ? state.receipt : null;

  if (activeReceipt) {
    return (
      <section className="cashier-receipt" aria-live="polite">
        <CheckCircle2 size={28} />
        <p className="eyebrow">Points redeemed</p>
        <h2>{activeReceipt.customer_name}</h2>
        <div className="receipt-amounts">
          <span>Points used<b>−{activeReceipt.points_redeemed} pts</b></span>
          <span className="receipt-net">Discount value<b>{money(activeReceipt.discount_paise)}</b></span>
          <span>New balance<b>{activeReceipt.balance_after} pts</b></span>
        </div>
        <button
          type="button"
          className="button-secondary"
          onClick={() => {
            setDismissedTxId(activeReceipt.transaction_id);
            setIdempotencyKey(crypto.randomUUID());
          }}
        >
          Redeem another
        </button>
      </section>
    );
  }

  return (
    <form action={formAction} className="cashier-form">
      <input type="hidden" name="idempotencyKey" value={idempotencyKey} />
      <label className="field-label">
        Branch
        <select className="field" name="branchId" defaultValue={branches[0]?.id ?? ""} required>
          {branches.map((branch) => (
            <option value={branch.id} key={branch.id}>
              {branch.name} · {branch.city}
            </option>
          ))}
        </select>
      </label>
      <label className="field-label">
        Guest phone number
        <input
          className="field"
          name="phone"
          type="tel"
          inputMode="numeric"
          placeholder="10-digit mobile number"
          autoComplete="off"
          required
        />
      </label>
      <label className="field-label">
        Points to redeem
        <input
          className="field"
          name="points"
          type="number"
          inputMode="numeric"
          min={1}
          max={1000000}
          step={1}
          placeholder="e.g. 100"
          required
        />
      </label>
      <label className="field-label">
        Note (optional)
        <input className="field" name="reason" maxLength={280} placeholder="Applied on counter bill" />
      </label>
      {state.error && <p className="form-error" role="alert">{state.error}</p>}
      <button className="button-primary" type="submit" disabled={pending || branches.length === 0}>
        <Gift size={15} />
        {pending ? "Redeeming…" : "Redeem points"}
      </button>
    </form>
  );
}
