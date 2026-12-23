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
            <p>FreshLien searches <b>105M+ companies</b> and <b>80M+ decision makers</b> for the customers, investors and property buyers who fit. It writes to each one and follows up. Nothing sends until you approve.</p>
            <div><WebsiteStart /></div>
          </div>
        </div>
        <HeroStage />
      </section>
      <LogoMarquee />
    </>
  );
}
