import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { Booking } from "@/components/marketing/Booking";
import s from "@/components/marketing/marketing.module.css";

export const metadata: Metadata = pageMeta({
  title: "Book a call",
  description: "Book a 30-minute intro call with the founder of FreshLien: who you need to reach, how the agent works, and what it costs at your volume.",
  path: "/book",
});

export default function BookPage() {
  return (
    <section className={s.solHero}>
      <div className="dots dots-fade" style={{ position: "absolute", inset: 0, zIndex: -1 }} />
      <div className="container">
        <div className={s.head}>
          <span className="eyebrow-brand">Book a call</span>
          <h1 className="h-display">Thirty minutes.<br /><span className="serif">Bring your list.</span></h1>
          <p className="lead" style={{ maxWidth: 560 }}>Pick a time that works for you. Times are shown in US Eastern; switch the time zone on the left.</p>
        </div>
        <Booking />
      </div>
    </section>
  );
}
