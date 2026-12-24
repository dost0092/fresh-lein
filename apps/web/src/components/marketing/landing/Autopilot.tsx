import { Journey } from "./Journey";
import s from "./journey.module.css";

export function Autopilot() {
  return (
    <section data-flush id="autopilot" className={s.section}>
      <div className="container">
        <h2 className="h-section">From your website to a booked call.</h2>
        <Journey />
      </div>
    </section>
  );
}
