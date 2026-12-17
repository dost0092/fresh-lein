import { OutreachIcon } from "./OutreachIcon";
import { SectionHead } from "./SectionHead";
import { ProductTour } from "./ProductTour";
import s from "./autopilot.module.css";

const features = [
  {
    icon: "research", title: "Find the right people",
    text: "Choose a location, business type and the people who manage incoming calls.",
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
          title="From a short brief to a voice demo"
          sub="Follow a sample campaign for an agency selling AI receptionists to dental practices."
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
