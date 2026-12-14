import { WatchButton } from "@/components/Walkthrough";
import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { PricingDial } from "@/components/marketing/PricingDial";
import { Faq } from "@/components/marketing/Faq";
import s from "@/components/marketing/marketing.module.css";

export const metadata: Metadata = pageMeta({ title: "Pricing", description: "Every account starts with a 30-minute setup call and 100 free emails. Then pick any volume up to 20,000 emails a month and pay for what you send.", path: "/pricing" });

export default function PricingPage() {
  return (
    <>
      <section className={s.solHero}>
        <div className="dots dots-fade" style={{ position: "absolute", inset: 0, zIndex: -1 }} />
        <div className="container">
          <div className={`${s.head} ${s.headCenter}`}>
            <span className="eyebrow-brand">Pricing</span>
            <h1 className="h-display">Pay per <span className="serif">email.</span></h1>
            <p className="lead" style={{ maxWidth: 560 }}>Your first 100 emails are free after a 30-minute setup call. Then it’s $0.08 per email, including each follow-up.</p>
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
