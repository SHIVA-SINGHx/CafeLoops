"use client";

import { useActionState } from "react";
import { createRestaurantAction, type ActionState } from "@/modules/restaurants/actions";

const initialState: ActionState = {};

export function OnboardingForm() {
  const [state, action, pending] = useActionState(createRestaurantAction, initialState);
  return (
    <form action={action} className="space-y-8">
      <section className="space-y-4">
        <div><p className="eyebrow">Your business</p><h2 className="section-title">Tell us about your place</h2></div>
        <label className="field-label">Restaurant name<input className="field" name="restaurantName" required minLength={2} maxLength={120} placeholder="e.g. Monsoon Coffee" /></label>
        <label className="field-label">Business type<select className="field" name="businessType" defaultValue="CAFE"><option value="CAFE">Cafe</option><option value="RESTAURANT">Restaurant</option><option value="BAKERY">Bakery</option><option value="OTHER">Other</option></select></label>
        <label className="field-label">Contact phone <span className="muted">(optional)</span><input className="field" name="contactPhone" type="tel" maxLength={32} placeholder="+91 ..." /></label>
      </section>
      <section className="space-y-4">
        <div><p className="eyebrow">First branch</p><h2 className="section-title">Where customers visit</h2></div>
        <label className="field-label">Branch name<input className="field" name="branchName" required minLength={2} maxLength={120} defaultValue="Main branch" /></label>
        <label className="field-label">Address<input className="field" name="addressLine1" required minLength={3} maxLength={200} autoComplete="street-address" /></label>
        <label className="field-label">Address line 2 <span className="muted">(optional)</span><input className="field" name="addressLine2" maxLength={200} /></label>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="field-label">City<input className="field" name="city" required autoComplete="address-level2" /></label>
          <label className="field-label">State<input className="field" name="state" required autoComplete="address-level1" /></label>
          <label className="field-label">Postal code<input className="field" name="postalCode" required autoComplete="postal-code" /></label>
          <label className="field-label">Timezone<select className="field" name="timezone" defaultValue="Asia/Kolkata"><option value="Asia/Kolkata">India Standard Time (Asia/Kolkata)</option><option value="Asia/Dubai">Gulf Standard Time (Asia/Dubai)</option><option value="Europe/London">United Kingdom (Europe/London)</option><option value="America/New_York">Eastern Time (America/New_York)</option></select></label>
        </div>
      </section>
      {state.error && <p role="alert" className="form-error">{state.error}</p>}
      <button className="button-primary w-full" disabled={pending}>{pending ? "Setting up…" : "Create restaurant"}</button>
    </form>
  );
}
