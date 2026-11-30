import "server-only";

import { createHmac, timingSafeEqual } from "node:crypto";
import type { RoomMetrics, RoomPayload } from "./types";

// Deal Room: numbers read straight from the source APIs, then signed.
// The public link carries the payload + an HMAC. Editing any byte breaks the seal,
// and keys are used once and never stored.

const MONTHS = 12;

function secret() {
  const s = process.env.FRESHLIEN_ROOM_SECRET;
  if (!s || s.length < 32) throw new Error("Deal Rooms aren't enabled yet: set FRESHLIEN_ROOM_SECRET (32+ random characters).");
  return s;
}

const b64url = (b: Buffer | string) => Buffer.from(b).toString("base64url");

export function signRoom(payload: RoomPayload): string {
  const body = b64url(JSON.stringify(payload));
  const sig = b64url(createHmac("sha256", secret()).update(body).digest());
  return `${body}.${sig}`;
}

export type OpenedRoom = { ok: true; payload: RoomPayload } | { ok: false; reason: "tampered" | "malformed" | "disabled" };

export function openRoom(token: string): OpenedRoom {
  const [body, sig] = decodeURIComponent(token).split(".");
  if (!body || !sig) return { ok: false, reason: "malformed" };
  let key: string;
  try { key = secret(); } catch { return { ok: false, reason: "disabled" }; }
  const want = createHmac("sha256", key).update(body).digest();
  const got = Buffer.from(sig, "base64url");
  if (got.length !== want.length || !timingSafeEqual(got, want)) return { ok: false, reason: "tampered" };
  try {
    const payload = JSON.parse(Buffer.from(body, "base64url").toString("utf8")) as RoomPayload;
    return payload?.v === 1 ? { ok: true, payload } : { ok: false, reason: "malformed" };
  } catch {
    return { ok: false, reason: "malformed" };
  }
}

// ── Stripe (read-only restricted key) ───────────────────────

type StripeInvoice = { customer: string | null; amount_paid: number; currency: string; status_transitions?: { paid_at: number | null }; created: number };

function monthKey(ts: number) {
  return new Date(ts * 1000).toISOString().slice(0, 7);
}

function lastMonths(n: number): string[] {
  const now = new Date();
  // complete months only: end at last month
  return Array.from({ length: n }, (_, i) => {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - (n - i), 1));
    return d.toISOString().slice(0, 7);
  });
}

export async function readStripe(key: string): Promise<NonNullable<RoomMetrics["stripe"]>> {
  if (!/^(rk|sk)_(live|test)_/.test(key)) throw new Error("That doesn't look like a Stripe key. Use a restricted key (rk_live_…) with read access to Invoices.");
  const months = lastMonths(MONTHS);
  const since = Math.floor(Date.parse(`${months[0]}-01T00:00:00Z`) / 1000);
  const until = Math.floor(Date.parse(`${months[MONTHS - 1]}-01T00:00:00Z`) / 1000) + 31 * 86400;

  const invoices: StripeInvoice[] = [];
  let after = "";
  for (let page = 0; page < 40; page++) {
    const q = new URLSearchParams({ status: "paid", limit: "100", "created[gte]": String(since) });
    if (after) q.set("starting_after", after);
    const res = await fetch(`https://api.stripe.com/v1/invoices?${q}`, { headers: { Authorization: `Bearer ${key}` }, cache: "no-store" });
    const json = await res.json() as { data?: (StripeInvoice & { id: string })[]; has_more?: boolean; error?: { message: string } };
    if (!res.ok) throw new Error(`Stripe: ${json.error?.message ?? res.statusText}`);
    invoices.push(...(json.data ?? []));
    if (!json.has_more || !json.data?.length) break;
    after = json.data[json.data.length - 1].id;
  }

  const byMonth = new Map(months.map((m) => [m, { revenue: 0, customers: new Set<string>() }]));
  let currency = "usd";
  for (const inv of invoices) {
    const ts = inv.status_transitions?.paid_at ?? inv.created;
    if (ts > until) continue;
    const slot = byMonth.get(monthKey(ts));
    if (!slot) continue;
    currency = inv.currency || currency;
    slot.revenue += inv.amount_paid / 100;
    if (inv.customer) slot.customers.add(inv.customer);
  }

  const series = months.map((m) => ({ month: m, revenue: Math.round(byMonth.get(m)!.revenue), customers: byMonth.get(m)!.customers.size }));
  const retention = months.slice(1).map((m, i) => {
    const prev = byMonth.get(months[i])!.customers;
    const cur = byMonth.get(m)!.customers;
    const kept = [...prev].filter((c) => cur.has(c)).length;
    return { month: m, rate: prev.size ? kept / prev.size : 0 };
  }).filter((_, i) => byMonth.get(months[i])!.customers.size > 0);

  const growth = series.slice(-4).map((x, i, a) => (i === 0 || !a[i - 1].revenue ? null : x.revenue / a[i - 1].revenue - 1)).filter((g): g is number => g !== null);
  return {
    currency: currency.toUpperCase(),
    months: series,
    mrr: series[series.length - 1].revenue,
    momGrowth: growth.length ? growth.reduce((a, b) => a + b, 0) / growth.length : null,
    retention,
    payingCustomers: series[series.length - 1].customers,
  };
}

