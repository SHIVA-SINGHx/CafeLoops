import type { Metadata } from "next";
import Link from "next/link";
import { SetPasswordForm } from "@/components/set-password-form";
import { requireUser } from "@/modules/auth/authorization";
import { safeLocalRedirect } from "@/lib/safe-redirect";

export const metadata: Metadata = { title: "Set your password" };

export default async function SetPasswordPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  await requireUser();
  const { next } = await searchParams;
  const safeNext = safeLocalRedirect(next, process.env.APP_URL ?? "http://localhost:3000");

  return <main className="auth-layout"><section className="auth-story"><Link className="brand brand-light" href="/">cafe<span>loops</span><i>.</i></Link><div><p className="eyebrow eyebrow-light">You’re invited</p><h1>One last step<br />to join the team.</h1><p className="story-copy">Choose a password to finish setting up your CafeLoops staff account.</p></div><span className="story-footer">A hospitality toolkit for independent places.</span></section><section className="auth-panel"><div className="auth-card"><p className="eyebrow">Secure your account</p><h2>Set your password</h2><p className="panel-copy">Use at least 10 characters. You can sign in with your email after this.</p><div className="mt-8"><SetPasswordForm next={safeNext} /></div></div></section></main>;
}
