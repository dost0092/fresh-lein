import { PLANS, type PlanId } from "@/lib/plans";

// Creates a Stripe Checkout session for a plan.
// Needs STRIPE_SECRET_KEY and STRIPE_PRICE_PRO / STRIPE_PRICE_SCALE.
export async function POST(req: Request) {
  const { plan } = (await req.json()) as { plan: PlanId };
  if (plan !== "pro" && plan !== "scale") return Response.json({ error: "Pick Pro or Scale." }, { status: 400 });

  const key = process.env.STRIPE_SECRET_KEY;
  const price = plan === "pro" ? process.env.STRIPE_PRICE_PRO : process.env.STRIPE_PRICE_SCALE;
  if (!key || !price) {
    return Response.json({ error: "Billing isn't connected yet.", notConfigured: true }, { status: 501 });
  }

  const origin = new URL(req.url).origin;
  const body = new URLSearchParams({
    mode: "subscription",
    "line_items[0][price]": price,
    "line_items[0][quantity]": "1",
    success_url: `${origin}/app/billing?upgraded=${plan}`,
    cancel_url: `${origin}/app/billing`,
    "metadata[plan]": plan,
    allow_promotion_codes: "true",
  });

  const res = await fetch("https://api.stripe.com/v1/checkout/sessions", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/x-www-form-urlencoded" },
    body,
  });
  const json = (await res.json()) as { url?: string; error?: { message?: string } };
  if (!res.ok || !json.url) return Response.json({ error: json.error?.message ?? "Checkout failed." }, { status: 502 });
  return Response.json({ url: json.url, plan: PLANS[plan].name });
}
