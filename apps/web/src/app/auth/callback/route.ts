import { inviteOnly, statusOf } from "@/lib/access";
import { isBlockedEmail } from "@/lib/blocked";
import { NextResponse } from "next/server";
import { supabaseServer } from "@/lib/supabase/server";
import { BLOCK_COOKIE, BLOCK_COOKIE_OPTIONS, clientIp, closeIp } from "@/lib/siteBlock";

// Where Google sign-in and email links land: trade the code for a session, then go on.
// The session cookies are written by the server client before the redirect, so the next page
// (and the browser client) sees you signed in straight away.
export async function GET(req: Request) {
  const url = new URL(req.url);
  const code = url.searchParams.get("code");
  const next = url.searchParams.get("next") ?? "/app/welcome";
  const safeNext = next.startsWith("/") && !next.startsWith("//") && !next.includes("\\") && new URL(next, url.origin).origin === url.origin ? next : "/app";
  const fail = (reason: string) => NextResponse.redirect(new URL(`/login?error=${reason}&next=${encodeURIComponent(safeNext)}`, url.origin));

  // Google or Supabase can send the visitor back with an error instead of a code
  // (they cancelled, or the provider refused). Say so rather than a generic "expired".
  if (inviteOnly() && url.searchParams.get("error_code") === "signup_disabled") {
    return NextResponse.redirect(new URL("/demo", url.origin));
  }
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
    // A blocked domain: sign out and close the whole site to this browser and address.
    await db.auth.signOut().catch(() => {});
    await closeIp(clientIp(req.headers), "sign-in");
    const out = NextResponse.redirect(new URL("/", url.origin));
    out.cookies.set(BLOCK_COOKIE, "1", BLOCK_COOKIE_OPTIONS);
    return out;
  }
  if (!data.user) {
    await db.auth.signOut({ scope: "local" });
    return fail("link");
  }
  // getUser returns the current account record, including legacy creation dates.
  const access = statusOf(data.user);
  if (access === "revoked" || (inviteOnly() && access !== "approved")) {
    await db.auth.signOut({ scope: "local" });
    return access === "revoked" ? fail("revoked") : NextResponse.redirect(new URL("/demo", url.origin));
  }
  return NextResponse.redirect(new URL(safeNext, url.origin));
}
