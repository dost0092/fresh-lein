import { WatchButton } from "@/components/Walkthrough";
import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { PricingDial } from "@/components/marketing/PricingDial";
import { Faq } from "@/components/marketing/Faq";
import s from "@/components/marketing/marketing.module.css";

export const metadata: Metadata = pageMeta({ title: "Pricing", description: "Every account starts with a 30-minute setup call and 100 free emails. Then pick any volume from 5 to 25,000 emails a month and pay for what you send.", path: "/pricing" });

export default function PricingPage() {
  return (
    <>
      <section className={s.solHero}>
        <div className="dots dots-fade" style={{ position: "absolute", inset: 0, zIndex: -1 }} />
        <div className="container">
          <div className={s.head}>
            <span className="eyebrow-brand">Pricing</span>
            <h1 className="h-display">Start with a call.<br /><span className="serif">Pay per email.</span></h1>
            <p className="lead" style={{ maxWidth: 560 }}>Every account is set up with you on a 30-minute call, and your first 100 emails are free. After that it's $0.08 an email, with finding, writing, follow-ups and replies included.</p>
            <WatchButton />
          </div>
          <PricingDial />
        </div>
      </section>
      <section className={s.section}>
        <div className="container"><Faq /></div>
      </section>
    </>
  );
}
