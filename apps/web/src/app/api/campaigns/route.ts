import { denied, owner, recordCampaign } from "@/lib/account";
import { balanceOf, dailyBudgetUsd } from "@/lib/billing";
import { getCampaigns, launchCampaign } from "@/lib/data";
import { isPlan, PLANS } from "@/lib/plans";
import { currentUser, supabaseAdmin } from "@/lib/supabase/server";
import type { Proposal } from "@/lib/types";

// Launching may wait for the sending workspace to finish setting up (up to ~2 minutes).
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

type Body = { proposal: Proposal; approved: boolean; projectId?: string; autopilot?: boolean; pace?: number };

// Launch happens only here, and only with the user's explicit approval from the UI.
// That one approval covers the whole campaign on autopilot: finding, first emails and follow-ups,
// within the emails the account has left.
export async function POST(req: Request) {
  const { proposal, approved, projectId, autopilot = true, pace = 40 } = (await req.json()) as Body;
  if (approved !== true) return Response.json({ error: "Approval is required to launch." }, { status: 400 });
  if (!proposal?.name || !proposal?.searchQuery) return Response.json({ error: "Incomplete plan." }, { status: 400 });
  const o = await owner();
  if (o === "signed-out") return denied(o);

  const { user } = await currentUser();
  const db = supabaseAdmin();
  let emailsLeft = Infinity;
  let sender: { name?: string; company?: string } = {};
  let project: { id: string; name: string; sender_name: string } | null = null;

  if (user && db) {
    emailsLeft = await balanceOf(user.id);
    if (emailsLeft <= 0) return Response.json({ error: "You're out of emails. Add more to launch.", upgrade: true }, { status: 402 });
    const [{ data: prof }, proj] = await Promise.all([
      db.from("profiles").select("plan, name, company").eq("id", user.id).maybeSingle(),
      projectId ? db.from("projects").select("id, name, sender_name").eq("id", projectId).eq("owner_id", user.id).maybeSingle() : Promise.resolve({ data: null }),
    ]);
    project = proj.data;
    if (projectId && !project) return Response.json({ error: "That project isn't in your workspace." }, { status: 404 });
    const plan = PLANS[isPlan(prof?.plan) ? prof.plan : "free"];
    if (project) {
      const { count } = await db.from("campaigns").select("id", { count: "exact", head: true }).eq("project_id", project.id).in("status", ["launching", "review", "active"]);
      if ((count ?? 0) >= plan.campaigns) {
        return Response.json({ error: `${plan.name} runs ${plan.campaigns} live campaign${plan.campaigns === 1 ? "" : "s"} per project. Pause one or upgrade.`, upgrade: true }, { status: 402 });
      }
    }
    sender = { name: project?.sender_name || prof?.name || "", company: project?.name || prof?.company || "" };
  }

  try {
    const steady = Math.max(5, Math.min(Math.floor(pace) || 40, 500));
    const budget = dailyBudgetUsd(steady, Number.isFinite(emailsLeft) ? emailsLeft : steady);
    const launched = await launchCampaign({ ...proposal, dailyBudgetUsd: budget }, {
      pace: steady, emailsLeft, dailyBudgetUsd: budget, sender: { ...sender, roomUrl: proposal.dealRoomUrl },
      project: user && project ? { id: project.id, ownerId: user.id, ownerEmail: user.email ?? "" } : null,
    });
    let id: string | null = null;
    if (user) id = await recordCampaign(user.id, proposal, launched, project?.id ?? null, autopilot !== false);
    return Response.json({ ...launched, id, autopilot: autopilot !== false });
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 502 });
  }
}
