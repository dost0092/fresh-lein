import {
  BarChart3, CreditCard, FileText, Inbox, Megaphone, PlugZap, Settings, Sparkles, Users, type LucideIcon,
} from "lucide-react";

export type NavItem = { href: string; label: string; icon: LucideIcon; keywords?: string };

export const navSections: { title: string; items: NavItem[] }[] = [
  {
    title: "Fly",
    items: [
      { href: "/app", label: "Agent", icon: Sparkles, keywords: "chat new campaign plan ask" },
      { href: "/app/campaigns", label: "Campaigns", icon: Megaphone, keywords: "list running paused volume" },
      { href: "/app/inbox", label: "Inbox", icon: Inbox, keywords: "replies messages answer draft" },
      { href: "/app/leads", label: "Hot leads", icon: Users, keywords: "interested contacts csv export" },
    ],
  },
  {
    title: "See",
    items: [
      { href: "/app/analytics", label: "Analytics", icon: BarChart3, keywords: "stats numbers chart funnel" },
      { href: "/app/report", label: "PDF report", icon: FileText, keywords: "pdf print export report board client" },
    ],
  },
  {
    title: "Connect",
    items: [
      { href: "/app/integrations", label: "Integrations", icon: PlugZap, keywords: "mcp crm hubspot slack sheets webhook api zapier" },
    ],
  },
];

export const accountItems: NavItem[] = [
  { href: "/app/billing", label: "Plan & billing", icon: CreditCard, keywords: "upgrade pro scale price unlock" },
  { href: "/app/settings", label: "Settings", icon: Settings, keywords: "profile company offer signature budget" },
];

export const allNav: NavItem[] = [...navSections.flatMap((s) => s.items), ...accountItems];

export function isActive(path: string, href: string) {
  return href === "/app" ? path === "/app" : path === href || path.startsWith(`${href}/`);
}
