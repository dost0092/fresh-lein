import { listProjects } from "@/lib/billing";
import { isPlan, PLANS } from "@/lib/plans";
import { CLOSED_MESSAGE, isClosedDomain } from "@/lib/closedDomains";
import { productDomain } from "@/lib/productDomain";
import { currentUser, supabaseAdmin } from "@/lib/supabase/server";
import type { Goal, Vertical } from "@/lib/types";

const GOALS: Goal[] = ["investors", "buyers", "customers", "partners", "hiring"];
const VERTICALS: Vertical[] = ["fundraising", "real_estate", "sales", "partners", "hiring"];
const clip = (v: unknown, n: number) => (typeof v === "string" ? v.trim().slice(0, n) : "");

export async function GET() {
  const { user } = await currentUser();
  if (!user) return Response.json({ error: "Sign in to continue." }, { status: 401 });
  return Response.json({ projects: await listProjects(user.id) });
}

/** A project is the company or offer campaigns run for: its website, what it sells, who signs. */
export async function POST(req: Request) {
  const { user } = await currentUser();
  const db = supabaseAdmin();
  if (!user || !db) return Response.json({ error: "Sign in to continue." }, { status: 401 });
  const b = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const name = clip(b.name, 120);
  if (isClosedDomain(productDomain(clip(b.website, 300)))) return Response.json({ error: CLOSED_MESSAGE }, { status: 403 });
  if (!name) return Response.json({ error: "Give the project a name." }, { status: 400 });
  const goal = GOALS.includes(b.goal as Goal) ? (b.goal as Goal) : "customers";
  const vertical = VERTICALS.includes(b.vertical as Vertical) ? (b.vertical as Vertical) : "sales";

  const { data: p } = await db.from("profiles").select("plan").eq("id", user.id).maybeSingle();
  const plan = PLANS[isPlan(p?.plan) ? p.plan : "free"];
  const { count } = await db.from("projects").select("id", { count: "exact", head: true }).eq("owner_id", user.id).eq("archived", false);
  if ((count ?? 0) >= plan.projects) {
    return Response.json({ error: `${plan.name} includes ${plan.projects} project${plan.projects === 1 ? "" : "s"}. Upgrade to add another.`, upgrade: true }, { status: 402 });
  }

  const { data, error } = await db.from("projects").insert({
    owner_id: user.id, name, website: clip(b.website, 300), summary: clip(b.summary, 600), offer: clip(b.offer, 600),
    goal, vertical, sender_name: clip(b.senderName, 80),
  }).select("*").single();
  if (error) return Response.json({ error: "Couldn't save the project." }, { status: 500 });
  return Response.json({ project: { id: data.id, name: data.name, website: data.website, summary: data.summary, offer: data.offer, goal: data.goal, vertical: data.vertical, senderName: data.sender_name, createdAt: data.created_at } });
}

export async function PATCH(req: Request) {
  const { user } = await currentUser();
  const db = supabaseAdmin();
  if (!user || !db) return Response.json({ error: "Sign in to continue." }, { status: 401 });
  const b = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const id = clip(b.id, 64);
  if (!id) return Response.json({ error: "Missing project." }, { status: 400 });
  if (isClosedDomain(productDomain(clip(b.website, 300)))) return Response.json({ error: CLOSED_MESSAGE }, { status: 403 });
  const patch = Object.fromEntries(Object.entries({
    name: b.name !== undefined ? clip(b.name, 120) : undefined,
    website: b.website !== undefined ? clip(b.website, 300) : undefined,
    summary: b.summary !== undefined ? clip(b.summary, 600) : undefined,
    offer: b.offer !== undefined ? clip(b.offer, 600) : undefined,
    sender_name: b.senderName !== undefined ? clip(b.senderName, 80) : undefined,
    archived: b.archived === true ? true : undefined,
  }).filter(([, v]) => v !== undefined));
  const { error } = await db.from("projects").update(patch).eq("id", id).eq("owner_id", user.id);
  if (error) return Response.json({ error: "Couldn't save the project." }, { status: 500 });
  return Response.json({ ok: true });
}
