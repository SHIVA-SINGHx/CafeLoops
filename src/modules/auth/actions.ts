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
  const origin = process.env.APP_URL ?? "http://localhost:3000";
  const { data, error } = await supabase.auth.signUp({
    ...parsed.data,
    options: { emailRedirectTo: `${origin}/auth/callback?next=/onboarding` },
  });
  if (error) return { error: "Account setup could not be completed. Please try again." };
  if (!data.session) return { message: "Check your email to confirm your account, then sign in to continue." };
  redirect("/onboarding");
}

export async function signOutAction() {
  const supabase = await createSupabaseServerClient();
  await supabase.auth.signOut();
  redirect("/login");
}
