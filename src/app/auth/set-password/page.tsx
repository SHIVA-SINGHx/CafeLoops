import type { Metadata } from "next";
import Link from "next/link";
import { SetPasswordForm } from "@/components/set-password-form";
import { requireUser } from "@/modules/auth/authorization";
import { safeLocalRedirect } from "@/lib/safe-redirect";

export const metadata: Metadata = { title: "Set your password" };

export default async function SetPasswordPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { supabase, user } = await requireUser();
  const { next } = await searchParams;
  const safeNext = safeLocalRedirect(next, process.env.APP_URL ?? "http://localhost:3000");

  const { data: membership } = await supabase
    .from("restaurant_members")
    .select("role, restaurant_id, restaurants(name)")
    .eq("user_id", user.id)
    .eq("active", true)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  const restaurantRecord = membership?.restaurants as { name?: string } | null | undefined;
  const restaurantName = restaurantRecord?.name;
  const assignedRole = membership?.role;

  return (
    <main className="auth-layout">
      <section className="auth-story">
        <Link className="brand brand-light" href="/">cafe<span>loops</span><i>.</i></Link>
        <div>
          <p className="eyebrow eyebrow-light">You’re invited</p>
          <h1>One last step<br />to join the team.</h1>
          <p className="story-copy">
            Choose or generate a strong password to finish setting up your CafeLoops staff account.
          </p>
        </div>
        <span className="story-footer">A hospitality toolkit for independent places.</span>
      </section>
      <section className="auth-panel">
        <div className="auth-card">
          <p className="eyebrow">Secure your account</p>
          <h2>Set your password</h2>
          <p className="panel-copy">Use at least 10 characters. You can sign in with this email and password after saving.</p>
          <div className="mt-5 rounded-xl border border-stone-200 bg-stone-50 px-4 py-3 text-sm text-stone-700 space-y-1">
            <p><span className="font-medium text-stone-900">Email:</span> {user.email ?? "Invited account"}</p>
            {assignedRole && (
              <p>
                <span className="font-medium text-stone-900">Assigned role:</span>{" "}
                <span className="inline-block rounded-full bg-stone-900 px-2 py-0.5 text-xs font-medium text-white">
                  {assignedRole}
                </span>
              </p>
            )}
            {restaurantName && (
              <p><span className="font-medium text-stone-900">Restaurant:</span> {restaurantName}</p>
            )}
          </div>
          <div className="mt-6">
            <SetPasswordForm next={safeNext} />
          </div>
        </div>
      </section>
    </main>
  );
}
