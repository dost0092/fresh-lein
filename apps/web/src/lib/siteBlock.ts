import { NextResponse } from "next/server";
import { BLOCKED_MESSAGE } from "@/lib/blocked";
import { SUPABASE_URL } from "@/lib/supabase/config";

// Closing the whole website to people on a blocked email domain (see lib/blocked.ts).
// Nobody's email is known on a first visit, so the site closes the moment one is used anywhere
// (login, Google sign-in, demo, booking, newsletter, a data-room link): their browser gets a
// long-lived cookie and their internet address goes into public.blocked_ips for 90 days
// (supabase/migrations/008_blocked_visitors.sql). From then on every page answers "not available".
// Uses plain fetch, so it runs in the middleware (edge) and on the server alike.

export const BLOCK_COOKIE = "fl_closed";
export const BLOCK_COOKIE_OPTIONS = { path: "/", maxAge: 60 * 60 * 24 * 365 * 5, httpOnly: true, sameSite: "lax" as const, secure: true };

const key = () => process.env.SUPABASE_SERVICE_ROLE_KEY ?? process.env.SUPABASE_SECRET_KEY ?? "";
const headers = () => {
  const k = key();
  // Legacy service-role keys are JWTs and go in Authorization too; new secret keys only in apikey.
  return { apikey: k, ...(k.startsWith("eyJ") ? { Authorization: `Bearer ${k}` } : {}), "Content-Type": "application/json" };
};

/** The visitor's internet address, as Vercel reports it. */
export function clientIp(h: Headers): string {
  return (h.get("x-real-ip") ?? h.get("x-forwarded-for")?.split(",")[0] ?? "").trim();
}

/** This machine or a private network: never saved, so local testing can't lock anyone out. */
const isLocal = (ip: string) => /^(::1|::ffff:127\.|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|fc|fd|fe80)/i.test(ip);

/** Addresses closed by hand, without a database entry: FRESHLIEN_BLOCKED_IPS="1.2.3.4,5.6.7.8". */
const manual = () => (process.env.FRESHLIEN_BLOCKED_IPS ?? "").split(",").map((s) => s.trim()).filter(Boolean);

// The list is read at most once a minute per server instance, so pages stay fast.
let cache: { at: number; ips: Set<string> } | null = null;

async function closedIps(): Promise<Set<string>> {
  if (cache && Date.now() - cache.at < 60_000) return cache.ips;
  const ips = new Set(manual());
  if (SUPABASE_URL && key()) {
    try {
      const res = await fetch(`${SUPABASE_URL}/rest/v1/blocked_ips?select=ip&expires_at=gt.${new Date().toISOString()}`, { headers: headers(), cache: "no-store" });
      if (res.ok) ((await res.json()) as { ip: string }[]).forEach((r) => ips.add(r.ip));
    } catch { /* database unreachable: keep the site open rather than closing it for everyone */ }
  }
  cache = { at: Date.now(), ips };
  return ips;
}

export async function isClosedIp(ip: string): Promise<boolean> {
  return Boolean(ip) && (await closedIps()).has(ip);
}

/** Saves the address so every page refuses it from now on. Never throws. */
export async function closeIp(ip: string, reason: string): Promise<void> {
  if (!ip || isLocal(ip) || !SUPABASE_URL || !key()) return;
  try {
    await fetch(`${SUPABASE_URL}/rest/v1/blocked_ips?on_conflict=ip`, {
      method: "POST",
      headers: { ...headers(), Prefer: "resolution=merge-duplicates,return=minimal" },
      body: JSON.stringify({ ip, reason: reason.slice(0, 200), expires_at: new Date(Date.now() + 90 * 86_400_000).toISOString() }),
      cache: "no-store",
    });
    cache?.ips.add(ip);
  } catch { /* the cookie still closes the site for this browser */ }
}

/** What a closed visitor sees on every page. Plain, no detail about why. */
export function closedPage(): Response {
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Not available</title></head><body style="margin:0;min-height:100vh;display:grid;place-items:center;font-family:system-ui,-apple-system,sans-serif;color:#1a1f2b;background:#fafafa"><p style="font-size:16px">This website isn't available.</p></body></html>`;
  return new Response(html, { status: 403, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" } });
}

/** The answer to a form that used a blocked email: refuse it and close the site to this visitor. */
export async function blockedResponse(req: Request, where: string): Promise<Response> {
  await closeIp(clientIp(req.headers), where);
  const res = NextResponse.json({ error: BLOCKED_MESSAGE }, { status: 403 });
  res.cookies.set(BLOCK_COOKIE, "1", BLOCK_COOKIE_OPTIONS);
  return res;
}

