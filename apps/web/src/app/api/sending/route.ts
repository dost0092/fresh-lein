import { isOperator } from "@/lib/account";
import { hasExplee } from "@/lib/explee";
import { sendingOverview, setSenderName } from "@/lib/sending";

/** Balance, spend, mailboxes and sender name of the sending account (operator only). */
export async function GET() {
  if (!(await isOperator())) return Response.json({ operator: false });
  // Not connected yet is a state the page explains, not a failure.
  if (!hasExplee()) return Response.json({ operator: true, error: "Sending isn't connected on the server yet." });
  try {
    return Response.json({ operator: true, ...(await sendingOverview()) });
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 502 });
  }
}

export async function PUT(req: Request) {
  if (!(await isOperator())) return Response.json({ error: "Only the account operator can change this." }, { status: 403 });
  const { senderName } = (await req.json().catch(() => ({}))) as { senderName?: string };
  const name = (senderName ?? "").trim();
  if (name.length < 2 || name.length > 60) return Response.json({ error: "Use a sender name between 2 and 60 characters." }, { status: 400 });
  try {
    return Response.json(await setSenderName(name));
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 502 });
  }
}
