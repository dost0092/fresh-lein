import { currentUser } from "@/lib/supabase/server";

// The signed-in account: profile and synced workspace. 204 when accounts aren't connected,
// so the browser keeps working on its own copy.

type ProfileIn = { name?: string; email?: string; company?: string; website?: string; offer?: string; signature?: string; defaultBudget?: number; maxBudget?: number };

const clip = (v: unknown, n = 2000) => (typeof v === "string" ? v.slice(0, n) : undefined);
const money = (v: unknown) => (typeof v === "number" && Number.isFinite(v) && v >= 0 && v <= 10_000 ? v : undefined);

export async function GET() {
  const { db, user } = await currentUser();
  if (!db) return new Response(null, { status: 204 });
  if (!user) return Response.json({ error: "Signed out." }, { status: 401 });
  const [p, w] = await Promise.all([
    db.from("profiles").select("*").eq("id", user.id).maybeSingle(),
    db.from("workspaces").select("state").eq("user_id", user.id).maybeSingle(),
  ]);
  const r = p.data;
  return Response.json({
    user: { id: user.id, email: user.email },
    profile: r && {
      name: r.name, email: r.email || user.email, company: r.company, website: r.website, offer: r.offer, signature: r.signature,
      defaultBudget: Number(r.default_budget_usd), maxBudget: Number(r.max_budget_usd),
    },
    plan: r?.plan ?? "free",
    state: w.data?.state ?? null,
  });
}

export async function PUT(req: Request) {
  const { db, user } = await currentUser();
  if (!db) return new Response(null, { status: 204 });
  if (!user) return Response.json({ error: "Signed out." }, { status: 401 });
  const body = (await req.json().catch(() => ({}))) as { profile?: ProfileIn; state?: Record<string, unknown> };

  if (body.profile) {
    const p = body.profile;
    const row = Object.fromEntries(Object.entries({
      name: clip(p.name, 120), company: clip(p.company, 160), website: clip(p.website, 300), offer: clip(p.offer), signature: clip(p.signature, 600),
      default_budget_usd: money(p.defaultBudget), max_budget_usd: money(p.maxBudget),
    }).filter(([, v]) => v !== undefined));
    const { error } = await db.from("profiles").update(row).eq("id", user.id);
    if (error) return Response.json({ error: "Couldn't save your profile." }, { status: 500 });
  }

  if (body.state && typeof body.state === "object") {
    const state = body.state;
    if (JSON.stringify(state).length > 900_000) return Response.json({ error: "Workspace is too large to sync." }, { status: 413 });
    const { error } = await db.from("workspaces").upsert({ user_id: user.id, state });
    if (error) return Response.json({ error: "Couldn't sync your workspace." }, { status: 500 });
  }
  return Response.json({ ok: true });
}
