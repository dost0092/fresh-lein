import { CalendarCheck, Gift, Globe2, Mail, ShieldCheck, Target, Users } from "lucide-react";
import { FREE_EMAILS } from "@/lib/plans";
import { WebsiteStart } from "./WebsiteStart";
import s from "./hero.module.css";

// What the agent does after you enter a website. Each step lights up in turn, then the cycle repeats.
const FLOW = [
  { icon: Globe2, label: "Reads your site" },
  { icon: Target, label: "Picks who buys" },
  { icon: Users, label: "Finds decision makers" },
  { icon: Mail, label: "Writes each email" },
  { icon: CalendarCheck, label: "You get the replies" },
];

export function Hero() {
  return (
    <section className={s.hero}>
      <svg className={s.flight} aria-hidden="true" viewBox="0 0 1440 540" fill="none">
        <path d="M-30 320C255 325 254 100 128 152S159 409 404 451C631 490 1118 510 1262 345C1395 192 1148 210 1193 293C1231 362 1377 218 1361 116" stroke="#8ba8d7" strokeWidth="1.6" strokeDasharray="5 8" />
        <image href="/freshlien-plane.svg" x="1298" y="56" width="122" height="76" transform="rotate(-27 1359 94)" />
      </svg>
      <div className={`container ${s.copy}`}>
        <p className={s.badge}><b>New</b> The AI agent that finds your first customers</p>
        <h1>Your startup’s first customers. <span>On us. <i>For free.</i></span></h1>
        <ul className={s.perks}>
          <li><Gift size={15} aria-hidden="true" />First {FREE_EMAILS} emails free</li>
          <li><ShieldCheck size={15} aria-hidden="true" />No sales team or email setup</li>
        </ul>
        <WebsiteStart />
        <p className={s.what}>Our AI agent reads your website, picks who buys, finds the decision makers, writes each email and follows up. You approve once. We send.</p>
        <ol className={s.flow} aria-label="What happens after you enter your website">
          {FLOW.map(({ icon: Icon, label }, i) => (
            <li key={label} style={{ "--i": i } as React.CSSProperties}><span><Icon size={17} aria-hidden="true" /></span>{label}</li>
          ))}
        </ol>
      </div>
    </section>
  );
}
