import type { IconName } from "@/components/icons";

export type NavItem = { href: string; label: string; icon: IconName; keywords?: string; operator?: boolean };

/** The sidebar, in the order work happens: reach people, talk to them, prove the deal, run the account. */
export const navGroups: { label: string; items: NavItem[] }[] = [
  {
    label: "Outreach",
    items: [
      { href: "/app", label: "Home", icon: "home", keywords: "overview dashboard start today next" },
      { href: "/app/campaigns", label: "Campaigns", icon: "campaign", keywords: "list running paused autopilot" },
      { href: "/app/agent", label: "Agent", icon: "agent", keywords: "chat ask plan campaign find email" },
      { href: "/app/canvas", label: "Deal canvas", icon: "canvas", keywords: "deck board review one by one dossier stamp" },
    ],
  },
  {
    label: "Conversations",
    items: [
      { href: "/app/inbox", label: "Inbox", icon: "inbox", keywords: "replies messages answer draft" },
      { href: "/app/leads", label: "Hot leads", icon: "leads", keywords: "interested contacts csv export" },
    ],
  },
  {
    label: "Proof",
    items: [
      { href: "/app/room/deck", label: "Deck builder", icon: "slides", keywords: "pitch deck slides presentation build create investor property offering pdf" },
      { href: "/app/room", label: "Data Room", icon: "deal-room", keywords: "data room files deck share link viewers analytics verified stripe github proof" },
      { href: "/app/analytics", label: "Analytics", icon: "pitch-lab", keywords: "stats numbers chart funnel reply rate" },
      { href: "/app/report", label: "PDF report", icon: "report", keywords: "pdf print export report board client" },
    ],
  },
  {
    label: "Workspace",
    items: [
      { href: "/app/integrations", label: "Integrations", icon: "integrations", keywords: "mcp crm hubspot slack sheets webhook api zapier" },
      { href: "/app/sending", label: "Sending", icon: "send", keywords: "balance mailboxes sender name do not contact block suppress live events webhook deliverability", operator: true },
    ],
  },
];

export const primaryNav: NavItem[] = navGroups.flatMap((g) => g.items);

export const accountItems: NavItem[] = [
  { href: "/app/billing", label: "Plan & billing", icon: "billing", keywords: "upgrade price emails buy top up credits" },
  { href: "/app/settings", label: "Settings", icon: "settings", keywords: "profile company offer signature pace" },
];

export const allNav: NavItem[] = [...primaryNav, ...accountItems];

const EXTRA: Record<string, string> = { new: "New campaign", welcome: "Welcome" };

/** Breadcrumbs for a path: the nav item it sits under, then any deeper segment. */
export function crumbsFor(path: string): { label: string; href?: string }[] {
  const group = navGroups.find((g) => g.items.some((i) => isActive(path, i.href)));
  const item = allNav.filter((i) => isActive(path, i.href)).sort((a, b) => b.href.length - a.href.length)[0];
  const out: { label: string; href?: string }[] = [];
  if (group) out.push({ label: group.label });
  else if (item) out.push({ label: "Account" });
  const seg = path.split("/")[2];
  if (!item && seg && EXTRA[seg]) return [{ label: "Outreach" }, { label: EXTRA[seg] }];
  if (item) out.push({ label: item.label, href: item.href });
  const rest = path.slice(item?.href.length ?? 0).split("/").filter(Boolean);
  if (rest.length && item && item.href !== "/app") out.push({ label: "Details" });
  return out;
}

export function isActive(path: string, href: string) {
  if (href === "/app/room" && path.startsWith("/app/room/deck")) return false;
  return href === "/app" ? path === "/app" || path === "/app/new" : path === href || path.startsWith(`${href}/`);
}
