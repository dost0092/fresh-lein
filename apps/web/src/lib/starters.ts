import { audiences } from "./voice";

// Shared by the public examples and the signed-in campaign editor.
export const starters = [
  {
    slug: "ai-tools", name: "AI tools", icon: "target", market: "US",
    brief: "I built an AI tool that turns interviews into candidate summaries. Find recruiting agency owners in the United States.",
    headline: "Find teams that need", end: "your AI tool.",
    short: "Reach recruiting agency owners.",
    roles: ["Agency Owner", "Head of Recruitment", "Recruitment Director"],
    subject: "interview notes",
    opening: "How does your team turn interview notes into a shortlist? I built a tool that drafts a candidate summary from each interview for your recruiters to review.",
    ask: "Could I send a sample summary?",
  },
  {
    slug: "websites", name: "Websites", icon: "company", market: "GB",
    brief: "I run a directory of independent wedding venues. Find venue managers in the UK.",
    headline: "Get businesses listed on", end: "your website.",
    short: "Invite venues to join a directory.",
    roles: ["Venue Manager", "Events Manager", "Owner"],
    subject: "a listing for your venue",
    opening: "I run a directory where couples can compare independent wedding venues by capacity and location. Would you be the right person to review a listing for your venue?",
    ask: "I can send a draft here if that helps.",
  },
  {
    slug: "services", name: "Services", icon: "people", market: "AE",
    brief: "We photograph restaurant menus. Find independent restaurant owners in Dubai.",
    headline: "Introduce your services to", end: "local businesses.",
    short: "Offer menu photography to restaurants.",
    roles: ["Restaurant Owner", "General Manager", "Marketing Manager"],
    subject: "photos for the next menu",
    opening: "Do you have any seasonal dishes coming up? We photograph new menu items on site so restaurants can update their menus and delivery listings together.",
    ask: "Would you like to see a few examples?",
  },
] as const;

export const examples = [...starters, audiences[0]];
export const templates = [...starters, ...audiences];
