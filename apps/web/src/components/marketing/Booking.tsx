"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Icon } from "@/components/Icon";
import { LogoMark } from "@/components/Logo";
import { BOOKING, googleUrl, icsFile, localKey, mailtoUrl, openSlots, type Guest, type Slot } from "@/lib/booking";
import { EMAIL_RE } from "@/lib/validate";
import s from "./booking.module.css";

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const timeFmt = (h12: boolean) => new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit", hour12: h12 });
const dayFmt = new Intl.DateTimeFormat(undefined, { weekday: "long", month: "long", day: "numeric" });
const monthFmt = new Intl.DateTimeFormat(undefined, { month: "long", year: "numeric" });

type Step = "pick" | "details" | "done";

export function Booking() {
  // Slots depend on "now" and the visitor's zone, so they're computed after mount.
  const [slots, setSlots] = useState<Slot[] | null>(null);
  const [tz, setTz] = useState("");
  const [h12, setH12] = useState(true);
  const [month, setMonth] = useState<{ y: number; m: number } | null>(null);
  const [day, setDay] = useState<string | null>(null);
  const [slot, setSlot] = useState<Slot | null>(null);
  const [step, setStep] = useState<Step>("pick");
  const [guest, setGuest] = useState<Guest>({ name: "", email: "", company: "", note: "" });
  const [tried, setTried] = useState(false);
  const top = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const all = openSlots();
    setSlots(all);
    setTz(Intl.DateTimeFormat().resolvedOptions().timeZone);
    setH12(new Intl.DateTimeFormat(undefined, { hour: "numeric" }).resolvedOptions().hour12 ?? true);
    if (all.length) {
      const first = new Date(all[0].start);
      setMonth({ y: first.getFullYear(), m: first.getMonth() });
      setDay(localKey(all[0].start));
    }
  }, []);

  const byDay = useMemo(() => {
    const map = new Map<string, Slot[]>();
    for (const sl of slots ?? []) {
      const k = localKey(sl.start);
      map.set(k, [...(map.get(k) ?? []), sl]);
    }
    return map;
  }, [slots]);

  const fmtTime = (ts: number) => timeFmt(h12).format(new Date(ts));
  const when = slot ? `${dayFmt.format(new Date(slot.start))}, ${fmtTime(slot.start)} – ${fmtTime(slot.end)}` : "";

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
    email: !EMAIL_RE.test(guest.email.trim()) ? "Enter a valid email so the invite reaches you." : "",
  };
  const valid = !errors.name && !errors.email;

  const choose = (sl: Slot) => { setSlot(sl); setStep("details"); requestAnimationFrame(() => top.current?.scrollIntoView({ block: "nearest", behavior: "smooth" })); };

  const confirm = (e: React.FormEvent) => {
    e.preventDefault();
    setTried(true);
    if (!slot || !valid) return;
    const g = { ...guest, name: guest.name.trim(), email: guest.email.trim() };
    window.open(googleUrl(slot, g), "_blank", "noopener");
    setGuest(g);
    setStep("done");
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
      {/* ── Who and what ── */}
      <aside className={s.info}>
        <div className={s.host}>
          <span className={s.hostMark}><LogoMark size={22} /></span>
          <div><b>FreshLien</b><span>Founder</span></div>
        </div>
        <h2 className={s.title}>Intro call</h2>
        <p className={s.blurb}>Who you need to reach, how the agent runs your outreach, and what it costs at your volume.</p>
        <ul className={s.meta}>
          <li><Icon name="clock" size="sm" />{BOOKING.minutes} min</li>
          <li><Icon name="video" size="sm" />Video call</li>
          <li><Icon name="research" size="sm" />{tz ? tz.replace(/_/g, " ") : "Your time zone"}</li>
          {slot && step !== "pick" && <li className={s.metaPicked}><Icon name="calendar" size="sm" />{when}</li>}
        </ul>
      </aside>

      {/* ── Step 1: day and time ── */}
      {step === "pick" && (
        <>
          <section className={s.cal} aria-label="Choose a day">
            <div className={s.calHead}>
              <h3>{month ? monthFmt.format(new Date(month.y, month.m, 1)) : " "}</h3>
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
                  const today = k === localKey(Date.now());
                  return (
                    <button
                      key={k} type="button" role="gridcell"
                      className={s.day} data-open={open} data-on={day === k} data-today={today}
                      disabled={!open} aria-pressed={day === k}
                      aria-label={`${dayFmt.format(d)}${open ? `, ${byDay.get(k)!.length} times open` : ", unavailable"}`}
                      onClick={() => setDay(k)}
                    >
                      {d.getDate()}
                    </button>
                  );
                })}
            </div>
          </section>

          <section className={s.times} aria-label="Choose a time">
            <div className={s.timesHead}>
              <h3>{day ? dayFmt.format(new Date(`${day}T12:00:00`)).split(",")[0] : "Times"} <span>{day ? new Date(`${day}T12:00:00`).getDate() : ""}</span></h3>
              <div className={s.toggle} role="group" aria-label="Clock format">
                <button type="button" aria-pressed={h12} onClick={() => setH12(true)}>12h</button>
                <button type="button" aria-pressed={!h12} onClick={() => setH12(false)}>24h</button>
              </div>
            </div>
            <div className={s.slotList}>
              {slots === null && Array.from({ length: 6 }, (_, i) => <span key={i} className={s.slotSkel} />)}
              {slots && daySlots.length === 0 && <p className={s.none}>No open times this day. Pick another date.</p>}
              {daySlots.map((sl) => (
                <button key={sl.start} type="button" className={s.slot} onClick={() => choose(sl)}>
                  <span className={s.slotDot} />{fmtTime(sl.start)}
                </button>
              ))}
            </div>
          </section>
        </>
      )}

      {/* ── Step 2: details ── */}
      {step === "details" && slot && (
        <form className={s.form} onSubmit={confirm} noValidate>
          <h3 className={s.formTitle}>Your details</h3>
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
              placeholder="We're raising a seed round and want to reach 200 fintech angels." />
          </label>
          <p className={s.fine}><Icon name="calendar" size="xs" />Confirming opens Google Calendar with the invite ready. Save it and the founder gets the invite.</p>
          <div className={s.formActions}>
            <button type="button" className="btn btn-quiet" onClick={() => setStep("pick")}><Icon name="arrow-left" size="sm" />Back</button>
            <button type="submit" className="btn btn-signal">Confirm and send invite</button>
          </div>
        </form>
      )}

      {/* ── Step 3: confirmation ── */}
      {step === "done" && slot && (
        <div className={s.done} role="status">
          <span className={s.doneTile}><Icon name="check" size="lg" /></span>
          <h3>One step left.</h3>
          <p>Save the event in the Google Calendar tab we just opened. That sends the invite for <b>{when}</b>. Not on Google Calendar? Use one of these instead.</p>
          <div className={s.doneActions}>
            <a className="btn btn-signal" href={googleUrl(slot, guest)} target="_blank" rel="noopener noreferrer"><Icon name="calendar" size="sm" />Open Google Calendar</a>
            <button type="button" className="btn btn-outline" onClick={downloadIcs}><Icon name="export" size="sm" />Download .ics</button>
            <a className="btn btn-outline" href={mailtoUrl(slot, guest, when)}><Icon name="mail" size="sm" />Send by email</a>
          </div>
          <button type="button" className={s.restart} onClick={() => { setStep("pick"); setSlot(null); setTried(false); }}>Pick a different time</button>
        </div>
      )}
    </div>
  );
}
