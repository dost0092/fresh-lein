import type { SendingOverview } from "./sending";
import type { Deck, RoomCard, RoomFull } from "./rooms";

// The fictional data room and sending account that go with lib/sample.ts. Admins see them when they
// present FreshLien. Everything here is invented and stays in the browser.

export const SAMPLE_ROOM = "sample-room";
const at = (days: number, hours = 0) => new Date(Date.now() - days * 86_400_000 - hours * 3_600_000).toISOString();

const deck: Deck = {
  template: "investor", company: "Northstar", tagline: "Full clinics, without the phone calls",
  slides: [
    { kind: "cover", title: "Northstar", lines: ["Full clinics, without the phone calls"] },
    { kind: "problem", title: "Missed visits leave empty chairs", lines: ["The front desk calls patients back by hand", "Most calls go to voicemail", "The slot stays empty"] },
    { kind: "solution", title: "We text them the next open slot", lines: ["The patient picks a time", "The desk confirms with one tap", "No new system to learn"] },
    { kind: "product", title: "Live in a week", lines: ["Connect the calendar", "Pick the message", "Watch the slots fill"] },
    { kind: "market", title: "Independent clinics first", lines: ["Clinics with two to ten chairs", "Then groups with several locations"] },
    { kind: "traction", title: "Clinics stay", stats: [{ value: "18", label: "clinics" }, { value: "$7.2k", label: "a month" }, { value: "0", label: "lost since June" }], lines: ["Example numbers for a made-up company"] },
    { kind: "model", title: "$400 a month per clinic", lines: ["One price for each location", "No setup fee"] },
    { kind: "competition", title: "Why clinics pick us", lines: ["Works with the calendar they have", "Nothing for patients to install"] },
    { kind: "team", title: "Built by people who ran a front desk", lines: ["A former practice manager", "An engineer from scheduling software"] },
    { kind: "ask", title: "Raising $1.2M", lines: ["18 months of runway", "To reach 150 clinics"] },
  ],
};

export function sampleRoom(): RoomFull {
  const file = (id: string, folder: string, name: string, size: number, days: number, mime = "application/pdf") =>
    ({ id, folder, name, kind: "file" as const, mime, size, visible: true, uploaded: true, deck: null, created_at: at(days), updated_at: at(days) });
  const link = (id: string, label: string, days: number, allow_download = false) =>
    ({ id, label, token: id, require_email: true, allow_download, active: true, created_at: at(days) });
  return {
    id: SAMPLE_ROOM, name: "Northstar seed round", summary: "", kind: "raise", created_at: at(14), updated_at: at(1),
    items: [
      { id: "s-deck", folder: "Pitch materials", name: "Northstar pitch deck", kind: "deck", mime: "", size: 0, visible: true, uploaded: true, deck, created_at: at(12), updated_at: at(1) },
      file("s-one", "Pitch materials", "One-page summary.pdf", 412_000, 9),
      file("s-model", "Financials", "Financial model.xlsx", 286_000, 8, "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"),
      file("s-cap", "Financials", "Cap table.xlsx", 64_000, 8, "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"),
      file("s-tour", "Product", "Product tour.pdf", 2_900_000, 6),
      file("s-refs", "Customers", "What clinics say.pdf", 731_000, 5),
    ],
    links: [link("s-orchard", "Orchard Lane Ventures", 3), link("s-said", "Said Holdings", 5), link("s-summit", "Summit Lane Logistics", 4, true)],
    visits: [
      { id: "v1", link_id: "s-orchard", email: "lena@orchardlane.example", name: "Lena Fischer", device: "Mac · Chrome", seconds: 512, created_at: at(0, 3), last_seen_at: at(0, 2), views: [
        { item_id: "s-deck", seconds: 338, last_seen_at: at(0, 2), pages: { 0: 9, 1: 31, 2: 42, 3: 36, 4: 28, 5: 84, 6: 40, 7: 22, 8: 19, 9: 27 } },
        { item_id: "s-model", seconds: 174, last_seen_at: at(0, 2), pages: {} }] },
      { id: "v2", link_id: "s-said", email: "omar@saidholdings.example", name: "Omar Said", device: "iPhone · Safari", seconds: 203, created_at: at(1, 4), last_seen_at: at(1, 4), views: [
        { item_id: "s-deck", seconds: 131, last_seen_at: at(1, 4), pages: { 0: 6, 1: 18, 2: 21, 3: 12, 5: 47, 9: 27 } },
        { item_id: "s-one", seconds: 72, last_seen_at: at(1, 4), pages: {} }] },
      { id: "v3", link_id: "s-summit", email: "aisha@summitlane.example", name: "Aisha Bello", device: "Windows · Edge", seconds: 96, created_at: at(3), last_seen_at: at(3), views: [
        { item_id: "s-tour", seconds: 96, last_seen_at: at(3), pages: {} }] },
    ],
  };
}

export function sampleRoomCard(): RoomCard {
  const { items, links, visits, ...room } = sampleRoom();
  return { ...room, name: `${room.name} (sample)`, files: items.length, links: links.length, visits: visits.length };
}

/** Applies a change to the sample room in memory. Returns null for anything that needs a real file. */
export function changeSampleRoom(room: RoomFull, body: Record<string, unknown>): RoomFull | null {
  const id = String(body.itemId ?? body.linkId ?? "");
  switch (body.op) {
    case "update-item": return { ...room, items: room.items.map((i) => i.id === id ? { ...i, ...(typeof body.visible === "boolean" ? { visible: body.visible } : {}), ...(body.name ? { name: String(body.name) } : {}), ...(body.folder ? { folder: String(body.folder) } : {}) } : i) };
    case "delete-item": return { ...room, items: room.items.filter((i) => i.id !== id) };
    case "update-link": return { ...room, links: room.links.map((l) => l.id === id ? { ...l, ...(typeof body.active === "boolean" ? { active: body.active } : {}), ...(body.label ? { label: String(body.label) } : {}) } : l) };
    case "delete-link": return { ...room, links: room.links.filter((l) => l.id !== id), visits: room.visits.filter((v) => v.link_id !== id) };
    case "create-link": {
      const token = `sample-${room.links.length + 1}-${Date.now().toString(36)}`;
      return { ...room, links: [{ id: token, token, label: String(body.label ?? "Link"), require_email: body.requireEmail !== false, allow_download: Boolean(body.allowDownload), active: true, created_at: at(0) }, ...room.links] };
    }
    default: return null;
  }
}

/** Matches the 320 emails in lib/sample.ts, day by day. */
export function sampleSending(daily: { date: string; sent: number }[]): SendingOverview {
  const emails = daily.reduce((n, d) => n + d.sent, 0);
  const today = daily.at(-1)?.sent ?? 0;
  const box = (name: string, sent: number) => ({ email: `${name}@try-northstar.example`, kind: "own", status: "sending", daily_limit: 20, emails_sent_14d: sent, ready_on: null });
  return {
    balanceUsd: 134.4, sendStatus: "ok", spentTodayUsd: today * 0.08, dailyBudgetUsd: 4.8, emailPriceUsd: 0.08,
    usage: daily.map((d) => ({ date: d.date, emails_sent: d.sent })) as SendingOverview["usage"],
    totals: { emails, spendUsd: emails * 0.08 }, senderName: "Sam from Northstar",
    mailboxes: [box("sam", 74), box("hello", 69), box("team", 64)] as SendingOverview["mailboxes"],
    warmup: null, live: true,
  };
}
