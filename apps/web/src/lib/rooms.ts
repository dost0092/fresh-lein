// Data Rooms: what the owner, the viewer and the deck builder share. No server imports here.

export type RoomKind = "raise" | "property" | "sale";

export type SlideKind =
  | "cover" | "problem" | "solution" | "product" | "market" | "traction" | "model" | "competition" | "team" | "ask"
  | "overview" | "location" | "numbers" | "terms" | "contact";

export type Slide = { kind: SlideKind; title: string; lines: string[]; stats?: { value: string; label: string }[] };
export type Deck = { template: "voice" | "investor" | "property"; company: string; tagline: string; slides: Slide[] };

export type RoomItem = {
  id: string; folder: string; name: string; kind: "file" | "deck"; mime: string; size: number;
  visible: boolean; uploaded: boolean; deck: Deck | null; created_at: string; updated_at: string;
};
export type RoomLink = { id: string; label: string; token: string; require_email: boolean; allow_download: boolean; active: boolean; created_at: string };
export type ItemView = { item_id: string; seconds: number; pages: Record<string, number>; last_seen_at: string };
export type RoomVisit = { id: string; link_id: string; email: string; name: string; device: string; seconds: number; created_at: string; last_seen_at: string; views: ItemView[] };
export type Room = { id: string; name: string; summary: string; kind: RoomKind; created_at: string; updated_at: string };
export type RoomFull = Room & { items: RoomItem[]; links: RoomLink[]; visits: RoomVisit[] };
export type RoomCard = Room & { files: number; links: number; visits: number };

/** The folders a new room starts with, by what it's for. */
export const FOLDERS: Record<RoomKind, string[]> = {
  raise: ["Pitch materials", "Financials", "Product", "Customers", "Team", "Legal"],
  property: ["Offering", "Floor plans & photos", "Financials", "Location", "Legal & title"],
  sale: ["Overview", "Case studies", "Pricing", "Security", "Contracts"],
};

export const KIND_LABEL: Record<RoomKind, string> = { raise: "Fundraise", property: "Property deal", sale: "Sales deal" };

