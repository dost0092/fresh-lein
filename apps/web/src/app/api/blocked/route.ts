import { isBlockedEmail } from "@/lib/blocked";
import { blockedResponse } from "@/lib/siteBlock";

// A form saw an email on a blocked domain: close the whole site to this browser and address.
export async function POST(req: Request) {
  const b = (await req.json().catch(() => ({}))) as { email?: unknown; where?: unknown };
  if (typeof b.email !== "string" || !isBlockedEmail(b.email)) return new Response(null, { status: 204 });
  return blockedResponse(req, `form: ${typeof b.where === "string" ? b.where.slice(0, 40) : "site"}`);
}
