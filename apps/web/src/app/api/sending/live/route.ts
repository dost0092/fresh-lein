import { isOperator } from "@/lib/account";
import { connectLiveEvents } from "@/lib/sending";

/** Register this deployment for live replies, hot leads and booked calls. */
export async function POST(req: Request) {
  if (!(await isOperator())) return Response.json({ error: "Only the account operator can change this." }, { status: 403 });
  try {
    return Response.json(await connectLiveEvents(new URL(req.url).origin));
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 502 });
  }
}
