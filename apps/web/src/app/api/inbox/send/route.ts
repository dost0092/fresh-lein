import { denied, owner, owns } from "@/lib/account";
import { canOpenReply } from "@/lib/billing";
import { sendReply } from "@/lib/data";

// Sends only when the user clicks Send in the inbox.
export async function POST(req: Request) {
  const { campaignId, personId, body } = (await req.json()) as { campaignId: string; personId: string; body: string };
  if (!campaignId || !personId || !body?.trim()) return Response.json({ error: "Missing reply." }, { status: 400 });
  const o = await owner();
  if (o === "signed-out") return denied(o);
  if (!owns(o, campaignId)) return denied("not-yours");
  if (o && !(await canOpenReply(o.userId, campaignId, personId))) return Response.json({ error: "Unlock replies with any plan or email pack to answer this one.", upgrade: true }, { status: 402 });
  try {
    return Response.json(await sendReply(campaignId, personId, body.trim()));
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 502 });
  }
}
