import { NextResponse, type NextRequest } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { safeLocalRedirect } from "@/lib/safe-redirect";

export async function GET(request: NextRequest) {
  const baseUrl = process.env.APP_URL?.replace(/\/+$/, "") || request.url;
  const code = request.nextUrl.searchParams.get("code");
  const tokenHash = request.nextUrl.searchParams.get("token_hash");
  const tokenType = request.nextUrl.searchParams.get("type");
  const next = request.nextUrl.searchParams.get("next");
  const safeNext = safeLocalRedirect(next, baseUrl, "/onboarding");
  if (code) {
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(new URL(safeNext, baseUrl));
  }
  if (tokenHash && tokenType === "invite") {
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type: "invite" });
    if (!error) return NextResponse.redirect(new URL(safeNext, baseUrl));
    console.error("Invite callback verifyOtp failed:", error.message);
  }
  return NextResponse.redirect(new URL("/login?error=auth_callback", baseUrl));
}
