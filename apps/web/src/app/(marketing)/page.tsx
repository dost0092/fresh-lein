import type { Metadata } from "next";
import Link from "next/link";
import { ArrowIcon } from "@/components/ArrowIcon";
import { Hero } from "@/components/marketing/landing/Hero";
import { LogoStrip } from "@/components/marketing/landing/LogoStrip";
import { Capabilities } from "@/components/marketing/landing/Capabilities";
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
      <Capabilities />
      <Network />
      <TryIt />
      <FreeDeck />
      <DealRoomIntro />
      <Frustrations />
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
              <h2 className="h-section">Your first campaign is free.</h2>
              <p>The agent finds 100 people who fit and emails the best 5 for real, so you see genuine replies before you pay. Nothing sends until you approve.</p>
            </div>
            <div className={s.finalActions}>
              <Link href="/signup" className={`btn ${s.btnInvert} ${s.ctaBtn}`}>Start free <ArrowIcon size={11} /></Link>
              <Link href="/book" className={`btn ${s.btnOnDark} ${s.ctaBtn}`}>Book a 30-minute call</Link>
            </div>
            <img className={s.finalShot} src="/product/campaigns.webp" alt="" width={2400} height={1300} loading="lazy" decoding="async" />
          </div>
        </div>
      </section>
    </>
  );
}
