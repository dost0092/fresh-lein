import { denied, owner, owns } from "@/lib/account";
import { LEAD_STATUSES, explee, hasExplee } from "@/lib/explee";
import { leadNote } from "@/lib/sending";
import { canOpenReply } from "@/lib/billing";

// Work a lead from the inbox: a private note, a pipeline status, or "I replied elsewhere".

async function guard(campaignId: string, personId: string) {
  const o = await owner();
  if (o === "signed-out") return denied(o);
  if (!owns(o, campaignId)) return denied("not-yours");
  if (o && !(await canOpenReply(o.userId, campaignId, personId))) return Response.json({ error: "This reply is locked." }, { status: 402 });
  return null;
}

export async function GET(req: Request) {
  const q = new URL(req.url).searchParams;
  const campaignId = q.get("campaignId") ?? "", personId = q.get("personId") ?? "";
  if (!campaignId || !personId) return Response.json({ error: "Missing lead." }, { status: 400 });
  const no = await guard(campaignId, personId);
  if (no) return no;
  return Response.json({ note: await leadNote(campaignId, personId), demo: !hasExplee() });
}

export async function POST(req: Request) {
  const b = (await req.json().catch(() => ({}))) as { campaignId?: string; personId?: string; note?: string; status?: string | null; replied?: boolean };
  const campaignId = String(b.campaignId ?? ""), personId = String(b.personId ?? "");
  if (!campaignId || !personId) return Response.json({ error: "Missing lead." }, { status: 400 });
  const no = await guard(campaignId, personId);
  if (no) return no;
  if (b.status != null && !(LEAD_STATUSES as readonly string[]).includes(b.status)) return Response.json({ error: "Unknown status." }, { status: 400 });
  if (!hasExplee()) return Response.json({ error: "Sending isn't connected yet." }, { status: 503 });
  try {
    if (typeof b.note === "string") await explee.setLeadNote(campaignId, personId, b.note.slice(0, 4000));
    if (b.status !== undefined) await explee.setLeadStatus(campaignId, personId, b.status);
    if (b.replied) await explee.markReplied(campaignId, personId);
    return Response.json({ ok: true, demo: false });
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 502 });
  }
}
