import Link from "next/link";
import { Booking } from "./Booking";
import { DemoHours } from "./DemoHours";
import { Demo } from "./Demo";
import s from "./demo.module.css";

// The public Google link redirects to this canonical URL for inline booking.
const shareUrl = "https://calendar.app.google/BHvCyuq3ZoaueNHP7";
const ownerSchedule = "https://calendar.google.com/calendar/appointments/schedules/AcZssZ1STx13fOZMqsXxq-SobHXvvg3QFbDKhSzEnd6UOg7YbyBvJrmNEiASX57wmVvnwy5nnIVl55ha";
function scheduleUrl(raw = process.env.GOOGLE_DEMO_SCHEDULE_URL ?? ownerSchedule) {
  if (!raw) return null;
  try {
    const url = new URL(raw);
    if (url.origin === "https://calendar.app.google" && /^\/[\w-]+\/?$/.test(url.pathname)) return url.origin + url.pathname;
    if (url.origin !== "https://calendar.google.com" || !/^\/calendar\/(?:u\/\d+\/)?appointments\/schedules\/[\w-]+\/?$/.test(url.pathname)) return null;
    return url.origin + url.pathname;
  } catch { return null; }
}

export function DemoCalendar() {
  const url = scheduleUrl();
  return (
    <section className={s.booking}>
      <header className={s.knock}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/photos/doors/ring.webp" alt="" width={1700} height={1133} />
        <div className="container">
          <div>
            <h1>Knock. We’ll show you around.</h1>
            <p>30 minutes with the founder. Bring your website or pitch deck, and leave with a first list of people and an email to send them.</p>
            <DemoHours />
          </div>
        </div>
      </header>
      <div className="container">
        <div id="schedule" className={s.scheduleAnchor}>
          {url ? <>
            {url.startsWith("https://calendar.google.com/") && <iframe className={s.schedule} src={url + "?gv=true"} title="Book a FreshLien demo in Google Calendar" />}
            <div className={s.actions}><a href={url === ownerSchedule ? shareUrl : url} target="_blank" rel="noopener noreferrer" className="btn btn-ghost">Open the calendar in a new tab</a></div>
          </> : <Booking />}
        </div>
        <details className={s.request}>
          <summary>Can’t find a time? Request a demo by email</summary>
          <Demo />
        </details>
        <p className={s.login}>Rather start on your own? <Link href="/signup" className="link">Create a free account</Link> or <Link href="/login" className="link">log in</Link>.</p>
      </div>
    </section>
  );
}
