import {
  BarChart3, CreditCard, FileText, Inbox, Megaphone, PlugZap, Settings, ShieldCheck, SquareTerminal, Users, Workflow, type LucideIcon,
} from "lucide-react";

export type NavItem = { href: string; label: string; icon: LucideIcon; keywords?: string };

/** Primary tabs in the command bar. Everything else lives behind ⌘K and the More menu. */
export const primaryNav: NavItem[] = [
  { href: "/app", label: "Canvas", icon: Workflow, keywords: "home pipeline deals drop deck new board" },
  { href: "/app/inbox", label: "Inbox", icon: Inbox, keywords: "replies messages answer draft" },
  { href: "/app/campaigns", label: "Campaigns", icon: Megaphone, keywords: "list running paused volume" },
  { href: "/app/room", label: "Deal Room", icon: ShieldCheck, keywords: "verified stripe github proof metrics trust link" },
  { href: "/app/analytics", label: "Pitch lab", icon: BarChart3, keywords: "stats numbers chart funnel angle slide drop-off analytics" },
];

export const secondaryNav: NavItem[] = [
  { href: "/app/agent", label: "Agent", icon: SquareTerminal, keywords: "chat ask plan campaign" },
  { href: "/app/leads", label: "Hot leads", icon: Users, keywords: "interested contacts csv export" },
  { href: "/app/report", label: "PDF report", icon: FileText, keywords: "pdf print export report board client" },
  { href: "/app/integrations", label: "Integrations", icon: PlugZap, keywords: "mcp crm hubspot slack sheets webhook api zapier" },
];

export const accountItems: NavItem[] = [
  { href: "/app/billing", label: "Plan & billing", icon: CreditCard, keywords: "upgrade pro scale price unlock" },
  { href: "/app/settings", label: "Settings", icon: Settings, keywords: "profile company offer signature budget" },
];

export const allNav: NavItem[] = [...primaryNav, ...secondaryNav, ...accountItems];

export function isActive(path: string, href: string) {
  return href === "/app" ? path === "/app" : path === href || path.startsWith(`${href}/`);
}
