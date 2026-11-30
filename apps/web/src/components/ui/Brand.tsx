import {
  siAnthropic, siCaldotcom, siCalendly, siClaude, siCursor, siGithub, siGmail, siGooglesheets,
  siHubspot, siModelcontextprotocol, siNotion, siStripe, siZapier,
} from "simple-icons";
import { Cloud, FileText, Hash, KanbanSquare, Mail, Webhook, type LucideIcon } from "lucide-react";

// Real brand marks (Simple Icons, CC0), drawn in the current text colour so they sit
// in the monochrome UI the way Vercel's and Linear's integration lists do.
// Brands that don't allow their logo in Simple Icons get a neutral glyph, never an imitation.

const LOGOS = {
  stripe: siStripe, github: siGithub, hubspot: siHubspot, sheets: siGooglesheets, notion: siNotion,
  gmail: siGmail, calendly: siCalendly, cal: siCaldotcom, zapier: siZapier, anthropic: siAnthropic,
  claude: siClaude, cursor: siCursor, mcp: siModelcontextprotocol,
} as const;

const GLYPHS: Record<string, LucideIcon> = {
  salesforce: Cloud, pipedrive: KanbanSquare, slack: Hash, outlook: Mail, webhooks: Webhook, pdf: FileText,
};

export type BrandId = keyof typeof LOGOS | keyof typeof GLYPHS;

export function Brand({ id, size = 16, title }: { id: BrandId | string; size?: number; title?: string }) {
  const logo = LOGOS[id as keyof typeof LOGOS];
  if (logo) {
    return (
      <svg role="img" aria-label={title ?? logo.title} width={size} height={size} viewBox="0 0 24 24" fill="currentColor" style={{ flex: "none" }}>
        <path d={logo.path} />
      </svg>
    );
  }
  const Glyph = GLYPHS[id] ?? FileText;
  return <Glyph size={size} aria-label={title} style={{ flex: "none" }} />;
}

/** Maps an integration's display name to its mark. */
export function brandFor(name: string): string {
  const n = name.toLowerCase();
  if (n.includes("mcp")) return "mcp";
  if (n.includes("sheets") || n.includes("csv")) return "sheets";
  if (n.includes("pdf")) return "pdf";
  if (n.includes("webhook")) return "webhooks";
  if (n.includes("hubspot")) return "hubspot";
  if (n.includes("salesforce")) return "salesforce";
  if (n.includes("pipedrive")) return "pipedrive";
  if (n.includes("notion")) return "notion";
  if (n.includes("slack")) return "slack";
  if (n.includes("gmail")) return "gmail";
  if (n.includes("calendly")) return "calendly";
  if (n.includes("zapier")) return "zapier";
  return "pdf";
}
