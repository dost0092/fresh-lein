// Accounts and the database. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY
// (the Vercel ↔ Supabase integration adds both). Until then the workspace runs in this
// browser only, exactly as before.
export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "";

/** True when accounts are connected. Inlined at build time, so it is safe in client code. */
export const hasSupabase = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);
