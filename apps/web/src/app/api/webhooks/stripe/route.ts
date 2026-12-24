import { createHmac, timingSafeEqual } from "node:crypto";
import { grantEmails, resumeAfterPayment } from "@/lib/billing";
import { emailsFor, isPlan } from "@/lib/plans";
import { supabaseAdmin } from "@/lib/supabase/server";

// The only place a payment turns into emails. Every request is checked against
// STRIPE_WEBHOOK_SECRET, and every grant is keyed by the Stripe object id, so retries are safe.
// Stripe → Developers → Webhooks → add <site>/api/webhooks/stripe with:
// checkout.session.completed, invoice.paid, customer.subscription.deleted

function verify(raw: string, header: string | null, secret: string) {
  if (!header) return false;
  const parts = header.split(",").map((kv) => kv.trim().split("=") as [string, string]);
  const t = parts.find(([k]) => k === "t")?.[1];
  if (!t || Math.abs(Date.now() / 1000 - Number(t)) > 600) return false;
  const want = createHmac("sha256", secret).update(`${t}.${raw}`).digest();
  return parts.filter(([k]) => k === "v1").some(([, v]) => {
    const got = Buffer.from(v, "hex");
    return got.length === want.length && timingSafeEqual(got, want);
  });
}

type Obj = Record<string, unknown> & { id: string; metadata?: Record<string, string> };
const meta = (o: Obj) => o.metadata ?? {};

export async function POST(req: Request) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  const db = supabaseAdmin();
  if (!secret || !db) return Response.json({ error: "Not configured." }, { status: 503 });
  const raw = await req.text();
  if (!verify(raw, req.headers.get("stripe-signature"), secret)) return Response.json({ error: "Bad signature." }, { status: 400 });
  const event = JSON.parse(raw) as { type: string; data: { object: Obj } };
  const o = event.data.object;

  if (event.type === "checkout.session.completed") {
    const owner = meta(o).owner_id || String(o.client_reference_id ?? "");
    if (!owner) return Response.json({ ok: true, skipped: "no owner" });
    const customer = typeof o.customer === "string" ? o.customer : null;
    const amount = Number(o.amount_total ?? 0);
    if (meta(o).kind === "topup") {
      const emails = Math.max(0, Math.floor(Number(meta(o).emails) || 0));
      if (emails) await grantEmails(owner, emails, "topup", `stripe:${o.id}`, amount);
      await db.from("payments").upsert({ id: o.id, owner_id: owner, kind: "topup", emails, amount_cents: amount, currency: String(o.currency ?? "usd") });
      await db.from("profiles").update({ paid_ever: true, ...(customer ? { stripe_customer_id: customer } : {}) }).eq("id", owner);
    } else if (meta(o).kind === "plan" && isPlan(meta(o).plan)) {
      // Emails for the month arrive with invoice.paid; this records the plan.
      await db.from("profiles").update({ plan: meta(o).plan, paid_ever: true, ...(customer ? { stripe_customer_id: customer } : {}) }).eq("id", owner);
      await db.from("payments").upsert({ id: o.id, owner_id: owner, kind: "plan", plan: meta(o).plan, amount_cents: amount, currency: String(o.currency ?? "usd") });
    }
    await resumeAfterPayment(owner);
  }

  if (event.type === "invoice.paid") {
    // Subscription metadata sits in different places across Stripe API versions.
    const parent = (o.parent as { subscription_details?: { metadata?: Record<string, string> } } | undefined)?.subscription_details?.metadata;
    const legacy = (o.subscription_details as { metadata?: Record<string, string> } | undefined)?.metadata;
    const m = parent ?? legacy ?? {};
    if (m.owner_id && isPlan(m.plan) && m.plan !== "free") {
      const emails = emailsFor(m.emails, Number(o.subtotal ?? o.amount_paid ?? 0));
      await grantEmails(m.owner_id, emails, "plan", `stripe:${o.id}`, Number(o.amount_paid ?? 0));
      const end = Number((o.period_end as number | undefined) ?? 0);
      await db.from("profiles").update({ plan: m.plan, paid_ever: true, ...(end ? { plan_renews_at: new Date(end * 1000).toISOString() } : {}) }).eq("id", m.owner_id);
      await resumeAfterPayment(m.owner_id);
    }
  }

  if (event.type === "customer.subscription.deleted") {
    const owner = meta(o).owner_id;
    // Emails already bought stay on the account; only the monthly refill stops.
    if (owner) await db.from("profiles").update({ plan: "free", plan_renews_at: null }).eq("id", owner);
  }

  return Response.json({ ok: true });
}
