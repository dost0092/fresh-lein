import "server-only";

import type { User } from "@supabase/supabase-js";
import { accessAdmin, forgetAccess, isAdminEmail, statusOf, type Access } from "./access";
import { EMAIL_RE } from "./validate";

// The operator's side of invite-only access: who is waiting, who is in, and the switch for each.

export type Client = { id: string; email: string; name: string; createdAt: string; lastSignIn: string | null; status: Access; admin: boolean; via: string };

const nameOf = (u: User) => {
  const m = u.user_metadata ?? {};
  return String(m.full_name ?? m.name ?? "").trim();
};

async function allUsers(): Promise<User[]> {
  const db = accessAdmin();
  if (!db) return [];
  const out: User[] = [];
  for (let page = 1; page <= 20; page++) {
    const { data, error } = await db.auth.admin.listUsers({ page, perPage: 500 });
    if (error) throw new Error(error.message);
    out.push(...data.users);
    if (data.users.length < 500) break;
  }
  return out;
}

export async function listClients(): Promise<Client[]> {
  const users = await allUsers();
  const order: Record<Access, number> = { pending: 0, approved: 1, revoked: 2 };
  return users
    .filter((u) => u.email)
    .map((u) => ({
      id: u.id,
      email: u.email!,
      name: nameOf(u),
      createdAt: u.created_at,
      lastSignIn: u.last_sign_in_at ?? null,
      status: statusOf(u),
      admin: isAdminEmail(u.email),
      via: String(u.app_metadata?.provider ?? "email"),
    }))
    .sort((a, b) => order[a.status] - order[b.status] || b.createdAt.localeCompare(a.createdAt));
}

/**
 * Approves or revokes by email. Approving an address with no account yet creates one, already
 * confirmed, so the person can log in with an email code or Google straight away.
 */
export async function setAccess(rawEmail: string, status: "approved" | "revoked"): Promise<{ ok: true; created: boolean } | { ok: false; error: string }> {
  const db = accessAdmin();
  if (!db) return { ok: false, error: "Accounts aren't connected on this server." };
  const email = rawEmail.trim().toLowerCase();
  if (!EMAIL_RE.test(email)) return { ok: false, error: "Enter a full email address." };
  if (status === "revoked" && isAdminEmail(email)) return { ok: false, error: "That's an operator account. Remove it from FRESHLIEN_ADMIN_EMAILS first." };
  const user = (await allUsers()).find((u) => u.email?.toLowerCase() === email);
  if (!user) {
    if (status === "revoked") return { ok: false, error: "No account with that email." };
    const { error } = await db.auth.admin.createUser({ email, email_confirm: true, app_metadata: { access: "approved" } });
    return error ? { ok: false, error: error.message } : { ok: true, created: true };
  }
  const { error } = await db.auth.admin.updateUserById(user.id, { app_metadata: { access: status } });
  forgetAccess(user.id);
  return error ? { ok: false, error: error.message } : { ok: true, created: false };
}
