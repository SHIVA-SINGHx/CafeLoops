"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { safeLocalRedirect } from "@/lib/safe-redirect";

export type PasswordActionState = { error?: string };
const passwordSchema = z.object({
  password: z.string().min(10).max(128),
  confirmPassword: z.string().min(10).max(128),
});

export async function setInitialPasswordAction(_previous: PasswordActionState, formData: FormData): Promise<PasswordActionState> {
  const parsed = passwordSchema.safeParse({
    password: String(formData.get("password") ?? ""),
    confirmPassword: String(formData.get("confirmPassword") ?? ""),
  });
  if (!parsed.success) return { error: "Use a password between 10 and 128 characters." };
  if (parsed.data.password !== parsed.data.confirmPassword) return { error: "The passwords do not match." };

  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "This invite has expired. Ask a restaurant owner to send another invitation." };
  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (error) return { error: "The password could not be saved. Try again or request a new invitation." };

  const next = String(formData.get("next") ?? "");
  const safeNext = safeLocalRedirect(next, process.env.APP_URL ?? "http://localhost:3000");
  redirect(safeNext);
}
