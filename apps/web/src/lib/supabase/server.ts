import "server-only";

import { createServerClient } from "@supabase/ssr";
import { createClient, type SupabaseClient, type User } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { SUPABASE_ANON_KEY, SUPABASE_URL, hasSupabase } from "./config";

/** Request-scoped client acting as the signed-in user (row-level security applies). */
export async function supabaseServer(): Promise<SupabaseClient | null> {
  if (!hasSupabase) return null;
  const jar = await cookies();
  return createServerClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    cookies: {
      getAll: () => jar.getAll(),
      setAll: (list) => {
        // Server components can't set cookies; the middleware refreshes the session instead.
        try { list.forEach(({ name, value, options }) => jar.set(name, value, options)); } catch { /* read-only context */ }
      },
    },
  });
}

/** The signed-in user and their client, or nulls when signed out or not connected. */
export async function currentUser(): Promise<{ db: SupabaseClient | null; user: User | null }> {
  const db = await supabaseServer();
  if (!db) return { db: null, user: null };
  const { data } = await db.auth.getUser();
  return { db, user: data.user ?? null };
}

let admin: SupabaseClient | null = null;

/**
 * Service-role client for server work with no user attached (provider webhooks, bookings).
 * Bypasses row-level security, so it never runs on anything a visitor controls directly.
 */
export function supabaseAdmin(): SupabaseClient | null {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY ?? process.env.SUPABASE_SECRET_KEY;
  const url = SUPABASE_URL || process.env.SUPABASE_URL || "";
  if (!url || !key) return null;
  admin ??= createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  return admin;
}
