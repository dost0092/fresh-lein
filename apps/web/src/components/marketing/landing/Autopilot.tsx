import { OutreachIcon } from "./OutreachIcon";
import { SectionHead } from "./SectionHead";
import { ProductTour } from "./ProductTour";
import s from "./autopilot.module.css";

const features = [
  {
    icon: "research", title: "We find the people",
    text: "Companies that fit, and the person who decides.",
  },
  {
    icon: "mail", title: "We email and follow up",
    text: "You approve once. A reply stops the follow-ups.",
  },
  {
    icon: "replies", title: "You talk to the yeses",
    text: "They come first, with an answer drafted.",
  },
];

export function Autopilot() {
  return (
    <section id="autopilot" className={s.section}>
      <div className="container">
        <SectionHead
          title="Here’s how it goes"
          sub="A founder sells an interview tool to recruiters. Sample data."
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
