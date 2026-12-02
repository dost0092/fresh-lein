// Intro-call booking. Availability is defined in the host's own time zone and shown to
// visitors in theirs. There is no calendar sync: a booked slot becomes a Google Calendar
// invite (or .ics / email) addressed to the host, so check the inbox for double bookings.
export const BOOKING = {
  hostEmail: "waqasdostdost0092@gmail.com",
  hostTz: "Asia/Karachi",
  /** Working days in the host's zone, 0 = Sunday. */
  days: [1, 2, 3, 4, 5],
  /** First and last bookable start hour (host time); calls end by `endHour`. */
  startHour: 10,
  endHour: 18,
  minutes: 30,
  /** No same-hour surprises: earliest slot is this far out. */
  noticeHours: 12,
  horizonDays: 28,
  title: "FreshLien intro call",
};

export type Slot = { start: number; end: number };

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
    if (!b.days.includes(day.getUTCDay())) continue;
    for (let t = b.startHour * 60; t + b.minutes <= b.endHour * 60; t += b.minutes) {
      const start = zoned(day.getUTCFullYear(), day.getUTCMonth(), day.getUTCDate(), Math.floor(t / 60), t % 60, b.hostTz);
      if (start >= earliest) out.push({ start, end: start + b.minutes * 60_000 });
    }
  }
  return out;
}

/** YYYY-MM-DD of an instant in the visitor's zone. */
export const localKey = (ts: number) => {
  const d = new Date(ts);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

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
        _subject: `New booking: ${g.name}, ${hostWhen} (your time)`,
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
