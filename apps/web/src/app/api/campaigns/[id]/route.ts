import { denied, owner, owns, recordStatus } from "@/lib/account";
import { balanceOf } from "@/lib/billing";
import { approveCampaign, campaignReview, setCampaignState } from "@/lib/data";
import { explee, hasExplee } from "@/lib/explee";
import { clientAsk, managedCampaign } from "@/lib/queue";
import { currentUser, supabaseAdmin } from "@/lib/supabase/server";

/** The lead list and first-email previews for a campaign. */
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

type Action = "pause" | "resume" | "approve" | "archive" | "stop" | "autopilot-on" | "autopilot-off";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { action } = (await req.json().catch(() => ({}))) as { action: Action };
  if (!["pause", "resume", "approve", "archive", "stop", "autopilot-on", "autopilot-off"].includes(action)) return Response.json({ error: "Unknown action." }, { status: 400 });
  const o = await owner();
  if (o === "signed-out") return denied(o);
  if (o && !owns(o, id)) {
    // Not on the sending account: one of theirs that the team sets up and runs.
    const row = await managedCampaign(o.userId, id);
    if (!row) return denied("not-yours");
    if (action !== "pause" && action !== "resume" && action !== "stop" && action !== "archive") return Response.json({ error: "Our team manages this for you. Ask us to change it." }, { status: 409 });
    const { user } = await currentUser();
    const r = await clientAsk(row, action, user?.email ?? "");
    return "error" in r ? Response.json({ error: r.error }, { status: r.status }) : Response.json(r);
  }
  if (action === "stop") return Response.json({ error: "Unknown action." }, { status: 400 });
  const ownerId = o?.userId;
  try {
    if (action === "autopilot-on" || action === "autopilot-off") {
      const db = supabaseAdmin();
      if (!db || !ownerId) return Response.json({ error: "Connect an account to save Autopilot settings." }, { status: 503 });
      const { data, error } = await db.from("campaigns").update({ autopilot: action === "autopilot-on" })
        .eq("owner_id", ownerId).eq("provider_campaign_id", id).neq("status", "archived").select("id").single();
      if (error || !data) return Response.json({ error: "Couldn't save Autopilot settings. Refresh and try again." }, { status: 409 });
      return Response.json({ ok: true });
    }
    if (action === "archive") {
      // Stops sending and hides it from the list; replies still reach the inbox.
      if (hasExplee()) await explee.archiveCampaign(id);
      await recordStatus(id, "archived", ownerId);
      return Response.json({ ok: true });
    }
    if ((action === "resume" || action === "approve") && ownerId && (await balanceOf(ownerId)) <= 0) {
      return Response.json({ error: "You're out of emails. Add more to keep this campaign going.", upgrade: true }, { status: 402 });
    }
    // Approve is the explicit go-ahead: the found people start getting emails.
    const r = action === "approve" ? await approveCampaign(id) : await setCampaignState(id, action);
    await recordStatus(id, action === "pause" ? "paused" : "active", ownerId);
    return Response.json(r);
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 502 });
  }
}
