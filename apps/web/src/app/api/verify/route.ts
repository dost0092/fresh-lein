import { checkMailbox } from "@/lib/verify";

// Mail-server checks for receipts. Real DNS lookups, at most 25 per call.
export async function POST(req: Request) {
  const { emails } = (await req.json()) as { emails?: (string | null)[] };
  const list = Array.isArray(emails) ? emails.slice(0, 25) : [];
  const results = await Promise.all(list.map((e) => checkMailbox(e ?? undefined)));
  return Response.json({ results });
}
