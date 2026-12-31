"use client";

import { useActionState, useState } from "react";
import { createRewardCampaignAction } from "@/modules/restaurants/campaign-actions";

type RewardType = "PERCENTAGE" | "FIXED" | "FREE_ITEM" | "CUSTOM";
type RewardDraft = { rewardType: RewardType; label: string; value: string; probability: string; minimumBill: string; maximumDiscount: string };
const emptyReward = (): RewardDraft => ({ rewardType: "PERCENTAGE", label: "", value: "", probability: "", minimumBill: "", maximumDiscount: "" });
const initialState: { error?: string; success?: boolean } = {};

export function CampaignForm({ restaurantId }: { restaurantId: string }) {
  const action = createRewardCampaignAction.bind(null, restaurantId);
  const [state, formAction, pending] = useActionState(action, initialState);
  const [rewards, setRewards] = useState<RewardDraft[]>([emptyReward()]);
  const probabilityTotal = rewards.reduce((total, reward) => total + (Number(reward.probability) || 0), 0);

  function change(index: number, key: keyof RewardDraft, value: string) {
    setRewards((current) => current.map((reward, i) => i === index ? { ...reward, [key]: value } : reward));
  }

  return <form action={formAction} className="campaign-form">
    <input type="hidden" name="ruleCount" value={rewards.length} />
    <label className="field-label">Campaign name<input className="field" name="name" minLength={2} maxLength={120} required placeholder="Weekend welcome reward" /></label>
    <div className="campaign-settings-grid">
      <label className="field-label">Starts at <span className="muted">India Standard Time</span><input className="field" name="startsAt" type="datetime-local" /></label>
      <label className="field-label">Ends at <span className="muted">optional</span><input className="field" name="endsAt" type="datetime-local" /></label>
      <label className="field-label">Reward quota <span className="muted">blank means no quota</span><input className="field" name="quota" type="number" min="1" step="1" /></label>
      <label className="field-label">Claims per customer<input className="field" name="perCustomerLimit" type="number" min="1" max="100" step="1" required /></label>
    </div>
    <div className="campaign-rule-heading"><div><p className="eyebrow">Reward outcomes</p><h3>Set the reward draw</h3><p>Probabilities are configured by you. Any share below 100% means a customer can receive no reward.</p></div></div>
    {rewards.map((reward, index) => <fieldset className="reward-rule-editor" key={index}>
      <legend>Outcome {index + 1}</legend>
      <div className="campaign-settings-grid">
        <label className="field-label">Reward type<select className="field" name={`rewardType_${index}`} value={reward.rewardType} onChange={(event) => change(index, "rewardType", event.target.value)}><option value="PERCENTAGE">Percentage discount</option><option value="FIXED">Fixed discount</option><option value="FREE_ITEM">Free item</option><option value="CUSTOM">Custom reward</option></select></label>
        <label className="field-label">Customer-facing reward<input className="field" name={`label_${index}`} value={reward.label} onChange={(event) => change(index, "label", event.target.value)} required minLength={2} maxLength={120} placeholder="10% off your bill" /></label>
        <label className="field-label">{reward.rewardType === "PERCENTAGE" ? "Discount percent" : reward.rewardType === "FIXED" ? "Discount amount (₹)" : "Cashier discount value (₹)"}<input className="field" name={`value_${index}`} type="number" min={reward.rewardType === "PERCENTAGE" ? "1" : "0.01"} max={reward.rewardType === "PERCENTAGE" ? "100" : "100000000"} step={reward.rewardType === "PERCENTAGE" ? "1" : "0.01"} value={reward.value} onChange={(event) => change(index, "value", event.target.value)} required /></label>
        <label className="field-label">Probability (%)<input className="field" name={`probability_${index}`} type="number" min="0.01" max="100" step="0.01" value={reward.probability} onChange={(event) => change(index, "probability", event.target.value)} required /></label>
        <label className="field-label">Minimum bill (₹) <span className="muted">optional</span><input className="field" name={`minimumBill_${index}`} type="number" min="0" step="0.01" value={reward.minimumBill} onChange={(event) => change(index, "minimumBill", event.target.value)} /></label>
        <label className="field-label">Maximum discount (₹) <span className="muted">optional</span><input className="field" name={`maximumDiscount_${index}`} type="number" min="0.01" step="0.01" value={reward.maximumDiscount} onChange={(event) => change(index, "maximumDiscount", event.target.value)} /></label>
      </div>
      {rewards.length > 1 && <button className="button-quiet" type="button" onClick={() => setRewards((current) => current.filter((_, i) => i !== index))}>Remove outcome</button>}
    </fieldset>)}
    <div className="campaign-form-footer"><span className={probabilityTotal > 100 ? "probability-warning" : "muted"}>Configured total: {probabilityTotal.toFixed(2)}%</span>{rewards.length < 10 && <button className="button-secondary" type="button" onClick={() => setRewards((current) => [...current, emptyReward()])}>Add reward outcome</button>}</div>
    {state.error && <p className="form-error" role="alert">{state.error}</p>}
    {state.success && <p className="form-success" role="status">Campaign created. Its schedule and configured outcomes are saved.</p>}
    <button className="button-primary" type="submit" disabled={pending}>{pending ? "Saving campaign…" : "Create campaign"}</button>
  </form>;
}
