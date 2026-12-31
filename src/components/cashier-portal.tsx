"use client";

import { useRef, useState } from "react";
import { CheckCircle2, Search, ShieldCheck } from "lucide-react";
import { confirmCouponRedemptionAction, previewCouponAction } from "@/modules/restaurants/cashier-actions";

type Branch = { id: string; name: string; city: string };
type Quote = { customerName: string; rewardLabel: string; billTotalPaise: number; discountPaise: number; netPaise: number };
type Receipt = { bill_id: string; bill_total_paise: number; discount_paise: number; net_paise: number; reward_label: string; loyalty_earned: number; loyalty_balance: number };
const money = (paise: number) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" }).format(paise / 100);

export function CashierPortal({ restaurantId, branches }: { restaurantId: string; branches: Branch[] }) {
  const [branchId, setBranchId] = useState(branches[0]?.id ?? "");
  const [couponCode, setCouponCode] = useState("");
  const [billAmount, setBillAmount] = useState("");
  const [quote, setQuote] = useState<Quote | null>(null);
  const [receipt, setReceipt] = useState<Receipt | null>(null);
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const idempotencyKey = useRef<string | null>(null);

  async function validate(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(""); setReceipt(null); setPending(true);
    try {
      const result = await previewCouponAction(restaurantId, branchId, couponCode, billAmount);
      if (result.error || !result.quote) { setQuote(null); setError(result.error ?? "Coupon is not eligible."); return; }
      setQuote(result.quote);
      idempotencyKey.current = crypto.randomUUID();
    } catch {
      setQuote(null); setError("Could not check the coupon. Try again.");
    } finally { setPending(false); }
  }

  async function confirm() {
    if (!quote || !idempotencyKey.current) return;
    setPending(true); setError("");
    try {
      const result = await confirmCouponRedemptionAction(restaurantId, branchId, couponCode, quote.billTotalPaise, idempotencyKey.current);
      if (result.error || !result.receipt) { setError(result.error ?? "Redemption failed."); return; }
      setReceipt(result.receipt); setQuote(null);
    } catch {
      setError("The cashier connection was interrupted. Retry confirmation safely.");
    } finally { setPending(false); }
  }

  if (receipt) return <section className="cashier-receipt" aria-live="polite"><CheckCircle2 size={32} /><p className="eyebrow">Redemption complete</p><h2>{receipt.reward_label}</h2><div className="receipt-amounts"><span>Bill amount<b>{money(receipt.bill_total_paise)}</b></span><span>Discount<b>−{money(receipt.discount_paise)}</b></span><span className="receipt-net">Net payable<b>{money(receipt.net_paise)}</b></span></div><p className="receipt-loyalty">{receipt.loyalty_earned ? `${receipt.loyalty_earned} loyalty points earned · Balance ${receipt.loyalty_balance}` : "Visit and bill recorded."}</p><button className="button-secondary" onClick={() => { setReceipt(null); setQuote(null); setCouponCode(""); setBillAmount(""); idempotencyKey.current = null; }}>Validate next coupon</button></section>;

  return <div className="cashier-workflow"><form className="cashier-form" onSubmit={validate}>
    <label className="field-label">Branch<select className="field" value={branchId} onChange={(event) => { setBranchId(event.target.value); setQuote(null); }} required>{branches.map((branch) => <option value={branch.id} key={branch.id}>{branch.name} · {branch.city}</option>)}</select></label>
    <label className="field-label">Coupon code<input className="field cashier-code" value={couponCode} onChange={(event) => { setCouponCode(event.target.value.toUpperCase()); setQuote(null); }} placeholder="Enter the guest’s code" autoCapitalize="characters" autoComplete="off" required /></label>
    <label className="field-label">Bill amount (₹)<input className="field" type="number" inputMode="decimal" min="0.01" max="20000000" step="0.01" value={billAmount} onChange={(event) => { setBillAmount(event.target.value); setQuote(null); }} required /></label>
    {error && <p className="form-error" role="alert">{error}</p>}
    {!quote && <button className="button-primary" disabled={pending || branches.length === 0} type="submit"><Search size={15} />{pending ? "Checking…" : "Validate coupon"}</button>}
  </form>
  {quote && <section className="cashier-quote"><p className="eyebrow">Review before confirming</p><h2>{quote.rewardLabel}</h2><p className="cashier-customer">Guest · {quote.customerName}</p><div className="receipt-amounts"><span>Bill amount<b>{money(quote.billTotalPaise)}</b></span><span>Discount<b>−{money(quote.discountPaise)}</b></span><span className="receipt-net">Net payable<b>{money(quote.netPaise)}</b></span></div>{error && <p role="alert" className="form-error">{error}</p>}<div className="cashier-confirm-row"><span><ShieldCheck size={16} /> Confirm once the bill is final</span><button type="button" className="button-primary" disabled={pending} onClick={confirm}>{pending ? "Saving…" : "Confirm redemption"}</button></div></section>}
  </div>;
}
