import { listSuppressions, parseSuppress, suppress } from "@/lib/sending";

/** The do-not-contact list: emails and whole domains that never get an email. */
export async function GET() {
  return Response.json({ data: await listSuppressions() });
}

export async function POST(req: Request) {
  const { text } = (await req.json().catch(() => ({}))) as { text?: string };
  const list = parseSuppress(String(text ?? "").slice(0, 20_000));
  if (!list.emails.length && !list.domains.length) return Response.json({ error: "Add an email address or a domain, like acme.com." }, { status: 400 });
  try {
    return Response.json({ ...(await suppress(list)), ...list });
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 502 });
  }
}
