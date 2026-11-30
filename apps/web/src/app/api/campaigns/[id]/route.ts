import { setCampaignState } from "@/lib/data";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { action } = (await req.json()) as { action: "pause" | "resume" };
  if (action !== "pause" && action !== "resume") return Response.json({ error: "Unknown action." }, { status: 400 });
  try {
    return Response.json(await setCampaignState(id, action));
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 502 });
  }
}
