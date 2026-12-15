import { isBlockedEmail } from "@/lib/blocked";
// Intro-call booking. Availability is defined in the host's own time zone and shown to
// visitors in theirs. There is no calendar sync: a booked slot becomes a Google Calendar
// invite (or .ics / email) addressed to the host, so check the inbox for double bookings.
export const BOOKING = {
  hostEmail: "waqasdostdost0092@gmail.com",
  hostTz: "Asia/Karachi",
  /**
   * Bookable hours in the host's zone, per weekday (0 = Sunday), as [start, end] in hours.
   * The host works a 9-to-6 job, so weekdays open after 6 pm Pakistan time; weekends open all day.
   * In US Eastern time a weekday 6 pm–midnight slot is 9 am–3 pm, and in Dubai it's 5–11 pm.
   */
  hours: {
    0: [11, 23],
    1: [18, 24],
    2: [18, 24],
    3: [18, 24],
    4: [18, 24],
    5: [18, 24],
    6: [11, 23],
  } as Record<number, [number, number]>,
  minutes: 30,
  /** No same-hour surprises: earliest slot is this far out. */
  noticeHours: 12,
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

/** Every open slot from now until the horizon. */
export function openSlots(now = Date.now()): Slot[] {
  const b = BOOKING;
  const earliest = now + b.noticeHours * 3600_000;
  const out: Slot[] = [];
  const hostToday = new Intl.DateTimeFormat("en-CA", { timeZone: b.hostTz }).format(new Date(now)).split("-").map(Number);
  for (let i = 0; i <= b.horizonDays; i++) {
    const day = new Date(Date.UTC(hostToday[0], hostToday[1] - 1, hostToday[2] + i));
    const window = b.hours[day.getUTCDay()];
    if (!window) continue;
    for (let t = window[0] * 60; t + b.minutes <= window[1] * 60; t += b.minutes) {
      const start = zoned(day.getUTCFullYear(), day.getUTCMonth(), day.getUTCDate(), Math.floor(t / 60), t % 60, b.hostTz);
      if (start >= earliest) out.push({ start, end: start + b.minutes * 60_000 });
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
