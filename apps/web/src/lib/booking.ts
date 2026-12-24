import { isBlockedEmail } from "@/lib/blocked";
// Local time requests need host confirmation. The public Google scheduler manages
// its own availability separately when enabled.
export const BOOKING = {
  hostEmail: "waqasdostdost0092@gmail.com",
  hostTz: "Asia/Karachi",
  // One continuous evening window in Pakistan, ending the following morning.
  startHour: 18,
  endHour: 2,
  minutes: 30,
  horizonDays: 28,
  title: "FreshLien intro call",
};

export type Slot = { start: number; end: number };

/** Session-storage key other pages use to hand the booking form a name, email and note. */
export const BOOK_PREFILL = "freshlien:book";

/** Fills the booking form on the next visit to /book in this tab. */
export function prefillBooking(g: { name?: string; email?: string; company?: string; note?: string }) {
  try { sessionStorage.setItem(BOOK_PREFILL, JSON.stringify(g)); } catch { /* storage unavailable */ }
}

/** Milliseconds the zone is ahead of UTC at instant `ts`. */
function tzOffset(tz: string, ts: number) {
  const f = new Intl.DateTimeFormat("en-US", { timeZone: tz, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" });
  const p = Object.fromEntries(f.formatToParts(new Date(ts)).map((x) => [x.type, x.value]));
  return Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute, +p.second) - Math.floor(ts / 1000) * 1000;
}

/** The UTC instant of a wall-clock time in `tz`. */
function zoned(y: number, m: number, d: number, h: number, min: number, tz: string) {
  const guess = Date.UTC(y, m, d, h, min);
  const first = guess - tzOffset(tz, guess);
  return guess - tzOffset(tz, first);
}

/** A half-hour start within the daily window, including the hours after midnight. */
export function validDemoStart(start: number, now = Date.now()) {
  if (!Number.isFinite(start) || start <= now || start > now + BOOKING.horizonDays * 86400000) return false;
  const local = new Date(start + tzOffset(BOOKING.hostTz, start));
  const hour = local.getUTCHours();
  return (hour >= BOOKING.startHour || hour < BOOKING.endHour) &&
    local.getUTCMinutes() % BOOKING.minutes === 0 && !local.getUTCSeconds() && !local.getUTCMilliseconds();
}

export function openSlots(now = Date.now()): Slot[] {
  const b = BOOKING;
  const out: Slot[] = [];
  const today = new Date(now + tzOffset(b.hostTz, now));
  // Start yesterday so the first two hours of today are included.
  for (let i = -1; i <= b.horizonDays; i++) {
    for (let minute = b.startHour * 60; minute < (24 + b.endHour) * 60; minute += b.minutes) {
      const start = zoned(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate() + i, Math.floor(minute / 60), minute % 60, b.hostTz);
      if (validDemoStart(start, now)) out.push({ start, end: start + b.minutes * 60000 });
    }
  }
  return out;
}

/** YYYY-MM-DD of an instant in the given zone (the browser's when omitted). */
export const localKey = (ts: number, tz?: string) => {
  if (tz) return new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(ts));
  const d = new Date(ts);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

/** Zones the booking page can show times in. US Eastern is the default. */
export const DISPLAY_ZONES = [
  { id: "Asia/Karachi", label: "Pakistan (PKT)" },
  { id: "America/New_York", label: "US Eastern (ET)" },
  { id: "America/Chicago", label: "US Central (CT)" },
  { id: "America/Denver", label: "US Mountain (MT)" },
  { id: "America/Los_Angeles", label: "US Pacific (PT)" },
  { id: "Europe/London", label: "London (UK)" },
  { id: "Europe/Berlin", label: "Central Europe (CET)" },
  { id: "Asia/Dubai", label: "Dubai (GST)" },
  { id: "Asia/Riyadh", label: "Riyadh (AST)" },
];

const stamp = (ts: number) => new Date(ts).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");

export type Guest = { name: string; email: string; company: string; note: string };

function details(g: Guest) {
  return [
    `Intro call with ${g.name}${g.company ? ` (${g.company})` : ""}.`,
    `Email: ${g.email}`,
    g.note ? `\nWhat they'd like to cover:\n${g.note}` : "",
  ].join("\n");
}

/** Opens a prefilled Google Calendar event with the host as a guest. Saving it sends the invite. */
export function googleUrl(slot: Slot, g: Guest) {
  const q = new URLSearchParams({
    action: "TEMPLATE",
    text: `${BOOKING.title} · ${g.name}`,
    dates: `${stamp(slot.start)}/${stamp(slot.end)}`,
    details: details(g),
    add: BOOKING.hostEmail,
  });
  return `https://calendar.google.com/calendar/render?${q}`;
}

export function mailtoUrl(slot: Slot, g: Guest, when: string) {
  const subject = `${BOOKING.title}: ${when}`;
  const body = `Hi,\n\nI'd like to book an intro call on ${when}.\n\n${details(g)}\n`;
  return `mailto:${BOOKING.hostEmail}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

const icsText = (s: string) => s.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\n/g, "\\n");

export function icsFile(slot: Slot, g: Guest) {
  return [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//FreshLien//Booking//EN", "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${slot.start}-${encodeURIComponent(g.email)}@freshlien.com`,
    `DTSTAMP:${stamp(Date.now())}`,
    `DTSTART:${stamp(slot.start)}`,
    `DTEND:${stamp(slot.end)}`,
    `SUMMARY:${icsText(`${BOOKING.title} · ${g.name}`)}`,
    `DESCRIPTION:${icsText(details(g))}`,
    `ATTENDEE;CN=FreshLien;RSVP=TRUE:mailto:${BOOKING.hostEmail}`,
    `ATTENDEE;CN=${icsText(g.name)};RSVP=TRUE:mailto:${g.email}`,
    "END:VEVENT", "END:VCALENDAR", "",
  ].join("\r\n");
}

