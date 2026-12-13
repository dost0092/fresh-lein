import type { Metadata } from "next";
import Link from "next/link";
import { Demo } from "@/components/marketing/Demo";
import { pageMeta } from "@/lib/seo";
import m from "@/components/marketing/marketing.module.css";
import s from "@/components/marketing/demo.module.css";

export const metadata: Metadata = pageMeta({
  title: "Book a demo",
  description: "FreshLien is invite-only. Tell us who you need to reach and we'll set up your autopilot with you on a 30-minute call.",
  path: "/demo",
});

const STEPS = [
  { title: "Tell us who you need to reach", body: "Investors, buyers, partners or customers. Two minutes." },
  { title: "We set it up with you", body: "A 30-minute call: the list, the first emails, your daily pace." },
  { title: "Approve once, then it runs", body: "Your account opens with 100 free emails. Replies come to you." },
];

export default function DemoPage() {
  return (
    <section className={m.solHero}>
      <div className="dots dots-fade" style={{ position: "absolute", inset: 0, zIndex: -1 }} />
      <div className={`container ${s.layout}`}>
        <div className={s.copy}>
          <span className="eyebrow-brand">Book a demo</span>
          <h1 className="h-display">Your outreach,<br /><span className="serif">run for you.</span></h1>
          <p className="lead">FreshLien is invite-only. Every account starts with a short call, so the first emails that go out in your name are right.</p>
          <ol className={s.steps}>
            {STEPS.map((x) => <li key={x.title}><div><b>{x.title}</b><span>{x.body}</span></div></li>)}
          </ol>
          <p className={s.login}>Already a client? <Link href="/login" className="link">Log in</Link></p>
        </div>
        <Demo />
      </div>
    </section>
  );
}
