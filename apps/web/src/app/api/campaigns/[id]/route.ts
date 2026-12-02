import { denied, owner, owns, recordStatus } from "@/lib/account";
import { approveCampaign, campaignReview, setCampaignState } from "@/lib/data";
import { explee, hasExplee } from "@/lib/explee";

/** The lead list and first-email previews for a campaign waiting on approval. */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const o = await owner();
  if (o === "signed-out") return denied(o);
  if (!owns(o, id)) return denied("not-yours");
  try {
    return Response.json(await campaignReview(id));
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 502 });
  }
}

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { action } = (await req.json()) as { action: "pause" | "resume" | "approve" | "archive" };
  if (!["pause", "resume", "approve", "archive"].includes(action)) return Response.json({ error: "Unknown action." }, { status: 400 });
  const o = await owner();
  if (o === "signed-out") return denied(o);
  if (!owns(o, id)) return denied("not-yours");
  try {
    if (action === "archive") {
      // Stops sending and hides it from the list; replies still reach the inbox.
      if (hasExplee() && !id.startsWith("demo-")) await explee.archiveCampaign(id);
      await recordStatus(id, "archived").catch(() => {});
      return Response.json({ demo: !hasExplee() });
    }
    // Approve is the explicit go-ahead: the found leads start getting emails.
    const r = action === "approve" ? await approveCampaign(id) : await setCampaignState(id, action);
    await recordStatus(id, action === "pause" ? "paused" : "active").catch(() => {});
    return Response.json(r);
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 502 });
  }
}
