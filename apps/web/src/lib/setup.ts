// What a client tells us when they submit a campaign, and how long the setup takes.
// Shared by the browser and the server; nothing private lives here.

/** Every new campaign is set up by the FreshLien team within this many hours. */
export const SETUP_HOURS = 24;
export const SETUP_PROMISE = "within 1 day";

/** The campaign's `brief` column. The client can read all of it, so it never holds internal notes. */
export type Intake = {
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
export const overdue = (iso?: string) => Boolean(iso && Date.parse(iso) < Date.now());
