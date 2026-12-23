import type { Metadata } from "next";
import { Hero } from "@/components/marketing/landing/Hero";
import { WebsiteStart } from "@/components/marketing/landing/WebsiteStart";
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

      <section className={s.section}>
        <div className="container"><Faq /></div>
      </section>

      <section className={s.final}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className={s.finalPhoto} src="/photos/owner.webp" alt="" width={1600} height={1067} loading="lazy" />
        <div className="container">
          <div className={s.finalGrid} data-reveal>
            <h2>See who you should meet.</h2>
            <div>
              <p>Your first {FREE_EMAILS} emails are free. You check the list of people and every draft before anything sends.</p>
              <WebsiteStart />
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
