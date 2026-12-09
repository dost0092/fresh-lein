import type { IconName } from "@/components/icons";

export type NavItem = { href: string; label: string; icon: IconName; keywords?: string; operator?: boolean };

/** The sidebar's main section: the everyday pages. */
export const primaryNav: NavItem[] = [
  { href: "/app", label: "Home", icon: "home", keywords: "overview dashboard start today next" },
  { href: "/app/inbox", label: "Inbox", icon: "inbox", keywords: "replies messages answer draft" },
  { href: "/app/campaigns", label: "Campaigns", icon: "campaign", keywords: "list running paused autopilot" },
  { href: "/app/leads", label: "Hot leads", icon: "leads", keywords: "interested contacts csv export" },
  { href: "/app/analytics", label: "Analytics", icon: "pitch-lab", keywords: "stats numbers chart funnel reply rate" },
  { href: "/app/room", label: "Deal Room", icon: "deal-room", keywords: "verified stripe github proof metrics trust link" },
];

/** Tools: less frequent, still one click away. */
export const secondaryNav: NavItem[] = [
  { href: "/app/agent", label: "Agent", icon: "agent", keywords: "chat ask plan campaign find email" },
  { href: "/app/canvas", label: "Deal canvas", icon: "canvas", keywords: "deck board review one by one dossier stamp" },
  { href: "/app/report", label: "PDF report", icon: "report", keywords: "pdf print export report board client" },
  { href: "/app/integrations", label: "Integrations", icon: "integrations", keywords: "mcp crm hubspot slack sheets webhook api zapier" },
  { href: "/app/sending", label: "Sending", icon: "send", keywords: "balance mailboxes sender name do not contact block suppress live events webhook deliverability", operator: true },
];

export const accountItems: NavItem[] = [
  { href: "/app/billing", label: "Plan & billing", icon: "billing", keywords: "upgrade price emails buy top up credits" },
  { href: "/app/settings", label: "Settings", icon: "settings", keywords: "profile company offer signature pace" },
];

export const allNav: NavItem[] = [...primaryNav, ...secondaryNav, ...accountItems];

export function isActive(path: string, href: string) {
  return href === "/app" ? path === "/app" || path === "/app/new" : path === href || path.startsWith(`${href}/`);
}
