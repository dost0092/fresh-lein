import { getAnalytics } from "@/lib/data";

export async function GET() {
  try {
    return Response.json(await getAnalytics());
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 502 });
  }
}
