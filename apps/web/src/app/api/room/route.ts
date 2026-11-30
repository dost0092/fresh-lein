import { readGithub, readStripe, signRoom } from "@/lib/room";
import type { RoomMetrics, RoomPayload } from "@/lib/types";

export const maxDuration = 60;

type Body = { company?: string; oneLiner?: string; claims?: string[]; stripeKey?: string; githubRepo?: string };

// Reads the sources once, signs the result, returns the public path.
// Keys are used for this request only and are never stored or logged.
export async function POST(req: Request) {
  const b = (await req.json()) as Body;
  const company = (b.company ?? "").trim().slice(0, 80);
  if (!company) return Response.json({ error: "Add your company name." }, { status: 400 });
  if (!b.stripeKey?.trim() && !b.githubRepo?.trim()) return Response.json({ error: "Connect at least one source: Stripe or GitHub." }, { status: 400 });

  const metrics: RoomMetrics = {};
  const sources: string[] = [];
  try {
    if (b.stripeKey?.trim()) { metrics.stripe = await readStripe(b.stripeKey.trim()); sources.push("Stripe"); }
    if (b.githubRepo?.trim()) { metrics.github = await readGithub(b.githubRepo.trim()); sources.push("GitHub"); }
    const payload: RoomPayload = {
      v: 1,
      company,
      oneLiner: (b.oneLiner ?? "").trim().slice(0, 160),
      claims: (b.claims ?? []).map((c) => String(c).trim().slice(0, 140)).filter(Boolean).slice(0, 6),
      issuedAt: new Date().toISOString(),
      metrics,
    };
    return Response.json({ path: `/room/${signRoom(payload)}`, issuedAt: payload.issuedAt, sources, payload });
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 400 });
  }
}
