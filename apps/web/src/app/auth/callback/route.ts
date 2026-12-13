import { hasAccess } from "@/lib/access";
import { isBlockedEmail } from "@/lib/blocked";
import { NextResponse } from "next/server";
import { supabaseServer } from "@/lib/supabase/server";

// Where Google sign-in and email links land: trade the code for a session, then go on.
// The session cookies are written by the server client before the redirect, so the next page
// (and the browser client) sees you signed in straight away.
export async function GET(req: Request) {
  const url = new URL(req.url);
  const code = url.searchParams.get("code");
  const next = url.searchParams.get("next") ?? "/app/welcome";
  const safeNext = next.startsWith("/") && !next.startsWith("//") ? next : "/app";
  const fail = (reason: string) => NextResponse.redirect(new URL(`/login?error=${reason}&next=${encodeURIComponent(safeNext)}`, url.origin));

  // Google or Supabase can send the visitor back with an error instead of a code
  // (they cancelled, or the provider refused). Say so rather than a generic "expired".
  if (url.searchParams.get("error")) return fail(url.searchParams.get("error") === "access_denied" ? "cancelled" : "provider");

  const db = await supabaseServer();
  if (!db || !code) return fail("link");
  const flowId = url.searchParams.get("sb_flow_id");
  const { error } = await db.auth.exchangeCodeForSession(code, flowId ? { flowId } : undefined);
  if (error) {
    console.error("[auth/callback] exchange failed:", error.message);
    return fail(/verifier/i.test(error.message) ? "browser" : "link");
  }
  const { data } = await db.auth.getUser();
  if (isBlockedEmail(data.user?.email)) {
    await db.auth.signOut().catch(() => {});
    return NextResponse.redirect(new URL("/login?error=blocked", url.origin));
  }
  // No self-serve accounts: a Google sign-in with no approved FreshLien account ends here.
  // The attempt still shows on the Clients page, so the operator sees who tried.
  if (data.user && !(await hasAccess(data.user))) {
    await db.auth.signOut().catch(() => {});
    return NextResponse.redirect(new URL("/login?error=no_account", url.origin));
  }
  return NextResponse.redirect(new URL(safeNext, url.origin));
}
