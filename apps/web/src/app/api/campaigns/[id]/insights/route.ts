import { denied, owner, owns } from "@/lib/account";
import { campaignInsights, saveCopy } from "@/lib/sending";

type Ctx = { params: Promise<{ id: string }> };

async function guard(id: string) {
  const o = await owner();
  if (o === "signed-out") return denied(o);
  if (!owns(o, id)) return denied("not-yours");
  return null;
}

/** Replies by email step, and the instructions or copy the first email is written from. */
export async function GET(_req: Request, { params }: Ctx) {
  const { id } = await params;
  const no = await guard(id);
  if (no) return no;
  try {
    return Response.json(await campaignInsights(id));
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 502 });
  }
}

export async function PATCH(req: Request, { params }: Ctx) {
  const { id } = await params;
  const no = await guard(id);
  if (no) return no;
  const b = (await req.json().catch(() => ({}))) as { mode?: string; subject?: string; body?: string };
  const mode = b.mode === "my_copy" ? "my_copy" : "instructions";
  const body = String(b.body ?? "").trim().slice(0, 5000), subject = String(b.subject ?? "").trim().slice(0, 200);
  if (!body || (mode === "my_copy" && !subject)) return Response.json({ error: mode === "my_copy" ? "Add a subject and a body." : "Add the instructions." }, { status: 400 });
  try {
    return Response.json(await saveCopy(id, { mode, subject, body }));
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 502 });
  }
}
