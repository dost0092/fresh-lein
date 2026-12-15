import { hasAccess, inviteOnly, isAdminEmail } from "@/lib/access";
import { isBlockedEmail } from "@/lib/blocked";
import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { SUPABASE_ANON_KEY, SUPABASE_URL, hasSupabase } from "@/lib/supabase/config";
import { BLOCK_COOKIE, BLOCK_COOKIE_OPTIONS, clientIp, closeIp, closedPage, isClosedIp } from "@/lib/siteBlock";

// Pages that need the session; every other page only gets the closed-site check below.
const isWorkspace = (p: string) => p === "/app" || p.startsWith("/app/") || p === "/print/deck";
const SESSION_PATHS = (p: string) => p === "/" || p === "/login" || p === "/signup" || isWorkspace(p);

/** A signed-in operator (FRESHLIEN_ADMIN_EMAILS) is never shut out by an address block. */
async function isOperatorSession(req: NextRequest) {
  if (!hasSupabase) return false;
  const db = createServerClient(SUPABASE_URL, SUPABASE_ANON_KEY, { cookies: { getAll: () => req.cookies.getAll(), setAll: () => {} } });
  const { data } = await db.auth.getClaims().catch(() => ({ data: null }));
  return isAdminEmail(data?.claims?.email as string | undefined);
}

export async function middleware(req: NextRequest) {
  const path = req.nextUrl.pathname;
  // Closed to blocked-domain visitors (lib/siteBlock.ts): this browser, or this internet address.
  // An address block still lets the login page through, so an operator who shares the address
  // can sign in; once signed in as an operator, every page opens.
  if (req.cookies.get(BLOCK_COOKIE)) return closedPage();
  const ip = clientIp(req.headers);
  if (ip && path !== "/login" && !path.startsWith("/auth/") && (await isClosedIp(ip)) && !(await isOperatorSession(req))) return closedPage();

  if (!SESSION_PATHS(path)) return NextResponse.next();
  const workspace = isWorkspace(path);
  const booking = () => NextResponse.redirect(new URL("/demo", req.url));
  if (path === "/login" && req.nextUrl.searchParams.get("error") === "no_account") return booking();
  if (!hasSupabase) {
    if (inviteOnly() && (workspace || path === "/login")) return booking();
    return NextResponse.next();
  }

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
    // A blocked account: end the session and close the whole site to this browser and address.
    await db.auth.signOut().catch(() => {});
    await closeIp(ip, "signed-in session");
    const out = closedPage();
    const cookies = [`${BLOCK_COOKIE}=1; Path=/; Max-Age=${BLOCK_COOKIE_OPTIONS.maxAge}; HttpOnly; Secure; SameSite=Lax`,
      ...req.cookies.getAll().filter((c) => c.name.startsWith("sb-")).map((c) => `${c.name}=; Path=/; Max-Age=0`)];
    cookies.forEach((c) => out.headers.append("Set-Cookie", c));
    return out;
  }
  const claims = data?.claims;
  const signedIn = Boolean(claims?.sub);

  // Invite-only: only approved accounts reach the app. Only workspace routes pay for this check.
  const go = (pathname: string, search = "") => {
    const to = req.nextUrl.clone();
    to.pathname = pathname;
    to.search = search;
    const out = NextResponse.redirect(to);
    res.cookies.getAll().forEach((c) => out.cookies.set(c));
    return out;
  };
  if (signedIn && workspace) {
    const ok = await hasAccess({ id: claims!.sub as string, email: claims!.email as string | undefined, app_metadata: claims!.app_metadata as Record<string, unknown> | undefined }, db.auth);
    if (!ok) {
      await db.auth.signOut({ scope: "local" }).catch(() => {});
      const out = go("/demo");
      req.cookies.getAll().filter((c) => c.name.startsWith("sb-")).forEach((c) => out.cookies.set(c.name, "", { path: "/", maxAge: 0 }));
      return out;
    }
  }

  if (!signedIn && workspace) {
    if (inviteOnly()) return go("/demo");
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

// Every page and API route except static files, so a closed visitor gets nothing. The session work
// above still runs only on SESSION_PATHS; API routes check the user themselves.
export const config = { matcher: ["/((?!_next/static|_next/image|favicon|icon|apple-icon|robots.txt|sitemap.xml|.*\\.(?:png|jpg|jpeg|gif|svg|webp|ico|mp4|woff2?|txt|xml)$).*)"] };
