import { FREE_EMAILS } from "@/lib/plans";
import { HeroStage } from "./HeroStage";
import { LogoMarquee } from "./LogoMarquee";
import { WebsiteStart } from "./WebsiteStart";
import s from "./hero.module.css";

/** Customers, investors and property buyers are all people you want a yes from. */
export function Hero() {
  return (
    <>
      <section className={s.hero}>
        <div className="container">
          <h1 className="h-display">Find your <span>next <em>yes.</em></span></h1>
          <div className={s.offer}>
            <p>FreshLien finds the customers, investors and property buyers who fit, writes to each one, and follows up. Nothing sends until you approve. {FREE_EMAILS} emails free, no card.</p>
            <div><WebsiteStart /></div>
          </div>
          <HeroStage />
        </div>
      </section>
      <LogoMarquee />
    </>
  );
}
