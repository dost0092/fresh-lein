import { getCampaigns, launchCampaign } from "@/lib/data";
import type { Proposal } from "@/lib/types";

export async function GET() {
  try {
    return Response.json(await getCampaigns());
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 502 });
  }
}

// Launch happens only here, and only with the user's explicit approval from the UI.
// The server decides how many emails actually go out (see serverSendCap).
export async function POST(req: Request) {
  const { proposal, approved, volume } = (await req.json()) as { proposal: Proposal; approved: boolean; volume?: number };
  if (approved !== true) return Response.json({ error: "Approval is required to launch." }, { status: 400 });
  if (!proposal?.name || !proposal?.searchQuery) return Response.json({ error: "Incomplete plan." }, { status: 400 });
  try {
    return Response.json(await launchCampaign(proposal, Number(volume) || 5));
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 502 });
  }
}
