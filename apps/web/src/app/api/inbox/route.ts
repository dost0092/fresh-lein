import { getReplies } from "@/lib/data";

export async function GET() {
  try {
    return Response.json(await getReplies());
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 502 });
  }
}
