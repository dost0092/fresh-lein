import { isBlockedEmail } from "@/lib/blocked";
import { blockedResponse } from "@/lib/siteBlock";
import { supabaseAdmin } from "@/lib/supabase/server";

const EMAIL = /^[^\s@]{1,64}@[^\s@]{1,190}\.[a-z]{2,24}$/i;

// Footer newsletter. Stores the address when the database is connected; otherwise says so
// plainly instead of pretending it worked.
export async function POST(req: Request) {
  let email = "";
  try { email = String(((await req.json()) as { email?: unknown }).email ?? "").trim().toLowerCase(); } catch { /* bad body */ }
  if (isBlockedEmail(email)) return blockedResponse(req, "newsletter");
  if (!EMAIL.test(email)) return Response.json({ error: "That doesn't look like an email address." }, { status: 400 });
  const db = supabaseAdmin();
  if (!db) return Response.json({ error: "Sign-ups open soon. Email hello@freshlien.com to hear first." }, { status: 503 });
  const { error } = await db.from("subscribers").upsert({ email, source: "footer" }, { onConflict: "email", ignoreDuplicates: true });
  if (error) return Response.json({ error: "Couldn't save that right now. Try again in a minute." }, { status: 502 });
  return Response.json({ ok: true });
}
