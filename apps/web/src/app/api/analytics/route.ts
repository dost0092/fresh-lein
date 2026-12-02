import { denied, owner } from "@/lib/account";
import { getAnalytics } from "@/lib/data";

export async function GET() {
  try {
    const o = await owner();
    if (o === "signed-out") return denied(o);
    return Response.json(await getAnalytics(o));
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 502 });
  }
}