/**
 * Delivers the booking to the host's inbox through FormSubmit (no API key; the host
 * clicks "Activate" in FormSubmit's first email once). Resolves true when it was accepted.
 */
export async function sendBooking(slot: Slot, g: Guest, guestWhen: string): Promise<boolean> {
  if (isBlockedEmail(g.email)) return false;
  const hostWhen = new Intl.DateTimeFormat("en-GB", { timeZone: BOOKING.hostTz, weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" }).format(new Date(slot.start));
  // Also saved to the database when accounts are connected; the email is what must succeed.
  void fetch("/api/bookings", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name: g.name, email: g.email, company: g.company, topic: g.note, startsAt: new Date(slot.start).toISOString(), timezone: guestWhen }),
  }).catch(() => {});
  try {
    const res = await fetch(`https://formsubmit.co/ajax/${BOOKING.hostEmail}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({
        _subject: `Demo request: ${g.name}, ${hostWhen} (your time)`,
        _template: "table",
        _captcha: "false",
        _replyto: g.email,
        "Time (your zone)": `${hostWhen} · ${BOOKING.hostTz}`,
        "Time (their zone)": guestWhen,
        Name: g.name,
        email: g.email,
        Company: g.company || "—",
        "What to cover": g.note || "—",
        "Add to your calendar": googleUrl(slot, g),
      }),
    });
    const j = await res.json().catch(() => null);
    return res.ok && (j?.success === true || j?.success === "true");
  } catch {
    return false;
  }
}

export type DemoRequest = { firstName: string; lastName: string; email: string; company: string; website: string; interests: string[]; note: string };

/** A "Book a demo" form: lands in the host's inbox the same way a booking does. */
export async function sendDemoRequest(r: DemoRequest): Promise<boolean> {
  if (isBlockedEmail(r.email)) return false;
  const name = `${r.firstName} ${r.lastName}`.trim();
  try {
    const res = await fetch(`https://formsubmit.co/ajax/${BOOKING.hostEmail}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({
        _subject: `Demo request: ${name}${r.company ? ` (${r.company})` : ""}`,
        _template: "table",
        _captcha: "false",
        _replyto: r.email,
        Name: name,
        email: r.email,
        Company: r.company || "—",
        Website: r.website || "—",
        "Wants to use": r.interests.length ? r.interests.join(", ") : "—",
        "Who they need to reach": r.note || "—",
        "Give them access": "freshlien.com/app/clients",
      }),
    });
    const j = await res.json().catch(() => null);
    return res.ok && (j?.success === true || j?.success === "true");
  } catch {
    return false;
  }
}

/** Start times someone already asked for. Empty when we can't tell: the founder confirms each one anyway. */
export async function takenTimes(): Promise<Set<number>> {
  try {
    const r = await fetch("/api/bookings", { cache: "no-store", signal: AbortSignal.timeout(4000) });
    const j = (await r.json()) as { taken?: number[] };
    return new Set(Array.isArray(j.taken) ? j.taken : []);
  } catch { return new Set(); }
}
