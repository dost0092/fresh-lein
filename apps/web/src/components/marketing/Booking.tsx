"use client";

import { Select } from "@/components/ui/Select";
import { useEffect, useMemo, useRef, useState } from "react";
import { Icon } from "@/components/Icon";
import { BOOK_PREFILL, BOOKING, DISPLAY_ZONES, googleUrl, icsFile, localKey, mailtoUrl, openSlots, validDemoStart, sendBooking, takenTimes, type Guest, type Slot } from "@/lib/booking";
import { BLOCKED_MESSAGE, closeSiteNow, isBlockedEmail } from "@/lib/blocked";
import { EMAIL_RE } from "@/lib/validate";
import s from "./booking.module.css";

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const timeFmt = (h12: boolean, tz: string) => new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit", hour12: h12, timeZone: tz || undefined });
const slotDayFmt = (tz: string) => new Intl.DateTimeFormat("en-US", { weekday: "long", month: "long", day: "numeric", timeZone: tz || undefined });
const dayFmt = new Intl.DateTimeFormat(undefined, { weekday: "long", month: "long", day: "numeric" });
const monthFmt = new Intl.DateTimeFormat(undefined, { month: "long", year: "numeric" });

type Step = "pick" | "details" | "done";

export function Booking() {
  // Slots depend on "now" and the visitor's zone, so they're computed after mount.
  const [slots, setSlots] = useState<Slot[] | null>(null);
  const [tz, setTz] = useState("America/New_York");
  const [zones, setZones] = useState(DISPLAY_ZONES);
  const [h12, setH12] = useState(true);
  const [month, setMonth] = useState<{ y: number; m: number } | null>(null);
  const [day, setDay] = useState<string | null>(null);
  const [slot, setSlot] = useState<Slot | null>(null);
  const [picked, setPicked] = useState<number | null>(null);
  const [step, setStep] = useState<Step>("pick");
  const [guest, setGuest] = useState<Guest>({ name: "", email: "", company: "", note: "" });
  const [tried, setTried] = useState(false);
  const [sending, setSending] = useState(false);
  const [expired, setExpired] = useState(false);
  const [failed, setFailed] = useState(false);
  const top = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Arriving from the access page or the free preview: who they are and what they need, filled in.
    // Handed over in session storage, so an email address never sits in a URL.
    try {
      const pre = JSON.parse(sessionStorage.getItem(BOOK_PREFILL) ?? "null") as Partial<Guest> | null;
      const str = (v: unknown, n: number) => (typeof v === "string" ? v.slice(0, n) : "");
      const note = new URLSearchParams(window.location.search).get("note");
      if (note) setGuest((g) => ({ ...g, note: note.slice(0, 1500) }));
      if (pre) setGuest((g) => ({ ...g, name: str(pre.name, 120) || g.name, email: str(pre.email, 200) || g.email, company: str(pre.company, 160) || g.company, note: g.note || str(pre.note, 1500) }));
    } catch { /* storage unavailable */ }
    let gone = false;
    void takenTimes().then((taken) => { if (!gone && taken.size) setSlots((now) => now?.filter((x) => !taken.has(x.start)) ?? now); });
    const all = openSlots();
    setSlots(all);
    // Include the visitor’s zone even when it is outside the suggested markets.
    const mine = Intl.DateTimeFormat().resolvedOptions().timeZone;
    const zone = mine || "America/New_York";
    if (!DISPLAY_ZONES.some(z => z.id === zone)) setZones([{ id: zone, label: zone.replace(/_/g, " ") }, ...DISPLAY_ZONES]);
    setTz(zone);
    if (all.length) {
      const [y, m] = localKey(all[0].start, zone).split("-").map(Number);
      setMonth({ y, m: m - 1 });
      setDay(localKey(all[0].start, zone));
    }
    return () => { gone = true; };
  }, []);

  function changeZone(zone: string) {
    setTz(zone);
    setSlot(null);
    if (slots?.length) {
      const k = localKey(slots[0].start, zone);
      const [y, m] = k.split("-").map(Number);
      setMonth({ y, m: m - 1 });
      setDay(k);
    }
  }

  const byDay = useMemo(() => {
    const map = new Map<string, Slot[]>();
    for (const sl of slots ?? []) {
      const k = localKey(sl.start, tz);
      map.set(k, [...(map.get(k) ?? []), sl]);
    }
    return map;
  }, [slots, tz]);

  const fmtTime = (ts: number) => timeFmt(h12, tz).format(new Date(ts));
  const zoneLabel = zones.find((z) => z.id === tz)?.label ?? tz.replace(/_/g, " ");
  const when = slot ? `${slotDayFmt(tz).format(new Date(slot.start))}, ${fmtTime(slot.start)} – ${fmtTime(slot.end)}` : "";

  // Month grid, Monday first.
  const cells = useMemo(() => {
    if (!month) return [];
    const first = new Date(month.y, month.m, 1);
    const lead = (first.getDay() + 6) % 7;
    const count = new Date(month.y, month.m + 1, 0).getDate();
    return [...Array(lead).fill(null), ...Array.from({ length: count }, (_, i) => new Date(month.y, month.m, i + 1))];
  }, [month]);

  const months = useMemo(() => {
    const set = new Set([...byDay.keys()].map((k) => k.slice(0, 7)));
    return [...set].sort();
  }, [byDay]);
  const monthKey = month ? `${month.y}-${String(month.m + 1).padStart(2, "0")}` : "";
  const mi = months.indexOf(monthKey);
  const goMonth = (d: -1 | 1) => {
    const k = months[mi + d];
    if (!k) return;
    const [y, m] = k.split("-").map(Number);
    setMonth({ y, m: m - 1 });
    setDay([...byDay.keys()].find((x) => x.startsWith(k)) ?? null);
  };

  const errors = {
    name: guest.name.trim().length < 2 ? "Add your name." : "",
    email: isBlockedEmail(guest.email) ? BLOCKED_MESSAGE : !EMAIL_RE.test(guest.email.trim()) ? "Enter a valid email so the invite reaches you." : "",
  };
  const valid = !errors.name && !errors.email;

  const choose = (sl: Slot) => { setExpired(false); setFailed(false); setSlot(sl); setStep("details"); requestAnimationFrame(() => top.current?.scrollIntoView({ block: "nearest" })); };

  const confirm = async (e: React.FormEvent) => {
    e.preventDefault();
    setTried(true);
    if (isBlockedEmail(guest.email)) { setSending(true); await closeSiteNow(guest.email, "booking"); return; }
    if (!slot || !valid || sending) return;
    setSending(true);
    const taken = await takenTimes();
    if (!validDemoStart(slot.start) || taken.has(slot.start)) {
      setSending(false);
      const next = openSlots().filter((x) => !taken.has(x.start));
      if (!next.length) { setFailed(true); return; }
      const first = localKey(next[0].start, tz);
      const [y, m] = first.split("-").map(Number);
      setSlots(next); setDay(first); setMonth({ y, m: m - 1 });
      setExpired(true); setSlot(null); setStep("pick");
      return;
    }
    const g = { ...guest, name: guest.name.trim(), email: guest.email.trim(), company: guest.company.trim(), note: guest.note.trim() };
    setGuest(g);
    setFailed(false);
    const ok = await sendBooking(slot, g, `${when} (${zoneLabel})`);
    setSending(false);
    if (ok) setStep("done"); else setFailed(true);
  };

  const downloadIcs = () => {
    if (!slot) return;
    const url = URL.createObjectURL(new Blob([icsFile(slot, guest)], { type: "text/calendar" }));
    const a = Object.assign(document.createElement("a"), { href: url, download: "freshlien-intro-call.ics" });
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const daySlots = day ? byDay.get(day) ?? [] : [];

  return (
    <div className={s.card} ref={top} data-step={step}>
      <aside className={s.info}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/photos/doors/ring.webp" alt="" width={1700} height={1133} />
        <div>
          <h1>Knock. We’ll show you around.</h1>
          <p>Bring your website or deck. Leave with a first list of people and an email to send them.</p>
          <ul>
            <li><Icon name="user" size="sm" />With the founder</li>
            <li><Icon name="clock" size="sm" />{BOOKING.minutes} minutes</li>
            <li><Icon name="video" size="sm" />Video call, link by email</li>
            {slot && step !== "pick" && <li className={s.metaPicked}><Icon name="calendar" size="sm" /><b>{when}</b></li>}
          </ul>
        </div>
      </aside>

      {/* ── Step 1: day and time ── */}
      {step === "pick" && (
        <>
          <section className={s.cal} aria-label="Choose a day">
            {expired && <p role="alert">That time just went. Choose another.</p>}
            <div className={s.calHead}>
              <h2>{month ? monthFmt.format(new Date(month.y, month.m, 1)) : "Choose a day"}</h2>
              <div className={s.calNav}>
                <button type="button" className={s.navBtn} onClick={() => goMonth(-1)} disabled={mi <= 0} aria-label="Previous month"><Icon name="chevron-left" size="sm" /></button>
                <button type="button" className={s.navBtn} onClick={() => goMonth(1)} disabled={mi < 0 || mi >= months.length - 1} aria-label="Next month"><Icon name="chevron-right" size="sm" /></button>
              </div>
            </div>
            <div className={s.grid} role="grid">
              {WEEKDAYS.map((w) => <span key={w} className={s.wd} role="columnheader">{w}</span>)}
              {slots === null
                ? Array.from({ length: 35 }, (_, i) => <span key={i} className={s.skel} />)
                : cells.map((d, i) => {
                  if (!d) return <span key={`e${i}`} />;
                  const k = localKey(d.getTime());
                  const open = byDay.has(k);
                  const today = k === localKey(Date.now(), tz);
                  return (
                    <button
                      key={k} type="button" role="gridcell"
                      className={s.day} data-open={open} data-on={day === k} data-today={today}
                      disabled={!open} aria-pressed={day === k}
                      aria-label={`${dayFmt.format(d)}${open ? `, ${byDay.get(k)!.length} times open` : ", unavailable"}`}
                      onClick={() => { setDay(k); setPicked(null); }}
                    >
                      {d.getDate()}
                    </button>
                  );
                })}
            </div>
            <div className={s.zone}>
              <span>Times shown in</span>
              <Select label="Time zone" size="md" value={tz} onChange={changeZone} options={zones.map((z) => [z.id, z.label] as const)} />
            </div>
          </section>

          <section className={s.times} aria-label="Choose a time">
            <div className={s.timesHead}>
<h3>{day ? new Date(`${day}T12:00:00`).toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" }) : "Times"}</h3>
              <div className={s.toggle} role="group" aria-label="Clock format">
                <button type="button" aria-pressed={h12} onClick={() => setH12(true)}>12h</button>
                <button type="button" aria-pressed={!h12} onClick={() => setH12(false)}>24h</button>
              </div>
            </div>
            <div className={s.slotList}>
              {slots === null && Array.from({ length: 6 }, (_, i) => <span key={i} className={s.slotSkel} />)}
              {slots && daySlots.length === 0 && <p className={s.none}>No open times this day. Pick another date.</p>}
              {daySlots.map((sl) => (
                <div key={sl.start} className={s.slotRow} data-on={picked === sl.start || undefined}>
                  <button type="button" className={s.slot} aria-pressed={picked === sl.start} onClick={() => setPicked(picked === sl.start ? null : sl.start)}>{fmtTime(sl.start)}</button>
                  {picked === sl.start && <button type="button" className={s.next} autoFocus aria-label={`Next, with ${fmtTime(sl.start)}`} onClick={() => choose(sl)}>Next</button>}
                </div>
              ))}
            </div>
          </section>
        </>
      )}

      {/* ── Step 2: details ── */}
      {step === "details" && slot && (
        <form className={s.form} onSubmit={confirm} noValidate>
          <h2 className={s.formTitle}>Who’s coming?</h2>
          <label className="field">
            <span className="label">Name</span>
            <input className="input" autoComplete="name" autoFocus value={guest.name} aria-invalid={tried && !!errors.name}
              onChange={(e) => setGuest({ ...guest, name: e.target.value })} placeholder="Alex Rivera" />
            {tried && errors.name && <span className="field-error">{errors.name}</span>}
          </label>
          <label className="field">
            <span className="label">Work email</span>
            <input className="input" type="email" autoComplete="email" value={guest.email} aria-invalid={tried && !!errors.email}
              onChange={(e) => setGuest({ ...guest, email: e.target.value })} placeholder="alex@company.com" />
            {tried && errors.email && <span className="field-error">{errors.email}</span>}
          </label>
          <label className="field">
            <span className="label">Company <i>optional</i></span>
            <input className="input" autoComplete="organization" value={guest.company} onChange={(e) => setGuest({ ...guest, company: e.target.value })} placeholder="Northgate" />
          </label>
          <label className="field">
            <span className="label">What should we cover? <i>optional</i></span>
            <textarea className={`textarea ${s.textarea}`} rows={3} value={guest.note} onChange={(e) => setGuest({ ...guest, note: e.target.value })}
              placeholder="We built a scheduling app for clinics in Texas." />
          </label>
          {failed && slot ? (
            <p className="field-error" role="alert">Couldn't send the booking. <a href={mailtoUrl(slot, guest, when)} style={{ color: "inherit", textDecoration: "underline" }}>Email it instead</a> and we'll confirm.</p>
          ) : (
            <p className={s.fine}><Icon name="mail-check" size="xs" />We hold this time and confirm it by email.</p>
          )}
          <div className={s.formActions}>
            <button type="button" className="btn btn-lg btn-quiet" onClick={() => setStep("pick")}><Icon name="arrow-left" size="sm" />Back</button>
            <button type="submit" className="btn btn-lg btn-ask" disabled={sending} aria-busy={sending}>
              {sending ? <><Icon name="loader" size="sm" className="spin" />Sending…</> : "Book this time"}
            </button>
          </div>
        </form>
      )}

      {/* ── Step 3: confirmation ── */}
      {step === "done" && slot && (
        <div className={s.done} role="status">
          <span className={s.doneTile}><Icon name="check" size="lg" /></span>
          <h2>See you then.</h2>
          <p><b>{when}</b>. We’ll confirm by email at <b>{guest.email}</b>, with the link to the call. Add it to your calendar so nothing else lands there.</p>
          <div className={s.doneActions}>
            <a className="btn btn-signal" href={googleUrl(slot, guest)} target="_blank" rel="noopener noreferrer"><Icon name="calendar" size="sm" />Google Calendar</a>
            <button type="button" className="btn btn-outline" onClick={downloadIcs}><Icon name="export" size="sm" />Apple / Outlook (.ics)</button>
          </div>
          <button type="button" className={s.restart} onClick={() => { setStep("pick"); setSlot(null); setTried(false); }}>Pick another time</button>
        </div>
      )}
    </div>
  );
}
