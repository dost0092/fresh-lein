import { FREE_EMAILS } from "@/lib/plans";
import { WebsiteStart } from "./WebsiteStart";
import s from "./hero.module.css";

export function Hero() {
  return (
    <section className={s.hero}>
      <svg className={s.flight} aria-hidden="true" viewBox="0 0 1440 540" fill="none">
        <path d="M-30 320C255 325 254 100 128 152S159 409 404 451C631 490 1118 510 1262 345C1395 192 1148 210 1193 293C1231 362 1377 218 1361 116" stroke="#8ba8d7" strokeWidth="1.6" strokeDasharray="5 8" />
        <image href="/freshlien-plane.svg" x="1298" y="56" width="122" height="76" transform="rotate(-27 1359 94)" />
      </svg>
      <div className={`container ${s.copy}`}>
        <h1>Find your first customers. <span>{FREE_EMAILS} emails on us.</span></h1>
        <p>Give us your website. FreshLien finds people who could use your product, writes to each one and follows up after you approve.</p>
        <WebsiteStart />
      </div>
    </section>
  );
}
