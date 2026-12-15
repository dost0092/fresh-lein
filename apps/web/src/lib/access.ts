import { createClient, type SupabaseClient, type User } from "@supabase/supabase-js";
import { SUPABASE_URL } from "@/lib/supabase/config";

// FreshLien is invite-only: an account uses the app once it's approved, after a call or an email.
// Access lives on the account itself (app_metadata.access), so it travels in the session token and
// most checks cost nothing. Accounts made before the cutoff keep the access they already had.
// Safe in the middleware (edge) and on the server; never import it into browser code.

export type Access = "approved" | "revoked" | "pending";

/** FRESHLIEN_INVITE_ONLY=off reopens self-serve sign-up without a code change. */
export const inviteOnly = () => (process.env.FRESHLIEN_INVITE_ONLY ?? "on").trim().toLowerCase() !== "off";

const CUTOFF = Date.parse(process.env.FRESHLIEN_ACCESS_CUTOFF || "2026-12-14T00:00:00Z");

const list = (v?: string) => (v ?? "").split(",").map((s) => s.trim().toLowerCase()).filter(Boolean);
const lower = (e?: string | null) => String(e ?? "").trim().toLowerCase();

/** Operators run FreshLien itself; they always have access. */
export function isAdminEmail(email?: string | null) {
  const e = lower(email);
  return Boolean(e) && list(process.env.FRESHLIEN_ADMIN_EMAILS).includes(e);
}

/** FRESHLIEN_ALLOWED_EMAILS: full addresses or whole domains ("acme.com"), no approval needed. */
function allowListed(email?: string | null) {
  const e = lower(email);
  const domain = e.split("@")[1];
  if (!domain) return false;
  return list(process.env.FRESHLIEN_ALLOWED_EMAILS).some((x) => x === e || x.replace(/^@/, "") === domain);
}

/** Where an account stands, from its record (fresh from the admin API, or the session token). */
export function statusOf(u: { email?: string | null; created_at?: string; app_metadata?: Record<string, unknown> | null }): Access {
  const flag = u.app_metadata?.access;
  if (flag === "approved" || flag === "revoked") return flag;
  if (isAdminEmail(u.email) || allowListed(u.email)) return "approved";
  if (u.created_at && Date.parse(u.created_at) < CUTOFF) return "approved";
  return "pending";
}

let admin: SupabaseClient | null | undefined;
export function accessAdmin(): SupabaseClient | null {
  if (admin !== undefined) return admin;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY ?? process.env.SUPABASE_SECRET_KEY;
  const url = SUPABASE_URL || process.env.SUPABASE_URL || "";
  admin = url && key ? createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } }) : null;
  return admin;
}

// Per-instance memory: approvals show up within seconds, approved accounts aren't re-checked often.
const seen = new Map<string, { ok: boolean; until: number }>();
export const forgetAccess = (id: string) => seen.delete(id);

/**
 * Whether this signed-in account may use the app. The token's own flag answers for approved
 * accounts; anything else is checked against the live record, since an approval made after the
 * token was issued isn't in it yet. Fails closed when the record can't be read.
 */
export async function hasAccess(u: { id: string; email?: string | null; app_metadata?: Record<string, unknown> | null }, auth: SupabaseClient["auth"]): Promise<boolean> {
  if (!inviteOnly()) return true;
  if (u.app_metadata?.access === "approved") return true;
  if (u.app_metadata?.access !== "revoked" && (isAdminEmail(u.email) || allowListed(u.email))) return true;
  const db = accessAdmin();
  if (!db) {
    // Without an admin key, verify the current account instead of granting access by default.
    const { data } = await auth.getUser();
    return !!data.user && data.user.id === u.id && statusOf(data.user) === "approved";
  }
  const hit = seen.get(u.id);
  if (hit && hit.until > Date.now()) return hit.ok;
  const { data, error } = await db.auth.admin.getUserById(u.id);
  if (error || !data?.user) return false;
  const status = statusOf(data.user as User);
  const ok = status === "approved";
  // An account kept from before the cutoff gets the flag, so its next token carries it.
  if (ok && data.user.app_metadata?.access !== "approved") {
    await db.auth.admin.updateUserById(u.id, { app_metadata: { access: "approved" } }).catch(() => {});
  }
  seen.set(u.id, { ok, until: Date.now() + (ok ? 300_000 : 10_000) });
  return ok;
}
