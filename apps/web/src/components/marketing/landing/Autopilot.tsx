import { OutreachIcon } from "./OutreachIcon";
import { SectionHead } from "./SectionHead";
import { ProductTour } from "./ProductTour";
import s from "./autopilot.module.css";

const features = [
  {
    icon: "research", title: "Find the right people",
    text: "FreshLien checks past investments and recent deals to find people who fit your brief.",
  },
  {
    icon: "mail", title: "Follow up automatically",
    text: "Approve the emails and schedule. FreshLien stops following up as soon as someone replies.",
  },
  {
    icon: "replies", title: "See who’s interested",
    text: "See who wants a call, who has a question and who passed. Review each suggested reply.",
  },
];

export function Autopilot() {
  return (
    <section id="autopilot" className={s.section}>
      <div className="container">
        <SectionHead
          center
          eyebrow="Autopilot"
          title="From pitch deck to investor call"
          sub="Start with your deck or a short brief. You decide who to contact and what to send."
        />
        <div className={s.features} data-reveal-group>
          {features.map(({ icon, title, text }, i) => (
            <article key={icon} style={{ "--i": i } as React.CSSProperties}>
              <OutreachIcon name={icon} />
              <div>
                <h3>{title}</h3>
                <p>{text}</p>
              </div>
            </article>
          ))}
        </div>
        <ProductTour />
      </div>
    </section>
  );
}
