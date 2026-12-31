"use client";

import { useActionState } from "react";
import { setInitialPasswordAction, type PasswordActionState } from "@/modules/auth/password-actions";

const empty: PasswordActionState = {};

export function SetPasswordForm({ next }: { next: string }) {
  const [state, formAction, pending] = useActionState(setInitialPasswordAction, empty);
  return <form action={formAction} className="space-y-5">
    <input type="hidden" name="next" value={next} />
    <label className="field-label">Create a password<input className="field" name="password" type="password" autoComplete="new-password" minLength={10} maxLength={128} required /><span className="field-hint">At least 10 characters.</span></label>
    <label className="field-label">Confirm password<input className="field" name="confirmPassword" type="password" autoComplete="new-password" minLength={10} maxLength={128} required /></label>
    {state.error && <p className="form-error" role="alert">{state.error}</p>}
    <button className="button-primary w-full" disabled={pending}>{pending ? "Saving…" : "Set password and continue"}</button>
  </form>;
}
