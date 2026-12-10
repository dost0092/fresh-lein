import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { SUPABASE_ANON_KEY, SUPABASE_URL, hasSupabase } from "@/lib/supabase/config";

// Keeps the account session fresh and puts the workspace behind sign-in once accounts are
// connected. Without them it does nothing and the workspace runs in the browser as before.
export async function middleware(req: NextRequest) {
  if (!hasSupabase) return NextResponse.next();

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
  const { data } = await db.auth.getUser();

  const path = req.nextUrl.pathname;
  if (!data.user && path.startsWith("/app")) {
    const to = req.nextUrl.clone();
    to.pathname = "/login";
    to.search = `?next=${encodeURIComponent(path + req.nextUrl.search)}`;
    return NextResponse.redirect(to);
  }
  if (data.user && (path === "/login" || path === "/signup")) {
    const to = req.nextUrl.clone();
    to.pathname = "/app";
    to.search = "";
    return NextResponse.redirect(to);
  }
  return res;
}

export const config = { matcher: ["/app/:path*", "/login", "/signup", "/api/me", "/api/account", "/api/projects", "/api/campaigns/:path*", "/api/inbox/:path*", "/api/billing/:path*", "/api/plan", "/api/integrations", "/api/rooms/:path*"] };
