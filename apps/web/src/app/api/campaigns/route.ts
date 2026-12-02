import { denied, owner, recordCampaign } from "@/lib/account";
import { getCampaigns, launchCampaign, type ApprovedMessage } from "@/lib/data";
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

// Launch happens only here, and only with the user's explicit approval from the UI.
// The server decides how many emails actually go out (see serverSendCap).
export async function POST(req: Request) {
  const { proposal, approved, volume, messages } = (await req.json()) as { proposal: Proposal; approved: boolean; volume?: number; messages?: ApprovedMessage[] };
  if (approved !== true) return Response.json({ error: "Approval is required to launch." }, { status: 400 });
  if (!proposal?.name || !proposal?.searchQuery) return Response.json({ error: "Incomplete plan." }, { status: 400 });
  const o = await owner();
  if (o === "signed-out") return denied(o);
  try {
    const approvedMessages = Array.isArray(messages) ? messages.filter((m) => m?.name && m?.subject && m?.body).slice(0, 10_000) : [];
    const launched = await launchCampaign(proposal, Number(volume) || 5, approvedMessages);
    await recordCampaign(proposal, launched).catch((e) => console.error("[accounts] couldn't record campaign", e));
    return Response.json(launched);
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 502 });
  }
}
