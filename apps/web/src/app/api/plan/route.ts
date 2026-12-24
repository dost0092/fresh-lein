import { inviteOnly } from "@/lib/access";
import { ProviderError } from "@/lib/explee";
import { findMarket } from "@/lib/markets";
import { CLOSED_MESSAGE, isClosedDomain } from "@/lib/closedDomains";
import { productDomain } from "@/lib/productDomain";
import { PLAYBOOKS, NeedsBrief, planCampaign, type Playbook } from "@/lib/planner";
import { currentUser } from "@/lib/supabase/server";
import { hasSupabase } from "@/lib/supabase/config";

export const maxDuration = 60;

/** Website or sentence + goal → a campaign plan with real matches. Nothing is created or sent. */
export async function POST(req: Request) {
  // currentUser checks invite approval. Allow local mocks only when sign-ups are open.
  if (hasSupabase || process.env.NODE_ENV === "production" || inviteOnly()) {
    const { user } = await currentUser();
    if (!user) return Response.json({ error: "Sign in to continue.", redirect: "/login" }, { status: 401 });
  }
  const b = await req.json().catch(() => null);
  if (!b || typeof b !== "object" || Array.isArray(b)) return Response.json({ error: "Enter your product website." }, { status: 400 });
  const field = (key: string, limit: number) => typeof b[key] === "string" ? b[key].trim().slice(0, limit) : "";
  const playbook = (Object.keys(PLAYBOOKS) as Playbook[]).includes(b.playbook) ? b.playbook as Playbook : "customers";
  const market = field("market", 40);
  if (market && !findMarket(market)) return Response.json({ error: "Choose a supported market." }, { status: 400 });
  const companyName = field("companyName", 80);
  const summary = field("summary", 300);
  const website = productDomain(field("website", 2048));
  if (b.website && !website) return Response.json({ error: "Enter a public website, such as example.com." }, { status: 400 });
  if (isClosedDomain(website)) return Response.json({ error: CLOSED_MESSAGE }, { status: 403 });
  const b2b = playbook === "customers" && b.b2b && typeof b.b2b === "object" && !Array.isArray(b.b2b)
    ? {
        companies: typeof b.b2b.companies === "string" ? b.b2b.companies.trim().slice(0, 220) : "",
        titles: Array.isArray(b.b2b.titles) ? b.b2b.titles.filter((t: unknown) => typeof t === "string" && t.trim()).slice(0, 4).map((t: string) => t.trim().slice(0, 80)) : [],
      }
    : undefined;
  const selected = b2b ? undefined : b.segment;
  const segment = playbook === "customers" && website && typeof selected?.query === "string" && selected.query.trim() && Array.isArray(selected.titles)
    ? { query: selected.query.trim().slice(0, 400), titles: selected.titles.filter((t: unknown) => typeof t === "string" && t.trim()).slice(0, 4).map((t: string) => t.trim().slice(0, 80)), summary: typeof selected.summary === "string" ? selected.summary.slice(0, 300) : "" }
    : undefined;
  const description = field("description", 1200);
  if (!website && description.length < 12) return Response.json({ error: "Add your website, or describe what you offer in a sentence." }, { status: 400 });
  try {
    return Response.json(await planCampaign({ segment, b2b, playbook, companyName, summary, website, description, market, stage: field("stage", 60) }));
  } catch (e) {
    if (e instanceof NeedsBrief) return Response.json({ error: e.message, needsBrief: true }, { status: 422 });
    if (e instanceof ProviderError && [429, 402].includes(e.status)) return Response.json({ error: e.message }, { status: e.status });
    return Response.json({ error: "We couldn’t find matches right now. Try again in a moment." }, { status: 502 });
  }
}
