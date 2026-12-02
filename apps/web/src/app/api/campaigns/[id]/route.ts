import { approveCampaign, campaignReview, setCampaignState } from "@/lib/data";

/** The lead list and first-email previews for a campaign waiting on approval. */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  try {
    return Response.json(await campaignReview(id));
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 502 });
  }
}

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { action } = (await req.json()) as { action: "pause" | "resume" | "approve" };
  if (action !== "pause" && action !== "resume" && action !== "approve") return Response.json({ error: "Unknown action." }, { status: 400 });
  try {
    // Approve is the explicit go-ahead: the found leads start getting emails.
    if (action === "approve") return Response.json(await approveCampaign(id));
    return Response.json(await setCampaignState(id, action));
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 502 });
  }
}
