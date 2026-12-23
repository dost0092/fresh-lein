import type { Metadata } from "next";
import Link from "next/link";
import { ArrowIcon } from "@/components/ArrowIcon";
import { Hero } from "@/components/marketing/landing/Hero";
import { Autopilot } from "@/components/marketing/landing/Autopilot";
import { HowItWorks } from "@/components/marketing/landing/HowItWorks";
import { Showcase } from "@/components/marketing/landing/Showcase";
import { Network } from "@/components/marketing/landing/Network";
import { TryIt } from "@/components/marketing/landing/TryIt";
import { DealRoomIntro } from "@/components/marketing/landing/DealRoomIntro";
import { Frustrations } from "@/components/marketing/landing/Frustrations";
import { Events } from "@/components/marketing/landing/Events";
import { Testimonials } from "@/components/marketing/landing/Testimonials";
import { Faq } from "@/components/marketing/Faq";
import { FREE_EMAILS } from "@/lib/plans";
import { pageMeta } from "@/lib/seo";
import s from "@/components/marketing/landing/landing.module.css";

export const metadata: Metadata = pageMeta({ path: "/" });

export default function Home() {
  return (
    <div className={s.home}>
      <Hero />
      <Autopilot />
      <Showcase />
      <DealRoomIntro />
      <Frustrations />
      <HowItWorks />
      <Network />
      <TryIt />
      <Events />
      <Testimonials />

      <section className={`${s.section} ${s.band}`}>
        <div className="container"><Faq /></div>
      </section>

      <section className={s.final}>
        <div className="container">
          <div className={s.finalCard} data-reveal>
            <div className={s.finalCopy}>
              <h2 className="h-section">Start your first campaign</h2>
              <p>Your first {FREE_EMAILS} emails are free. Review the buyer list and email drafts before you launch.</p>
            </div>
            <div className={s.finalActions}>
              <Link href="/signup" className={`btn ${s.btnInvert} ${s.ctaBtn}`}>Start free <ArrowIcon size={11} /></Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
