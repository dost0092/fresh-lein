import { friendlyError } from "@/lib/claude";
import { ACCEPTED, readFileText } from "@/lib/fileText";
import { intake } from "@/lib/intake";
import type { IntakeResult } from "@/lib/types";
import { hasSupabase } from "@/lib/supabase/config";
import { currentUser } from "@/lib/supabase/server";

export const maxDuration = 300;

const MAX_FILE = 4 * 1024 * 1024; // stays under the platform's request body limit

// The front page's free preview runs this without an account. Visitors see who matched,
// never the contact details: those are for approved accounts that launch.
async function forViewer(r: IntakeResult): Promise<IntakeResult> {
  if (!hasSupabase) return r;
  const { user } = await currentUser();
  return user ? r : { ...r, people: r.people.map(({ email: _e, linkedin: _l, ...rest }) => rest) };
}

// Drop & go: a deck or document (multipart "file": PDF, PowerPoint, Word or text) or a
// URL (JSON { url }). No other questions.
export async function POST(req: Request) {
  try {
    const type = req.headers.get("content-type") ?? "";
    if (type.includes("multipart/form-data")) {
      const form = await req.formData();
      const file = form.get("file");
      if (!(file instanceof File)) return Response.json({ error: "Drop a deck or a document." }, { status: 400 });
      const name = file.name.toLowerCase();
      if (!ACCEPTED.ext.some((e) => name.endsWith(e)) && !ACCEPTED.mime.includes(file.type)) {
        return Response.json({ error: "Use a PDF, PowerPoint (.pptx), Word (.docx) or text file. Or paste your website." }, { status: 400 });
      }
      if (file.size > MAX_FILE) return Response.json({ error: "That file is over 4 MB. Export a smaller PDF, or paste your website instead." }, { status: 413 });
      const buf = Buffer.from(await file.arrayBuffer());
      const { text, slides } = readFileText(buf, file.name);
      const isPdf = name.endsWith(".pdf") || file.type === "application/pdf";
      return Response.json(await forViewer(await intake({ fileName: file.name, text, slides, pdfBase64: isPdf ? buf.toString("base64") : undefined })));
    }
    const { url } = (await req.json()) as { url?: string };
    let parsed: URL;
    try { parsed = new URL(/^https?:\/\//i.test(url ?? "") ? url! : `https://${url}`); } catch { return Response.json({ error: "That isn't a valid URL." }, { status: 400 }); }
    if (!/\./.test(parsed.hostname)) return Response.json({ error: "That isn't a valid URL." }, { status: 400 });
    return Response.json(await forViewer(await intake({ url: parsed.toString() })));
  } catch (e) {
    return Response.json({ error: friendlyError(e) }, { status: 502 });
  }
}
