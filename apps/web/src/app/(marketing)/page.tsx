import { Stories } from "@/components/marketing/landing/Stories";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowIcon } from "@/components/ArrowIcon";
import { Hero } from "@/components/marketing/landing/Hero";
import { LogoStrip } from "@/components/marketing/landing/LogoStrip";
import { Autopilot } from "@/components/marketing/landing/Autopilot";
import { HowItWorks } from "@/components/marketing/landing/HowItWorks";
import { Showcase } from "@/components/marketing/landing/Showcase";
import { Network } from "@/components/marketing/landing/Network";
import { PhotoBanner } from "@/components/marketing/landing/PhotoBanner";
import { FreeDeck } from "@/components/marketing/landing/FreeDeck";
import { TryIt } from "@/components/marketing/landing/TryIt";
import { DealRoomIntro } from "@/components/marketing/landing/DealRoomIntro";
import { Frustrations } from "@/components/marketing/landing/Frustrations";
import { Events } from "@/components/marketing/landing/Events";
import { Testimonials } from "@/components/marketing/landing/Testimonials";
import { Faq } from "@/components/marketing/Faq";
import { pageMeta } from "@/lib/seo";
import s from "@/components/marketing/landing/landing.module.css";

export const metadata: Metadata = pageMeta({ path: "/" });

export default function Home() {
  return (
    <>
      <Hero />
      <LogoStrip />
      <Autopilot />
      <HowItWorks />
      <Network />
      <TryIt />
      <FreeDeck />
      <DealRoomIntro />
      <Frustrations />
      <Stories />
      <PhotoBanner />
      <Showcase />
      <Events />
      <Testimonials />

      <section className={`${s.section} ${s.band}`}>
        <div className="container"><Faq /></div>
      </section>

      <section className={s.final}>
        <div className="container">
          <div className={s.finalCard} data-reveal>
            <div className={s.finalCopy}>
              <h2 className="h-section">Start with a call.</h2>
              <p>Thirty minutes: we agree who you’ll reach and read the first emails together. Your first 100 are free. Then it finds the people, writes to each one and follows up on its own.</p>
            </div>
            <div className={s.finalActions}>
              <Link href="/book" className={`btn ${s.btnInvert} ${s.ctaBtn}`}>Book a 30-minute call <ArrowIcon size={11} /></Link>
              <Link href="#try" className={`btn ${s.btnOnDark} ${s.ctaBtn}`}>Try it on your deck</Link>
            </div>
            <img className={s.finalShot} src="/product/campaigns.webp" alt="" width={2400} height={1300} loading="lazy" decoding="async" />
          </div>
        </div>
      </section>
    </>
  );
}