/** What each slide is for, and the question the builder asks to fill it. */
export const OUTLINES: Record<Deck["template"], { kind: SlideKind; title: string; ask: string; example: string }[]> = {
  voice: [
    { kind: "cover", title: "Agency", ask: "Agency and service", example: "Northstar Voice — Appointment requests after hours" },
    { kind: "problem", title: "When calls come in", ask: "Which callers and situations do you support?", example: "A new patient calls after closing to request a visit" },
    { kind: "solution", title: "Sample call", ask: "Describe a fictional call, without private information", example: "The receptionist asks for a preferred time and confirms the request" },
    { kind: "product", title: "Staff handoff", ask: "What reaches the team and what needs a person?", example: "Staff confirm bookings. Requests outside the script go to a person." },
    { kind: "model", title: "Setup and pricing", ask: "What is included and what does it cost?", example: "Setup, monthly minutes and overage terms" },
    { kind: "contact", title: "Try the demo", ask: "How can the reader try a sample call?", example: "Reply with a convenient time for a walkthrough" },
  ],
  investor: [
    { kind: "cover", title: "Cover", ask: "Company name and the one line you'd say at a dinner", example: "Ledgerly — books that close themselves" },
    { kind: "problem", title: "Problem", ask: "Who hurts, how much, and how they cope today", example: "Small accounting firms lose 6 days every month-end to manual reconciliation" },
    { kind: "solution", title: "Solution", ask: "What you do differently, in plain words", example: "We match bank lines to invoices automatically and flag only the exceptions" },
    { kind: "product", title: "Product", ask: "What a customer sees and does in the first week", example: "Connect the bank, import invoices, close the month in an afternoon" },
    { kind: "market", title: "Market", ask: "How many buyers, what they pay, and the total", example: "41,000 US firms × $12k a year = $490M we can reach first" },
    { kind: "traction", title: "Traction", ask: "Your best real numbers: revenue, growth, customers, retention", example: "$42k MRR, up 18% a month, 31 paying firms, no churn in 6 months" },
    { kind: "model", title: "Business model", ask: "How you charge and what a customer is worth", example: "$990 a month per firm, 82% gross margin, pays back in 4 months" },
    { kind: "competition", title: "Why us", ask: "Who else does this and why you win", example: "Incumbents need an accountant to set rules; we learn them from history" },
    { kind: "team", title: "Team", ask: "Founders and why you're the ones to build this", example: "Ex-Stripe payments lead; CPA who ran a 40-person firm" },
    { kind: "ask", title: "The ask", ask: "How much, on what terms, and what it buys", example: "$1.5M seed on a SAFE, 18 months runway, to reach $2M ARR" },
  ],
  property: [
    { kind: "cover", title: "Cover", ask: "Property name, location and one line", example: "Villa 14, Palm Jumeirah — beachfront, ready to move in" },
    { kind: "overview", title: "The property", ask: "Type, size, rooms, condition, what makes it special", example: "5-bed villa, 7,200 sq ft, private beach, renovated 2025" },
    { kind: "location", title: "Location", ask: "Neighbourhood, access, what's nearby", example: "Frond G, 15 minutes to DIFC, 2 minutes to the boardwalk" },
    { kind: "numbers", title: "The numbers", ask: "Price, price per sq ft, rent or yield, comparable sales", example: "AED 38M, AED 5,280/sq ft, 5.1% gross yield, last comp AED 41M" },
    { kind: "terms", title: "Terms", ask: "Payment plan, handover, fees, what's included", example: "20% now, 80% on handover Q2 2027, 4% DLD fee, fully furnished" },
    { kind: "contact", title: "Next step", ask: "How to view it or reserve it", example: "Private viewings this week. Reply to book a time." },
  ],
};

/** A first draft from the answers alone, so the builder works without the AI. */
export function deckFromAnswers(template: Deck["template"], company: string, tagline: string, answers: Record<string, string>): Deck {
  const slides: Slide[] = OUTLINES[template].map((o) => {
    const text = (answers[o.kind] ?? "").trim();
    if (o.kind === "cover") return { kind: "cover", title: company || "Your company", lines: [tagline || text] };
    const lines = text ? text.split(/\n|(?<=\.)\s+/).map((l) => l.trim().replace(/\.$/, "")).filter(Boolean).slice(0, 4) : [];
    return { kind: o.kind, title: o.title, lines };
  });
  return { template, company: company || "Your company", tagline, slides };
}

export function fmtBytes(n: number) {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${Math.round(n / 1024)} KB`;
  return `${(n / 1024 / 1024).toFixed(1)} MB`;
}

export function fmtDuration(s: number) {
  if (s < 60) return `${s}s`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m ${String(s % 60).padStart(2, "0")}s`;
  return `${Math.floor(m / 60)}h ${m % 60}m`;
}

export function fileType(name: string, mime: string): { label: string; tone: "pdf" | "sheet" | "doc" | "media" | "deck" | "other" } {
  const ext = name.split(".").pop()?.toLowerCase() ?? "";
  if (ext === "pdf" || mime === "application/pdf") return { label: "PDF", tone: "pdf" };
  if (["xls", "xlsx", "csv", "numbers"].includes(ext)) return { label: ext.toUpperCase(), tone: "sheet" };
  if (["doc", "docx", "txt", "md", "pages"].includes(ext)) return { label: ext.toUpperCase(), tone: "doc" };
  if (["ppt", "pptx", "key"].includes(ext)) return { label: ext.toUpperCase(), tone: "deck" };
  if (/^(image|video)\//.test(mime)) return { label: ext.toUpperCase() || "MEDIA", tone: "media" };
  return { label: ext.toUpperCase() || "FILE", tone: "other" };
}
