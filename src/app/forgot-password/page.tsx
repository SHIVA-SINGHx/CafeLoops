import type { Metadata } from "next";
import Link from "next/link";
import { ForgotPasswordForm } from "@/components/forgot-password-form";

export const metadata: Metadata = { title: "Forgot password" };

export default function ForgotPasswordPage() {
  return (
    <main className="auth-layout">
      <section className="auth-story">
        <Link className="brand brand-light" href="/">cafe<span>loops</span><i>.</i></Link>
        <div>
          <p className="eyebrow eyebrow-light">Account recovery</p>
          <h1>Back in the loop<br />in a minute.</h1>
          <p className="story-copy">We’ll email you a secure one-time link to set a new password.</p>
        </div>
        <span className="story-footer">A hospitality toolkit for independent places.</span>
      </section>
      <section className="auth-panel">
        <div className="auth-card">
          <p className="eyebrow">Reset password</p>
          <h2>Forgot your password?</h2>
          <p className="panel-copy">Enter your CafeLoops email and we’ll send a reset link.</p>
          <div className="mt-8">
            <ForgotPasswordForm />
          </div>
        </div>
      </section>
    </main>
  );
}