// ── GitHub (public repos; GITHUB_TOKEN optional for rate limits) ──

export async function readGithub(repo: string): Promise<NonNullable<RoomMetrics["github"]>> {
  const slug = repo.trim().replace(/^https?:\/\/github\.com\//, "").replace(/\.git$/, "").replace(/\/$/, "");
  if (!/^[\w.-]+\/[\w.-]+$/.test(slug)) throw new Error("Use the repo as owner/name, e.g. vercel/next.js.");
  const headers: Record<string, string> = { Accept: "application/vnd.github+json", "User-Agent": "deal-room" };
  if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  const gh = (path: string) => fetch(`https://api.github.com/repos/${slug}${path}`, { headers, cache: "no-store" });

  const meta = await gh("");
  if (meta.status === 404) throw new Error("GitHub: repo not found or private.");
  if (!meta.ok) throw new Error(`GitHub: ${meta.statusText}`);
  const m = await meta.json() as { stargazers_count: number; pushed_at: string; full_name: string };

  // GitHub computes stats lazily and answers 202 the first time.
  let weeks: { week: string; commits: number }[] = [];
  for (let i = 0; i < 3 && !weeks.length; i++) {
    const r = await gh("/stats/commit_activity");
    if (r.status === 200) {
      const rows = await r.json() as { week: number; total: number }[];
      weeks = rows.slice(-12).map((w) => ({ week: new Date(w.week * 1000).toISOString().slice(0, 10), commits: w.total }));
    } else await new Promise((res) => setTimeout(res, 1500));
  }
  const contribRes = await gh("/contributors?per_page=100&anon=1");
  const contributors = contribRes.ok ? (await contribRes.json() as unknown[]).length : 0;

  return { repo: m.full_name, stars: m.stargazers_count, contributors, weeks, lastPush: m.pushed_at };
}

// ── Sample room (no keys): always labelled, never signed ──

export function sampleRoom(): RoomPayload {
  const months = lastMonths(MONTHS);
  let rev = 8200;
  return {
    v: 1,
    company: "Sample Co",
    oneLiner: "This is a sample Deal Room. Real rooms read Stripe and GitHub directly.",
    claims: ["Growing 18% month over month", "112 paying customers"],
    issuedAt: new Date().toISOString(),
    metrics: {
      stripe: {
        currency: "USD",
        months: months.map((month, i) => { rev = Math.round(rev * (1.12 + (i % 3) * 0.03)); return { month, revenue: rev, customers: 40 + i * 6 }; }),
        mrr: rev,
        momGrowth: 0.17,
        retention: months.slice(1).map((month, i) => ({ month, rate: 0.9 + ((i * 7) % 8) / 100 })),
        payingCustomers: 106,
      },
      github: {
        repo: "sample/app",
        stars: 1840,
        contributors: 14,
        weeks: Array.from({ length: 12 }, (_, i) => ({ week: new Date(Date.now() - (11 - i) * 7 * 86400_000).toISOString().slice(0, 10), commits: 30 + ((i * 13) % 25) })),
        lastPush: new Date(Date.now() - 3 * 3600_000).toISOString(),
      },
    },
  };
}
