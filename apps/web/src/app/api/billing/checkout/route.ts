import { isPlan, PAID_PLANS, PLANS, TOPUPS } from "@/lib/plans";
import { currentUser, supabaseAdmin } from "@/lib/supabase/server";

// Stripe Checkout for a monthly plan or a one-off email pack. Prices are built here from
// lib/plans.ts, so the only Stripe settings are STRIPE_SECRET_KEY and STRIPE_WEBHOOK_SECRET.
// Emails are added by the signed webhook, never by this route or the success page.
export async function POST(req: Request) {
  const { plan, topup } = (await req.json().catch(() => ({}))) as { plan?: string; topup?: string };
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) return Response.json({ error: "Payments aren't connected yet.", notConfigured: true }, { status: 501 });
  const { user } = await currentUser();
  if (!user) return Response.json({ error: "Sign in to continue." }, { status: 401 });

  const origin = new URL(req.url).origin;
  const body = new URLSearchParams({
    client_reference_id: user.id,
    "metadata[owner_id]": user.id,
    allow_promotion_codes: "true",
    cancel_url: `${origin}/app/billing`,
  });
  const db = supabaseAdmin();
  const { data: prof, error } = db ? await db.from("profiles").select("stripe_customer_id, email, plan").eq("id", user.id).maybeSingle() : { data: null, error: true };
  if (plan && (error || !prof)) return Response.json({ error: "We couldn’t verify your current plan. Please try again." }, { status: 503 });
  if (plan && prof?.plan && prof.plan !== "free") {
    return Response.json({ error: "You already have a subscription. Contact support from Billing to change plans." }, { status: 409 });
  }
  if (prof?.stripe_customer_id) body.set("customer", prof.stripe_customer_id);
  else if (user.email) body.set("customer_email", user.email);

  if (plan) {
    if (!isPlan(plan) || !PAID_PLANS.includes(plan)) return Response.json({ error: "Pick a paid plan." }, { status: 400 });
    const p = PLANS[plan];
    body.set("mode", "subscription");
    body.set("line_items[0][quantity]", "1");
    body.set("line_items[0][price_data][currency]", "usd");
    body.set("line_items[0][price_data][unit_amount]", String(p.price * 100));
    body.set("line_items[0][price_data][recurring][interval]", "month");
    body.set("line_items[0][price_data][product_data][name]", `FreshLien ${p.name} · ${p.emails.toLocaleString("en-US")} emails a month`);
    body.set("metadata[kind]", "plan");
    body.set("metadata[plan]", plan);
    body.set("subscription_data[metadata][owner_id]", user.id);
    body.set("subscription_data[metadata][plan]", plan);
    body.set("subscription_data[metadata][emails]", String(p.emails));
    body.set("success_url", `${origin}/app/billing?paid=${plan}`);
  } else {
    const t = TOPUPS.find((x) => x.id === topup);
    if (!t) return Response.json({ error: "Pick an email pack." }, { status: 400 });
    body.set("mode", "payment");
    body.set("line_items[0][quantity]", "1");
    body.set("line_items[0][price_data][currency]", "usd");
    body.set("line_items[0][price_data][unit_amount]", String(t.price * 100));
    body.set("line_items[0][price_data][product_data][name]", `${t.emails.toLocaleString("en-US")} FreshLien emails`);
    body.set("metadata[kind]", "topup");
    body.set("metadata[emails]", String(t.emails));
    body.set("success_url", `${origin}/app/billing?paid=${t.id}`);
  }

  const res = await fetch("https://api.stripe.com/v1/checkout/sessions", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/x-www-form-urlencoded" },
    body,
  });
  const json = (await res.json()) as { url?: string; error?: { message?: string } };
  if (!res.ok || !json.url) return Response.json({ error: json.error?.message ?? "Checkout failed." }, { status: 502 });
  return Response.json({ url: json.url });
}
