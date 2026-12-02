import type { IconName } from "@/components/icons";

export type NavItem = { href: string; label: string; icon: IconName; keywords?: string };

/** Primary tabs in the command bar. Everything else lives behind ⌘K and the More menu. */
export const primaryNav: NavItem[] = [
  { href: "/app", label: "Canvas", icon: "canvas", keywords: "home pipeline deals drop deck new board" },
  { href: "/app/inbox", label: "Inbox", icon: "inbox", keywords: "replies messages answer draft" },
  { href: "/app/campaigns", label: "Campaigns", icon: "campaign", keywords: "list running paused volume" },
  { href: "/app/room", label: "Deal Room", icon: "deal-room", keywords: "verified stripe github proof metrics trust link" },
  { href: "/app/analytics", label: "Pitch lab", icon: "pitch-lab", keywords: "stats numbers chart funnel angle slide drop-off analytics" },
];

export const secondaryNav: NavItem[] = [
  { href: "/app/agent", label: "Agent", icon: "agent", keywords: "chat ask plan campaign" },
  { href: "/app/leads", label: "Hot leads", icon: "leads", keywords: "interested contacts csv export" },
  { href: "/app/report", label: "PDF report", icon: "report", keywords: "pdf print export report board client" },
  { href: "/app/sending", label: "Sending", icon: "send", keywords: "balance credits spend mailboxes sender name do not contact block suppress live events webhook deliverability" },
  { href: "/app/integrations", label: "Integrations", icon: "integrations", keywords: "mcp crm hubspot slack sheets webhook api zapier" },
];

export const accountItems: NavItem[] = [
  { href: "/app/billing", label: "Plan & billing", icon: "billing", keywords: "upgrade pro scale price unlock" },
  { href: "/app/settings", label: "Settings", icon: "settings", keywords: "profile company offer signature budget" },
];

export const allNav: NavItem[] = [...primaryNav, ...secondaryNav, ...accountItems];

export function isActive(path: string, href: string) {
  return href === "/app" ? path === "/app" : path === href || path.startsWith(`${href}/`);
}
