import { supabaseAdmin } from "@/lib/supabase/server";
import { isBlockedEmail } from "@/lib/blocked";
import { blockedResponse } from "@/lib/siteBlock";
import { validDemoStart } from "@/lib/booking";
import { EMAIL_RE } from "@/lib/validate";

// A call booked on /book, kept in the database next to the email the host receives.
export async function POST(req: Request) {
  const db = supabaseAdmin();
  if (!db) return new Response(null, { status: 204 });
  const b = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const str = (v: unknown, n: number) => (typeof v === "string" ? v.trim().slice(0, n) : "");
  const name = str(b.name, 120), email = str(b.email, 200), startsAt = str(b.startsAt, 40);
  if (isBlockedEmail(email)) return blockedResponse(req, "booking");
  const when = Date.parse(startsAt);
  // Only plausible bookings: a real address and a time within the booking horizon.
  if (!name || !EMAIL_RE.test(email) || !validDemoStart(when)) {
    return Response.json({ error: "Incomplete booking." }, { status: 400 });
  }
  const { error } = await db.from("bookings").insert({
    name, email, company: str(b.company, 160) || null, topic: str(b.topic, 2000) || null, starts_at: new Date(when).toISOString(), timezone: str(b.timezone, 120) || null,
  });
  if (error) { console.error("[bookings]", error.message); return Response.json({ error: "Couldn't save." }, { status: 500 }); }
  return Response.json({ ok: true });
}

/** Times already asked for, so nobody else is offered them. Times only: never who booked. */
export async function GET() {
  const db = supabaseAdmin();
  if (!db) return Response.json({ taken: [] });
  const { data } = await db.from("bookings").select("starts_at").gte("starts_at", new Date().toISOString()).limit(500);
  return Response.json({ taken: [...new Set((data ?? []).map((r) => Date.parse(String(r.starts_at))))] }, { headers: { "Cache-Control": "no-store" } });
}
