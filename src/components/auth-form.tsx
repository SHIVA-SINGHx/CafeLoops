"use client";

import Link from "next/link";
import { useActionState } from "react";
import type { AuthActionState } from "@/modules/auth/actions";

type Props = { mode: "login" | "signup"; action: (state: AuthActionState, data: FormData) => Promise<AuthActionState> };
const initial: AuthActionState = {};

export function AuthForm({ mode, action }: Props) {
  const [state, formAction, pending] = useActionState(action, initial);
  const isSignup = mode === "signup";
  return (
    <form action={formAction} className="space-y-5">
      <label className="field-label">Work email<input className="field" name="email" type="email" autoComplete="email" required maxLength={254} /></label>
      <label className="field-label">Password<input className="field" name="password" type="password" autoComplete={isSignup ? "new-password" : "current-password"} required minLength={10} maxLength={128} /><span className="field-hint flex items-center justify-between gap-3"><span>At least 10 characters.</span>{!isSignup && <Link className="text-[var(--coffee)] underline underline-offset-4" href="/forgot-password">Forgot password?</Link>}</span></label>
      {state.error && <p role="alert" className="form-error">{state.error}</p>}
      {state.message && <p role="status" className="form-success">{state.message}</p>}
      <button className="button-primary w-full" disabled={pending}>{pending ? "Please wait…" : isSignup ? "Create account" : "Sign in"}</button>
      <p className="text-center text-sm text-[var(--ink-muted)]">{isSignup ? "Already have an account? " : "New to CafeLoops? "}<Link className="text-[var(--coffee)] underline underline-offset-4" href={isSignup ? "/login" : "/signup"}>{isSignup ? "Sign in" : "Create an account"}</Link></p>
    </form>
  );
}
