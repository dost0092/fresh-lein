import type { Metadata } from "next";
import Link from "next/link";
import { ArrowIcon } from "@/components/ArrowIcon";
import { Hero } from "@/components/marketing/landing/Hero";
import { LogoStrip } from "@/components/marketing/landing/LogoStrip";
import { Capabilities } from "@/components/marketing/landing/Capabilities";
import { Showcase } from "@/components/marketing/landing/Showcase";
import { DealRoomIntro } from "@/components/marketing/landing/DealRoomIntro";
import { Events } from "@/components/marketing/landing/Events";
import { Frustrations } from "@/components/marketing/landing/Frustrations";
import { Testimonials } from "@/components/marketing/landing/Testimonials";
import { pageMeta } from "@/lib/seo";
import s from "@/components/marketing/landing/landing.module.css";

export const metadata: Metadata = pageMeta({ path: "/" });

export default function Home() {
  return (
    <>
      <Hero />
      <LogoStrip />
      <Capabilities />
      <Showcase />
      <DealRoomIntro />
      <Events />
      <Frustrations />
      <Testimonials />

      <section className={`container ${s.final}`} data-reveal>
        <h2 className="h-section">Find your first <em>yes</em> today.</h2>
        <p className={s.grey}>Your first campaign is free: 100 people found, the best 5 emailed. Nothing sends until you approve.</p>
        <Link href="/signup" className="btn btn-signal btn-lg">Start free <ArrowIcon size={11} /></Link>
      </section>
    </>
  );
}
