import { isOperator } from "@/lib/account";
import { adminOverview, deleteClient, launchCampaignFor, updateCampaign, updateClient } from "@/lib/admin";
import { setAccess } from "@/lib/accessAdmin";
import { BLOCKED_MESSAGE, isBlockedEmail } from "@/lib/blocked";

// The admin dashboard's data and actions. Only the two admins in lib/access.ts get past the check.

// Launching may wait for the sending workspace to finish setting up (up to ~2 minutes).
export const maxDuration = 300;
const no = () => Response.json({ error: "Not allowed." }, { status: 403 });

export async function GET() {
  if (!(await isOperator())) return no();
  try {
    return Response.json(await adminOverview(), { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 502 });
  }
}

export async function POST(req: Request) {
  if (!(await isOperator())) return no();
  const b = (await req.json().catch(() => ({}))) as { action?: string; id?: unknown; email?: unknown; status?: unknown; patch?: Record<string, unknown>; check?: unknown };
  const id = typeof b.id === "string" && /^[0-9a-f-]{36}$/i.test(b.id) ? b.id : "";
  const patch = b.patch && typeof b.patch === "object" ? b.patch : {};
  try {
    if (b.action === "access") {
      const status = b.status === "revoked" ? "revoked" : b.status === "approved" ? "approved" : null;
      if (typeof b.email !== "string" || !status) return Response.json({ error: "Send an email and a status." }, { status: 400 });
      if (status === "approved" && isBlockedEmail(b.email)) return Response.json({ error: BLOCKED_MESSAGE }, { status: 403 });
      const r = await setAccess(b.email, status);
      return r.ok ? Response.json({ ok: true, message: r.created ? "Account created. They log in with an email code or Google." : status === "approved" ? "They can use FreshLien." : "Access removed." }) : Response.json({ error: r.error }, { status: 400 });
    }
    if (!id) return Response.json({ error: "Unknown record." }, { status: 400 });
    const r = b.action === "campaign" ? await updateCampaign(id, patch) : b.action === "launch" ? await launchCampaignFor(id) : b.action === "client" ? await updateClient(id, patch) : b.action === "delete-client" ? await deleteClient(id, b.email, b.check === true) : null;
    if (!r) return Response.json({ error: "Unknown action." }, { status: 400 });
    return "error" in r ? Response.json({ error: r.error }, { status: r.status }) : Response.json(r);
  } catch (e) {
    console.error("[admin]", b.action, e);
    return Response.json({ error: "That didn't work. Refresh and check before trying again." }, { status: 500 });
  }
}
