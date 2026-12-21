import { CalendarCheck, Gift, Globe2, Mail, ShieldCheck, Target, Users } from "lucide-react";
import { FREE_EMAILS } from "@/lib/plans";
import { WebsiteStart } from "./WebsiteStart";
import s from "./hero.module.css";

// What the agent does after you enter a website, as one quiet line under the box.
const FLOW = [
  { icon: Globe2, label: "Reads your site" },
  { icon: Target, label: "Suggests buyers" },
  { icon: Users, label: "Finds contacts" },
  { icon: Mail, label: "Drafts emails" },
  { icon: CalendarCheck, label: "Routes replies" },
];

export function Hero() {
  return (
    <section className={s.hero}>
      {/* The paper plane flies the dashed route on a loop, drawing a soft trail behind it, rests at
          the end, fades and starts again. With reduced motion only the still plane shows. */}
      <svg className={s.flight} aria-hidden="true" viewBox="0 0 1440 540" fill="none">
        <path id="fl-route" d="M-40 320C235 315 207 127 94 170S146 454 425 490C675 522 1156 525 1291 345C1408 190 1190 175 1240 263C1284 341 1403 215 1361 116" stroke="#afc4e1" strokeWidth="1.6" strokeDasharray="5 8" />
        <path className={s.trail} d="M-40 320C235 315 207 127 94 170S146 454 425 490C675 522 1156 525 1291 345C1408 190 1190 175 1240 263C1284 341 1403 215 1361 116" pathLength={1} stroke="#5f86d8" strokeWidth="2" strokeLinecap="round" strokeDasharray="1 1" strokeDashoffset="1" opacity="0">
          <animate attributeName="stroke-dashoffset" values="1;0;0" keyTimes="0;.84;1" calcMode="spline" keySplines=".42 0 .3 1;0 0 1 1" dur="30s" begin="-4s" repeatCount="indefinite" />
          <animate attributeName="opacity" values="0;.28;.28;0" keyTimes="0;.04;.9;1" dur="30s" begin="-4s" repeatCount="indefinite" />
        </path>
        <g className={s.plane} opacity="0">
          <animateMotion dur="30s" begin="-4s" repeatCount="indefinite" rotate="auto" keyPoints="0;1;1" keyTimes="0;.84;1" calcMode="spline" keySplines=".42 0 .3 1;0 0 1 1">
            <mpath href="#fl-route" />
          </animateMotion>
          <animate attributeName="opacity" values="0;1;1;0" keyTimes="0;.03;.93;1" dur="30s" begin="-4s" repeatCount="indefinite" />
          <image href="/freshlien-plane.svg" x="-40" y="-24" width="80" height="48" transform="rotate(21.5)" />
        </g>
        <image className={s.planeStill} href="/freshlien-plane.svg" x="1298" y="56" width="122" height="76" transform="rotate(-27 1359 94)" />
      </svg>
      <div className={`container ${s.copy}`}>
        <h1>You built a product. <span>Let’s find your customers.</span></h1>
        <p className={s.promise}>Enter your website to see who to contact and what to say. Once you approve, Autopilot sends the emails and follows up.</p>
        <ul className={s.perks}>
          <li><Gift size={15} aria-hidden="true" />First {FREE_EMAILS} emails free</li>
          <li><ShieldCheck size={15} aria-hidden="true" />Nothing sent without approval</li>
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
