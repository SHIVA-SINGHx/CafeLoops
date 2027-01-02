"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export type AuthActionState = { error?: string; message?: string };
const credentialsSchema = z.object({
  email: z.email().max(254),
  password: z.string().min(10).max(128),
});

function parseCredentials(formData: FormData) {
  return credentialsSchema.safeParse({
    email: String(formData.get("email") ?? "").trim().toLowerCase(),
    password: String(formData.get("password") ?? ""),
  });
}

export async function loginAction(_previous: AuthActionState, formData: FormData): Promise<AuthActionState> {
  const parsed = parseCredentials(formData);
  if (!parsed.success) return { error: "Enter a valid email and a password of at least 10 characters." };
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error) return { error: "Sign in failed. Check your details or create an account." };
  redirect("/dashboard");
}

export async function signupAction(_previous: AuthActionState, formData: FormData): Promise<AuthActionState> {
  const parsed = parseCredentials(formData);
  if (!parsed.success) return { error: "Enter a valid email and a password of at least 10 characters." };
  const supabase = await createSupabaseServerClient();
  const origin = process.env.APP_URL?.replace(/\/+$/, "") ?? "http://localhost:3000";
  const { data, error } = await supabase.auth.signUp({
    ...parsed.data,
    options: { emailRedirectTo: `${origin}/auth/callback?next=/onboarding` },
  });
  if (error) {
    console.error("Supabase signup error:", error.code ?? error.status, error.message);
    if (error.code === "user_already_exists" || /already registered/i.test(error.message)) {
      return { error: "An account with this email already exists. Try signing in instead." };
    }
    if (error.code === "over_email_send_rate_limit" || /rate limit/i.test(error.message)) {
      return { error: "Too many confirmation emails sent. Wait a bit or enable Custom SMTP in Supabase Auth settings." };
    }
    if (error.code === "email_address_invalid" || /invalid.*email/i.test(error.message)) {
      return { error: "Please use a valid email address." };
    }
    if (error.code === "weak_password") {
      return { error: "Choose a stronger password (at least 10 characters)." };
    }
    if (/error sending confirmation email/i.test(error.message)) {
      return { error: "Confirmation email could not be sent. Check Supabase Auth SMTP settings." };
    }
    return { error: "Account setup could not be completed. Please try again." };
  }
  if (!data.session) return { message: "Check your email to confirm your account, then sign in to continue." };
  redirect("/onboarding");
}

const resetSchema = z.object({
  email: z.email().max(254),
});

export async function requestPasswordResetAction(_previous: AuthActionState, formData: FormData): Promise<AuthActionState> {
  const parsed = resetSchema.safeParse({
    email: String(formData.get("email") ?? "").trim().toLowerCase(),
  });
  if (!parsed.success) return { error: "Enter a valid email address." };
  const supabase = await createSupabaseServerClient();
  const origin = process.env.APP_URL?.replace(/\/+$/, "") ?? "http://localhost:3000";
  const { error } = await supabase.auth.resetPasswordForEmail(parsed.data.email, {
    redirectTo: `${origin}/auth/callback?next=/auth/set-password%3Fnext%3D/dashboard`,
  });
  if (error) {
    console.error("Supabase password reset error:", error.code ?? error.status, error.message);
    if (error.code === "over_email_send_rate_limit" || /rate limit/i.test(error.message)) {
      return { error: "Too many reset emails requested. Please wait a bit before trying again." };
    }
    if (/error sending/i.test(error.message)) {
      return { error: "Reset email could not be sent right now. Check Supabase Auth SMTP settings." };
    }
  }
  return { message: "If an account exists for that email, a password reset link has been sent." };
}

export async function signOutAction() {
  const supabase = await createSupabaseServerClient();
  await supabase.auth.signOut();
  redirect("/login");
}
