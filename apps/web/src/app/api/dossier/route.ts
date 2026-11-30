import { friendlyError } from "@/lib/claude";
import { buildDossier, type DossierInput } from "@/lib/dossier";

export const maxDuration = 120;

export async function POST(req: Request) {
  const body = (await req.json()) as DossierInput;
  if (!body?.person?.name || !body.company) return Response.json({ error: "Missing person or company." }, { status: 400 });
  try {
    return Response.json(await buildDossier({ ...body, claims: Array.isArray(body.claims) ? body.claims.slice(0, 8) : [] }));
  } catch (e) {
    return Response.json({ error: friendlyError(e) }, { status: 502 });
  }
}
