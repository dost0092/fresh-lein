import Link from "next/link";
import { Booking } from "./Booking";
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
      <div className="container">
        <Booking />
        <div className={s.others}>
          {url && <a href={url === ownerSchedule ? shareUrl : url} target="_blank" rel="noopener noreferrer" className="link">Book with Google Calendar instead</a>}
          <details>
            <summary>No time that works? Write to us</summary>
            <Demo />
          </details>
          <span>Rather start on your own? <Link href="/signup" className="link">Create a free account</Link>.</span>
        </div>
      </div>
    </section>
  );
}
