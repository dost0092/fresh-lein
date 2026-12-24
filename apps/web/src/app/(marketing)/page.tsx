import type { Metadata } from "next";
import { Hero } from "@/components/marketing/landing/Hero";
import { Autopilot } from "@/components/marketing/landing/Autopilot";
import { Places } from "@/components/marketing/landing/Places";
import { Letterbox } from "@/components/marketing/landing/Letterbox";
import { DealRoomIntro } from "@/components/marketing/landing/DealRoomIntro";
import { Events } from "@/components/marketing/landing/Events";
import { Testimonials } from "@/components/marketing/landing/Testimonials";
import { Welcome } from "@/components/marketing/landing/Welcome";
import { LegacyHash } from "@/components/marketing/landing/LegacyHash";
import { Faq } from "@/components/marketing/Faq";
import { featuredSolutions } from "@/lib/site";
import { pageMeta } from "@/lib/seo";
import s from "@/components/marketing/landing/landing.module.css";

export const metadata: Metadata = pageMeta({ path: "/" });

const letters = [2, 3, 1].map(at => {
  const { recipient, subject, opening, ask } = featuredSolutions[at].email;
  return { to: recipient, subject, lines: [opening, ask] };
});

export default function Home() {
  return (
    <div className={s.home}>
      <LegacyHash />
      <Hero />
      <Autopilot />
      <Places />
      <Letterbox letters={letters} />
      <DealRoomIntro />
      <Events />
      <Testimonials />
      <section className={s.section}>
        <div className="container"><Faq /></div>
      </section>
      <Welcome />
    </div>
  );
}
