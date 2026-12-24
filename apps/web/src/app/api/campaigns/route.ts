import { denied, owner } from "@/lib/account";
import { dailyBudgetUsd } from "@/lib/billing";
import { getCampaigns, launchCampaign } from "@/lib/data";
import { submitCampaign } from "@/lib/queue";
import { currentUser } from "@/lib/supabase/server";
import type { Proposal } from "@/lib/types";

export const maxDuration = 300;

export async function GET() {
  try {
    const o = await owner();
    if (o === "signed-out") return denied(o);
    return Response.json(await getCampaigns(o));
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 502 });
  }
}

type Body = { proposal: Proposal; approved: boolean; projectId?: string; autopilot?: boolean; pace?: number; details?: unknown };

/**
 * A client's approved campaign. It goes to the team's queue (lib/queue.ts), is started from there
 * (usually within the hour); nothing is sent by this request.
 */
export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as Body | null;
  if (!body || body.approved !== true) return Response.json({ error: "Approve the campaign first." }, { status: 400 });
  const o = await owner();
  if (o === "signed-out") return denied(o);
  const { user } = await currentUser();
  if (user) {
    const r = await submitCampaign(user, body);
    return "error" in r ? Response.json({ error: r.error, upgrade: r.upgrade }, { status: r.status }) : Response.json({ ...r, queued: true });
  }
  // No accounts on this server (a developer's own machine): launch straight on the sending account.
  if (process.env.NODE_ENV === "production") return denied("signed-out");
  if (!body.proposal?.name || !body.proposal?.searchQuery) return Response.json({ error: "Incomplete plan." }, { status: 400 });
  try {
    const pace = Math.max(5, Math.min(Math.floor(body.pace ?? 40) || 40, 500));
    const budget = dailyBudgetUsd(pace, pace);
    const launched = await launchCampaign({ ...body.proposal, dailyBudgetUsd: budget }, { pace, emailsLeft: pace, dailyBudgetUsd: budget, sender: { roomUrl: body.proposal.dealRoomUrl }, project: null });
    return Response.json({ ...launched, id: null, autopilot: body.autopilot !== false });
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 502 });
  }
}
