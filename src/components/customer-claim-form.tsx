"use client";

import { useRef, useState } from "react";

type Reward = {
  campaignName: string;
  type: "PERCENTAGE" | "FIXED" | "FREE_ITEM" | "CUSTOM" | null;
  label: string;
  value: number | null;
  minimumBillPaise: number | null;
  maximumDiscountPaise: number | null;
  couponCode: string | null;
};

function rupees(paise: number) {
  return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 2 }).format(paise / 100);
}

export function CustomerClaimForm({ slug }: { slug: string }) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [reward, setReward] = useState<Reward | null>(null);
  const [revealed, setRevealed] = useState(false);
  const idempotencyKey = useRef<string | null>(null);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setPending(true);
    const values = new FormData(event.currentTarget);
    idempotencyKey.current ??= crypto.randomUUID();
    try {
      const response = await fetch("/api/public/claims", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slug,
          name: values.get("name"),
          phone: values.get("phone"),
          dateOfBirth: values.get("dateOfBirth") || "",
          marketingOptIn: values.get("marketingOptIn") === "on",
          idempotencyKey: idempotencyKey.current,
        }),
      });
      const data = await response.json() as { error?: string; reward?: Reward };
      if (!response.ok || !data.reward) {
        setError(data.error ?? "We could not complete the claim. Please try again.");
        return;
      }
      setReward(data.reward);
      setRevealed(false);
    } catch {
      setError("Connection interrupted. Please try again.");
    } finally {
      setPending(false);
    }
  }

  if (reward) return <section className="claim-result" aria-live="polite">
    <p className="eyebrow">{reward.campaignName}</p>
    {!revealed ? <button className="scratch-cover" onClick={() => setRevealed(true)}><span>✦</span><b>Tap to reveal your reward</b><small>Your reward has already been securely selected.</small></button> : <div className="reward-reveal">
      <span className="reward-sparkle" aria-hidden="true">✦</span>
      <h2>{reward.label}</h2>
      {reward.couponCode ? <><p className="reward-note">Show this code to the cashier before paying.</p><code className="coupon-code">{reward.couponCode}</code>{reward.minimumBillPaise ? <small>Minimum bill {rupees(reward.minimumBillPaise)}</small> : null}{reward.maximumDiscountPaise ? <small>Maximum discount {rupees(reward.maximumDiscountPaise)}</small> : null}</> : <p className="reward-note">Thanks for visiting. Come back and try again soon.</p>}
    </div>}
  </section>;

  return <form className="customer-claim-form" onSubmit={submit}>
    <label className="field-label">Your name<input className="field" name="name" autoComplete="name" minLength={2} maxLength={120} required /></label>
    <label className="field-label">Mobile number<input className="field" name="phone" type="tel" autoComplete="tel" inputMode="tel" placeholder="10-digit Indian mobile number" maxLength={24} required /><small className="field-hint">Used to identify your rewards at this cafe.</small></label>
    <label className="field-label">Date of birth <span className="muted">optional</span><input className="field" name="dateOfBirth" type="date" max={new Date().toISOString().slice(0, 10)} /></label>
    <label className="consent-check"><input name="marketingOptIn" type="checkbox" /><span>Yes, this cafe may send me promotional WhatsApp messages. I can withdraw consent later.</span></label>
    <p className="consent-explainer">Providing your number is not consent to promotional messages. Your details are shared with this cafe to manage this reward.</p>
    {error && <p className="form-error" role="alert">{error}</p>}
    <button className="button-primary claim-submit" type="submit" disabled={pending}>{pending ? "Checking your reward…" : "Get my reward"}</button>
  </form>;
}
