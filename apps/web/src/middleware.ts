import { hasAccess } from "@/lib/access";
import { isBlockedEmail } from "@/lib/blocked";
import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { SUPABASE_ANON_KEY, SUPABASE_URL, hasSupabase } from "@/lib/supabase/config";

// Keeps the account session fresh and puts the workspace behind sign-in once accounts are
// connected. Without them it does nothing and the workspace runs in the browser as before.
export async function middleware(req: NextRequest) {
  if (!hasSupabase) return NextResponse.next();

  // A sign-in code that landed anywhere but the callback (Supabase falls back to its Site URL
  // when a redirect isn't on its allow list) is forwarded there, so the sign-in still finishes.
  const code = req.nextUrl.searchParams.get("code");
  if (code && req.nextUrl.pathname !== "/auth/callback") {
    const to = req.nextUrl.clone();
    to.pathname = "/auth/callback";
    to.search = "";
    to.searchParams.set("code", code);
    const flow = req.nextUrl.searchParams.get("sb_flow_id");
    if (flow) to.searchParams.set("sb_flow_id", flow);
    to.searchParams.set("next", req.nextUrl.searchParams.get("next") ?? "/app");
    return NextResponse.redirect(to);
  }
  // The landing page only needs the check above; it stays fast for everyone else.
  if (req.nextUrl.pathname === "/") return NextResponse.next();

  let res = NextResponse.next({ request: req });
  const db = createServerClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    cookies: {
      getAll: () => req.cookies.getAll(),
      setAll: (list, headers) => {
        list.forEach(({ name, value }) => req.cookies.set(name, value));
        res = NextResponse.next({ request: req });
        list.forEach(({ name, value, options }) => res.cookies.set(name, value, options));
        Object.entries(headers ?? {}).forEach(([k, v]) => res.headers.set(k, v));
      },
    },
  });
  // Verified locally when the project uses asymmetric signing keys; refreshes an expired session.
  const { data } = await db.auth.getClaims();
  if (data?.claims?.sub && isBlockedEmail(data.claims.email as string | undefined)) {
    // A blocked account: end the session and land on the login page with a plain message.
    await db.auth.signOut().catch(() => {});
    const onLogin = req.nextUrl.pathname === "/login";
    const to = req.nextUrl.clone();
    to.pathname = "/login";
    to.search = "?error=blocked";
    const out = onLogin ? NextResponse.next() : NextResponse.redirect(to);
    res.cookies.getAll().forEach((c) => out.cookies.set(c));
    req.cookies.getAll().filter((c) => c.name.startsWith("sb-")).forEach((c) => out.cookies.set(c.name, "", { path: "/", maxAge: 0 }));
    return out;
  }
  const claims = data?.claims;
  const signedIn = Boolean(claims?.sub);
  const path = req.nextUrl.pathname;

  // Invite-only: a signed-in account waiting for approval sees the access page, not the app.
  // Only the app and the access page pay for this check; login and sign-up stay as they were.
  const go = (pathname: string) => {
    const to = req.nextUrl.clone();
    to.pathname = pathname;
    to.search = "";
    const out = NextResponse.redirect(to);
    res.cookies.getAll().forEach((c) => out.cookies.set(c));
    return out;
  };
  if (path === "/access") {
    if (!signedIn) return go("/login");
    const ok = await hasAccess({ id: claims!.sub as string, email: claims!.email as string | undefined, app_metadata: claims!.app_metadata as Record<string, unknown> | undefined });
    return ok ? go("/app") : res;
  }
  if (signedIn && path.startsWith("/app")) {
    const ok = await hasAccess({ id: claims!.sub as string, email: claims!.email as string | undefined, app_metadata: claims!.app_metadata as Record<string, unknown> | undefined });
    if (!ok) return go("/access");
  }

  if (!signedIn && path.startsWith("/app")) {
    const to = req.nextUrl.clone();
    to.pathname = "/login";
    to.search = `?next=${encodeURIComponent(path + req.nextUrl.search)}`;
    return NextResponse.redirect(to);
  }
  if (signedIn && (path === "/login" || path === "/signup")) {
    const to = req.nextUrl.clone();
    to.pathname = "/app";
    to.search = "";
    return NextResponse.redirect(to);
  }
  return res;
}

// Pages only. API routes check the user themselves (and refresh the session there), so running
// the middleware on them too would pay for the same Supabase round trip twice on every request.
export const config = { matcher: ["/", "/app/:path*", "/access", "/login", "/signup"] };
