import "server-only";

import { inflateRawSync, inflateSync } from "node:zlib";

// Reads the words out of a dropped file without any AI model: PowerPoint and Word (zip of
// XML), PDF (text drawn on the page plus its links) and plain text. Good enough to find
// the company's website and the slide titles; the sending provider does the rest.

export const ACCEPTED = {
  ext: [".pdf", ".pptx", ".docx", ".txt", ".md"],
  mime: [
    "application/pdf",
    "application/vnd.openxmlformats-officedocument.presentationml.presentation",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    "text/plain",
    "text/markdown",
  ],
};

export type FileText = { text: string; slides: string[] };

const decodeXml = (s: string) =>
  s.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n))).replace(/&amp;/g, "&");

/** Entries of a zip archive, read from its central directory. */
function unzip(buf: Buffer, want: (name: string) => boolean): Map<string, string> {
  const out = new Map<string, string>();
  let eocd = -1;
  for (let i = buf.length - 22; i >= Math.max(0, buf.length - 65_557); i--) {
    if (buf.readUInt32LE(i) === 0x06054b50) { eocd = i; break; }
  }
  if (eocd < 0) return out;
  const count = buf.readUInt16LE(eocd + 10);
  let p = buf.readUInt32LE(eocd + 16);
  for (let n = 0; n < count && p + 46 <= buf.length; n++) {
    if (buf.readUInt32LE(p) !== 0x02014b50) break;
    const method = buf.readUInt16LE(p + 10);
    const size = buf.readUInt32LE(p + 20);
    const nameLen = buf.readUInt16LE(p + 28), extraLen = buf.readUInt16LE(p + 30), commentLen = buf.readUInt16LE(p + 32);
    const local = buf.readUInt32LE(p + 42);
    const name = buf.toString("utf8", p + 46, p + 46 + nameLen);
    p += 46 + nameLen + extraLen + commentLen;
    if (!want(name) || local + 30 > buf.length) continue;
    const start = local + 30 + buf.readUInt16LE(local + 26) + buf.readUInt16LE(local + 28);
    const raw = buf.subarray(start, start + size);
    try {
      const data = method === 8 ? inflateRawSync(raw) : method === 0 ? raw : null;
      if (data && data.length < 20_000_000) out.set(name, data.toString("utf8"));
    } catch { /* skip a damaged entry */ }
  }
  return out;
}

function office(buf: Buffer, kind: "pptx" | "docx"): FileText {
  if (kind === "docx") {
    const xml = unzip(buf, (n) => n === "word/document.xml").get("word/document.xml") ?? "";
    const paras = xml.split(/<\/w:p>/).map((p) => decodeXml([...p.matchAll(/<w:t[^>]*>([^<]*)<\/w:t>/g)].map((m) => m[1]).join(""))).filter(Boolean);
    const links = [...(unzip(buf, (n) => n.endsWith(".rels")).values())].join(" ").match(/Target="(https?:[^"]+)"/g) ?? [];
    return { text: [...paras, ...links].join("\n"), slides: [] };
  }
  const files = unzip(buf, (n) => /^ppt\/slides\/slide\d+\.xml$/.test(n) || /^ppt\/slides\/_rels\/slide\d+\.xml\.rels$/.test(n));
  const order = (n: string) => Number(/slide(\d+)\.xml/.exec(n)?.[1] ?? 0);
  const slides = [...files.keys()].filter((n) => n.endsWith(".xml") && !n.includes("_rels")).sort((a, b) => order(a) - order(b));
  const texts = slides.map((n) => {
    const xml = files.get(n) ?? "";
    return xml.split(/<\/a:p>/).map((p) => decodeXml([...p.matchAll(/<a:t>([^<]*)<\/a:t>/g)].map((m) => m[1]).join(""))).filter((l) => l.trim());
  });
  const links = [...files.entries()].filter(([n]) => n.includes("_rels")).map(([, x]) => (x.match(/Target="(https?:[^"]+)"/g) ?? []).join(" "));
  return { text: [...texts.flat(), ...links].join("\n"), slides: texts.map((t) => (t[0] ?? "").slice(0, 60)).filter(Boolean) };
}

