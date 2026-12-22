import { createClient, type SupabaseClient, type User } from "@supabase/supabase-js";
import { sha256 } from "@/lib/sha256";
import { SUPABASE_URL } from "@/lib/supabase/config";

// Anyone can sign up and use the app. An operator can revoke an account at any time.
// FRESHLIEN_INVITE_ONLY=on closes sign-up again: then an account needs approval first. Access lives on the account itself (app_metadata.access), so it travels in the session token and
// most checks cost nothing. Accounts made before the cutoff keep the access they already had.
// Safe in the middleware (edge) and on the server; never import it into browser code.

export type Access = "approved" | "revoked" | "pending";

/** Off by default: sign-up is open. FRESHLIEN_INVITE_ONLY=on closes it without a code change. */
export const inviteOnly = () => (process.env.FRESHLIEN_INVITE_ONLY ?? "off").trim().toLowerCase() === "on";

const CUTOFF = Date.parse(process.env.FRESHLIEN_ACCESS_CUTOFF || "2026-12-14T00:00:00Z");

const list = (v?: string) => (v ?? "").split(",").map((s) => s.trim().toLowerCase()).filter(Boolean);
const lower = (e?: string | null) => String(e ?? "").trim().toLowerCase();

// The accounts that run FreshLien. Only these can open the admin dashboard, and no setting can
// add another. This repository is public, so the addresses are kept as SHA-256 digests.
const ADMINS = new Set([
  "63e40c888b809628172b3e85fb83746525af572e1e017845e7debc8d2d1a99aa",
  "ea25ea45385a238e6245bcbe64ffe4da071e0a2ad4e5d8a509fa3bf9f79a672f",
  "615310ac125352b464c3b7562791371bebb99e198882e45248d618f7e1b39ce9",
  "695056ad0d4f831b042892a154cfd21a40754abcb997e6ba7c912c7085dc053d",
]);

/** Admins run FreshLien itself; they always have access. */
export function isAdminEmail(email?: string | null) {
  const e = lower(email);
  return Boolean(e) && ADMINS.has(sha256(e));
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
  // Open sign-up: everyone except an account that was revoked.
  const allowed = (s: Access) => s === "approved" || (s === "pending" && !inviteOnly());
  if (u.app_metadata?.access === "revoked" && !inviteOnly()) return false;
  if (u.app_metadata?.access === "approved") return true;
  if (u.app_metadata?.access !== "revoked" && (isAdminEmail(u.email) || allowListed(u.email))) return true;
  const db = accessAdmin();
  if (!db) {
    // Without an admin key, verify the current account instead of granting access by default.
    const { data } = await auth.getUser();
    return !!data.user && data.user.id === u.id && allowed(statusOf(data.user));
  }
  const hit = seen.get(u.id);
  if (hit && hit.until > Date.now()) return hit.ok;
  const { data, error } = await db.auth.admin.getUserById(u.id);
  // The record can't be read right now: while sign-up is open, the token itself decides.
  if (error || !data?.user) return !inviteOnly() && allowed(u.app_metadata?.access === "revoked" ? "revoked" : "pending");

  const status = statusOf(data.user as User);
  const ok = allowed(status);
  // An account kept from before the cutoff gets the flag, so its next token carries it.
  if (status === "approved" && data.user.app_metadata?.access !== "approved") {
    await db.auth.admin.updateUserById(u.id, { app_metadata: { access: "approved" } }).catch(() => {});
  }
  seen.set(u.id, { ok, until: Date.now() + (ok ? 45_000 : 10_000) });
  return ok;
}
