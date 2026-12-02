import { denied, owner } from "@/lib/account";
import { getReplies } from "@/lib/data";

export async function GET() {
  try {
    const o = await owner();
    if (o === "signed-out") return denied(o);
    return Response.json(await getReplies(o));
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 502 });
  }
}
