import type { Metadata } from "next";
import Link from "next/link";
import { AuthForm } from "@/components/auth-form";
import { loginAction } from "@/modules/auth/actions";

export const metadata: Metadata = { title: "Sign in" };

export default function LoginPage() {
  return <AuthPage eyebrow="Welcome back" title="Your cafe, in the loop." description="Sign in to manage your restaurant workspace." mode="login" action={loginAction} />;
}

function AuthPage(props: { eyebrow: string; title: string; description: string; mode: "login" | "signup"; action: typeof loginAction }) {
  return <main className="auth-layout"><section className="auth-story"><Link className="brand brand-light" href="/">cafe<span>loops</span><i>.</i></Link><div><p className="eyebrow eyebrow-light">Scan. Reward. Return.</p><h1>Make every visit<br />feel like a favorite.</h1><p className="story-copy">A calmer way to bring guests back to the places they love.</p></div><span className="story-footer">A hospitality toolkit for independent places.</span></section><section className="auth-panel"><div className="auth-card"><p className="eyebrow">{props.eyebrow}</p><h2>{props.title}</h2><p className="panel-copy">{props.description}</p><div className="mt-8"><AuthForm mode={props.mode} action={props.action} /></div></div></section></main>;
}
