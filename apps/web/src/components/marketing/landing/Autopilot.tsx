import { SectionHead } from "./SectionHead";
import { ProductTour } from "./ProductTour";
import s from "./autopilot.module.css";

export function Autopilot() {
  return (
    <section id="autopilot" className={s.section}>
      <div className="container">
        <SectionHead
          title="From a website to a booked call"
          sub="Follow a sample campaign for Northstar, an interview tool for recruiters. Choose a step to see the workspace."
        />
        <ProductTour />
      </div>
    </section>
  );
}
