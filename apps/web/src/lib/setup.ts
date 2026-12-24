// What a client tells us when they submit a campaign, and how long the setup takes.
// Shared by the browser and the server; nothing private lives here.

/** How long a new campaign usually takes to start. It moves on for real only when the status does:
 *  past this time the page says it is taking longer, never that it is ready. */
export const SETUP_HOURS = 1;
export const SETUP_PROMISE = "in about 1 hour";

/** The campaign's `brief` column. The client can read all of it, so it never holds internal notes. */
export type Intake = {
  company?: string;
  text?: string;
  website?: string;
  market?: string;
  /** What the client picked: customers, B2B sales, investors… */
  kind?: string;
  audience?: string;
  problem?: string;
  offer?: string;
  sender?: string;
  email?: string;
  submittedAt?: string;
  dueAt?: string;
  /** Written by the team, shown to the client. */
  note?: string;
  noteAt?: string;
  /** What the client asked us to do with a campaign we run for them. */
  ask?: "pause" | "resume" | "stop" | null;
  askAt?: string;
};

/** "tomorrow at 3:40 PM", in the reader's own time zone. */
export function dueWord(iso: string | undefined, now = Date.now()) {
  if (!iso) return SETUP_PROMISE;
  const d = new Date(iso);
  const time = d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
  const day = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const days = Math.round((day(d) - day(new Date(now))) / 86_400_000);
  const when = days === 0 ? "today" : days === 1 ? "tomorrow" : d.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });
  return `${when} at ${time}`;
}
/** "about 40 minutes", from now until the campaign is due to start. */
export function untilWord(iso: string | undefined, now = Date.now()) {
  const min = iso ? Math.ceil((Date.parse(iso) - now) / 60_000) : SETUP_HOURS * 60;
  if (min > 90) return `about ${Math.round(min / 60)} hours`;
  if (min > 50) return "about 1 hour";
  return min > 7 ? `about ${Math.round(min / 5) * 5} minutes` : "a few minutes";
}
export const overdue = (iso?: string) => Boolean(iso && Date.parse(iso) < Date.now());
