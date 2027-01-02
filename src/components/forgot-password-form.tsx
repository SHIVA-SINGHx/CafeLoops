"use client";

import Link from "next/link";
import { useActionState } from "react";
import { requestPasswordResetAction, type AuthActionState } from "@/modules/auth/actions";

const initial: AuthActionState = {};

export function ForgotPasswordForm() {
  const [state, formAction, pending] = useActionState(requestPasswordResetAction, initial);

  return (
    <form action={formAction} className="space-y-5">
      <label className="field-label">
        Work email
        <input className="field" name="email" type="email" autoComplete="email" required maxLength={254} />
      </label>
      {state.error && <p role="alert" className="form-error">{state.error}</p>}
      {state.message && <p role="status" className="form-success">{state.message}</p>}
      <button className="button-primary w-full" disabled={pending}>
        {pending ? "Sending…" : "Send reset link"}
      </button>
      <p className="text-center text-sm text-[var(--ink-muted)]">
        Remembered your password?{" "}
        <Link className="text-[var(--coffee)] underline underline-offset-4" href="/login">
          Back to sign in
        </Link>
      </p>
    </form>
  );
}
