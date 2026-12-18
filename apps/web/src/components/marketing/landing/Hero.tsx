import { CalendarCheck, Gift, Globe2, Mail, ShieldCheck, Target, Users } from "lucide-react";
import { FREE_EMAILS } from "@/lib/plans";
import { WebsiteStart } from "./WebsiteStart";
import s from "./hero.module.css";

// What the agent does after you enter a website, as one quiet line under the box.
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
      {/* The paper plane flies the dashed route on a loop, drawing a soft trail behind it, rests at
          the end, fades and starts again. With reduced motion only the still plane shows. */}
      <svg className={s.flight} aria-hidden="true" viewBox="0 0 1440 540" fill="none">
        <path id="fl-route" d="M-30 320C255 325 254 100 128 152S159 409 404 451C631 490 1118 510 1262 345C1395 192 1148 210 1193 293C1231 362 1377 218 1361 116" stroke="#8ba8d7" strokeWidth="1.6" strokeDasharray="5 8" />
        <path className={s.trail} d="M-30 320C255 325 254 100 128 152S159 409 404 451C631 490 1118 510 1262 345C1395 192 1148 210 1193 293C1231 362 1377 218 1361 116" pathLength={1} stroke="#5f86d8" strokeWidth="2" strokeLinecap="round" strokeDasharray="1 1" strokeDashoffset="1" opacity="0">
          <animate attributeName="stroke-dashoffset" values="1;0;0" keyTimes="0;.84;1" calcMode="spline" keySplines=".42 0 .3 1;0 0 1 1" dur="15s" repeatCount="indefinite" />
          <animate attributeName="opacity" values="0;.5;.5;0" keyTimes="0;.04;.9;1" dur="15s" repeatCount="indefinite" />
        </path>
        <g className={s.plane} opacity="0">
          <animateMotion dur="15s" repeatCount="indefinite" rotate="auto" keyPoints="0;1;1" keyTimes="0;.84;1" calcMode="spline" keySplines=".42 0 .3 1;0 0 1 1">
            <mpath href="#fl-route" />
          </animateMotion>
          <animate attributeName="opacity" values="0;1;1;0" keyTimes="0;.03;.93;1" dur="15s" repeatCount="indefinite" />
          <image href="/freshlien-plane.svg" x="-52" y="-31" width="104" height="62" transform="rotate(21.5)" />
        </g>
        <image className={s.planeStill} href="/freshlien-plane.svg" x="1298" y="56" width="122" height="76" transform="rotate(-27 1359 94)" />
      </svg>
      <div className={`container ${s.copy}`}>
        <p className={s.badge}><b>New</b> The AI agent that finds your first customers</p>
        <h1>Your startup’s first customers. <span>On us, for free.</span></h1>
        <ul className={s.perks}>
          <li><Gift size={15} aria-hidden="true" />First {FREE_EMAILS} emails free</li>
          <li><ShieldCheck size={15} aria-hidden="true" />No sales team or email setup</li>
        </ul>
        <WebsiteStart />
        <ol className={s.flow} aria-label="What happens after you enter your website">
          {FLOW.map(({ icon: Icon, label }) => (
            <li key={label}><Icon size={15} aria-hidden="true" />{label}</li>
          ))}
        </ol>
      </div>
    </section>
  );
}
