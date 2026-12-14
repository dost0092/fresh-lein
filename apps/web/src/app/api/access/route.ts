import { isOperator } from "@/lib/account";
import { BLOCKED_MESSAGE, isBlockedEmail } from "@/lib/blocked";
import { listClients, setAccess } from "@/lib/accessAdmin";

// Operator only: who is waiting for access and who has it, and the switch to change it.

export async function GET() {
  if (!(await isOperator())) return Response.json({ error: "Not allowed." }, { status: 403 });
  try {
    return Response.json({ clients: await listClients() }, { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 502 });
  }
}

export async function POST(req: Request) {
  if (!(await isOperator())) return Response.json({ error: "Not allowed." }, { status: 403 });
  const b = (await req.json().catch(() => ({}))) as { email?: unknown; status?: unknown };
  const status = b.status === "revoked" ? "revoked" : b.status === "approved" ? "approved" : null;
  if (typeof b.email !== "string" || !status) return Response.json({ error: "Send an email and a status." }, { status: 400 });
  if (status === "approved" && isBlockedEmail(b.email)) return Response.json({ error: BLOCKED_MESSAGE }, { status: 403 });
  const r = await setAccess(b.email, status);
  return r.ok ? Response.json(r) : Response.json({ error: r.error }, { status: 400 });
}
