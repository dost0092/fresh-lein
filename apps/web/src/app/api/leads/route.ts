import { getLeads } from "@/lib/data";

export async function GET() {
  try {
    return Response.json(await getLeads());
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 502 });
  }
}