/** Text shown on PDF pages (Tj/TJ strings inside each content stream) and every link. */
function pdf(buf: Buffer): FileText {
  const parts: string[] = [];
  const raw = buf.toString("latin1");
  for (const m of raw.matchAll(/\/URI\s*\(([^)]+)\)/g)) parts.push(m[1]);
  const re = /stream\r?\n/g;
  let m: RegExpExecArray | null;
  let budget = 400;
  while ((m = re.exec(raw)) && budget-- > 0) {
    const start = m.index + m[0].length;
    const end = raw.indexOf("endstream", start);
    if (end < 0) break;
    const chunk = buf.subarray(start, end);
    let body = "";
    try { body = inflateSync(chunk).toString("latin1"); } catch { body = chunk.toString("latin1"); }
    if (/\b(Tj|TJ)\b/.test(body)) {
      const strings = [...body.matchAll(/\(((?:\\.|[^\\)])*)\)\s*Tj|\[((?:\\.|[^\]])*)\]\s*TJ/g)].map((x) =>
        x[1] ?? [...(x[2] ?? "").matchAll(/\(((?:\\.|[^\\)])*)\)/g)].map((y) => y[1]).join(""));
      parts.push(strings.join(" ").replace(/\\([()\\])/g, "$1"));
    }
    re.lastIndex = end;
  }
  return { text: parts.join("\n"), slides: [] };
}

export function readFileText(buf: Buffer, name: string): FileText {
  const ext = name.toLowerCase().split(".").pop() ?? "";
  try {
    if (ext === "pptx") return office(buf, "pptx");
    if (ext === "docx") return office(buf, "docx");
    if (ext === "pdf") return pdf(buf);
    return { text: buf.toString("utf8").slice(0, 200_000), slides: [] };
  } catch {
    return { text: "", slides: [] };
  }
}

// Links every deck has that aren't the company itself.
const NOT_THE_COMPANY = /(^|\.)(gmail|googlemail|outlook|hotmail|yahoo|icloud|linkedin|twitter|x|facebook|instagram|youtube|youtu|tiktok|medium|substack|github|google|docsend|calendly|notion|crunchbase|pitchbook|angel|wellfound|ycombinator|apple|microsoft|office|adobe|figma|canva|pitch|typeform|zoom|loom|vimeo|wikipedia|amazon|aws|stripe|shopify|wix|squarespace|bit|tinyurl|example|w3|openxmlformats|purl|schemas|ns|adobe)\.[a-z.]+$/i;

/** The company's own website: the domain mentioned most, ignoring email and social hosts. */
export function companyDomain(text: string, fileName = ""): string | null {
  const hits = new Map<string, number>();
  const bump = (d: string, w = 1) => {
    const host = d.toLowerCase().replace(/^www\./, "").replace(/[.,;:)]+$/, "");
    if (!/^[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}$/.test(host) || NOT_THE_COMPANY.test(host) || /\.(png|jpe?g|svg|gif|pdf|xml|rels)$/.test(host)) return;
    hits.set(host, (hits.get(host) ?? 0) + w);
  };
  for (const m of text.matchAll(/https?:\/\/([a-z0-9.-]+\.[a-z]{2,})/gi)) bump(m[1], 2);
  for (const m of text.matchAll(/\b(?:www\.)?([a-z0-9-]+\.(?:com|io|ai|co|app|dev|xyz|tech|org|net|so|vc|capital|health|finance|bio|eu|uk|de|fr|in|pk|ae|sg|ca|au))\b/gi)) bump(m[1]);
  // A work email names the company's domain too.
  for (const m of text.matchAll(/[a-z0-9._%+-]+@([a-z0-9-]+\.[a-z.]{2,})/gi)) bump(m[1], 2);
  for (const m of fileName.matchAll(/([a-z0-9-]+\.(?:com|io|ai|co|app))/gi)) bump(m[1], 3);
  return [...hits.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
}
