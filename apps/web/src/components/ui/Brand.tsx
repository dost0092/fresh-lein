import {
  siAnthropic, siCaldotcom, siCalendly, siClaude, siCursor, siGithub, siGmail, siGooglesheets,
  siHubspot, siModelcontextprotocol, siNotion, siStripe, siZapier,
} from "simple-icons";
import { Icon, type IconName } from "@/components/Icon";

// Real brand marks (Simple Icons, CC0), drawn in the current text colour so they sit
// in the monochrome UI the way Vercel's and Linear's integration lists do.
// Brands that don't allow their logo in Simple Icons get a neutral glyph, never an imitation.

const LOGOS = {
  stripe: siStripe, github: siGithub, hubspot: siHubspot, sheets: siGooglesheets, notion: siNotion,
  gmail: siGmail, calendly: siCalendly, cal: siCaldotcom, zapier: siZapier, anthropic: siAnthropic,
  claude: siClaude, cursor: siCursor, mcp: siModelcontextprotocol,
} as const;

const GLYPHS: Record<string, IconName> = {
  salesforce: "cloud", pipedrive: "kanban", slack: "hash", outlook: "mail", webhooks: "webhook", pdf: "file",
};

export type BrandId = keyof typeof LOGOS | keyof typeof GLYPHS;

/** The brand's own colour, for hover states. Near-black brands return null (use the text colour). */
export function brandColor(id: string): string | null {
  const logo = LOGOS[id as keyof typeof LOGOS];
  if (!logo) return null;
  const n = parseInt(logo.hex, 16);
  const lum = 0.2126 * ((n >> 16) & 255) + 0.7152 * ((n >> 8) & 255) + 0.0722 * (n & 255);
  return lum < 40 ? null : `#${logo.hex}`;
}

export function Brand({ id, size = 16, title }: { id: BrandId | string; size?: number; title?: string }) {
  if (id === "slack") return (
    <svg width={size} height={size} viewBox="0 0 124 124" aria-hidden={!title} aria-label={title} role={title ? "img" : undefined}>
      {["#36C5F0", "#2EB67D", "#ECB22E", "#E01E5A"].map((fill,i) => (
        <g key={fill} fill={fill} transform={`rotate(${90*i} 62 62)`}>
          <rect x="1" y="33" width="58" height="26" rx="13" />
          <path d="M59 27H46a13 13 0 1 1 13-13Z" />
        </g>
      ))}
    </svg>
  );
  const logo = LOGOS[id as keyof typeof LOGOS];
  if (logo) {
    return (
      <svg role={title === "" ? undefined : "img"} aria-hidden={title === "" ? true : undefined} aria-label={title === "" ? undefined : title ?? logo.title} width={size} height={size} viewBox="0 0 24 24" fill="currentColor" style={{ flex: "none" }}>
        <path d={logo.path} />
      </svg>
    );
  }
  return <Icon name={GLYPHS[id] ?? "file"} size={size >= 20 ? "lg" : size >= 16 ? "md" : "sm"} label={title} />;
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
  if (n.includes("outlook")) return "outlook";
  if (n.includes("calendly")) return "calendly";
  if (n.includes("zapier")) return "zapier";
  return "pdf";
}
