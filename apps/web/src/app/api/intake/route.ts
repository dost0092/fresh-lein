import { friendlyError } from "@/lib/claude";
import { intake } from "@/lib/intake";

export const maxDuration = 300;

const MAX_PDF = 4 * 1024 * 1024; // stays under the platform's request body limit

// Drop & go: a deck PDF (multipart "file") or a URL (JSON { url }). No other questions.
export async function POST(req: Request) {
  try {
    const type = req.headers.get("content-type") ?? "";
    if (type.includes("multipart/form-data")) {
      const form = await req.formData();
      const file = form.get("file");
      if (!(file instanceof File)) return Response.json({ error: "Drop a PDF." }, { status: 400 });
      if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) return Response.json({ error: "Decks need to be PDFs." }, { status: 400 });
      if (file.size > MAX_PDF) return Response.json({ error: "That PDF is over 4 MB. Compress it, or paste your website instead." }, { status: 413 });
      const pdfBase64 = Buffer.from(await file.arrayBuffer()).toString("base64");
      return Response.json(await intake({ pdfBase64, fileName: file.name }));
    }
    const { url } = (await req.json()) as { url?: string };
    let parsed: URL;
    try { parsed = new URL(/^https?:\/\//i.test(url ?? "") ? url! : `https://${url}`); } catch { return Response.json({ error: "That isn't a valid URL." }, { status: 400 }); }
    if (!/\./.test(parsed.hostname)) return Response.json({ error: "That isn't a valid URL." }, { status: 400 });
    return Response.json(await intake({ url: parsed.toString() }));
  } catch (e) {
    return Response.json({ error: friendlyError(e) }, { status: 502 });
  }
}
