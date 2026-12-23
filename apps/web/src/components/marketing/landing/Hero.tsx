import { FREE_EMAILS } from "@/lib/plans";
import { HeroStage } from "./HeroStage";
import { LogoMarquee } from "./LogoMarquee";
import { WebsiteStart } from "./WebsiteStart";
import s from "./hero.module.css";

/** The logo is a paper plane, so the first screen is its sky. Each plane is folded from an example email. */
export function Hero() {
  return (
    <>
      <section className={s.hero}>
        {/* eslint-disable @next/next/no-img-element */}
        <div className={s.sky}><img src="/hero/sky.webp" alt="" width={2560} height={1440} fetchPriority="high" /></div>
        <div className={s.planes} aria-hidden="true">
          <img src="/hero/plane-1.webp" alt="" width={900} height={455} />
          <img src="/hero/plane-3.webp" alt="" width={640} height={424} />
          <img src="/hero/plane-2.webp" alt="" width={560} height={228} />
          <img src="/hero/plane-4.webp" alt="" width={420} height={212} />
        </div>
        {/* eslint-enable @next/next/no-img-element */}
        <div className="container">
          <div className={s.copy}>
            <h1 className="h-display">Find new customers <span>from your website</span></h1>
            <p className="lead">FreshLien finds companies that need your product and writes each buyer a personal email. You approve, and Autopilot sends and follows up. Your first {FREE_EMAILS} emails are free, with no card.</p>
            <WebsiteStart />
          </div>
          <HeroStage />
        </div>
      </section>
      <LogoMarquee />
    </>
  );
}
