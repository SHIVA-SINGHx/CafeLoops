import type { Metadata } from "next";
import Link from "next/link";
import { AuthForm } from "@/components/auth-form";
import { signupAction } from "@/modules/auth/actions";

export const metadata: Metadata = { title: "Create account" };

export default function SignupPage() {
  return <main className="auth-layout"><section className="auth-story"><Link className="brand brand-light" href="/">cafe<span>loops</span><i>.</i></Link><div><p className="eyebrow eyebrow-light">A better kind of regular</p><h1>Turn good visits<br />into great habits.</h1><p className="story-copy">Start with your restaurant and first branch. You can add the rest as you grow.</p></div><span className="story-footer">Thoughtfully made for independent hospitality.</span></section><section className="auth-panel"><div className="auth-card"><p className="eyebrow">Get started</p><h2>Create your account</h2><p className="panel-copy">Use your work email to set up your CafeLoops workspace.</p><div className="mt-8"><AuthForm mode="signup" action={signupAction} /></div></div></section></main>;
}
