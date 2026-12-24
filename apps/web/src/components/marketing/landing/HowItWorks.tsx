import { SectionHead } from "./SectionHead";
import { WalkthroughPlayer } from "@/components/Walkthrough";
import s from "./autopilot.module.css";

// The full walkthrough, where people come to learn how it works. It's a recording of the real app
// on sample data, and the cover says so.
export function HowItWorks() {
  return (
    <section id="how-it-works" className={s.section} data-tight>
      <div className="container">
        <SectionHead
          title="Now watch it in the real app."
          sub="28 seconds, recorded in FreshLien with sample contacts."
        />
        <div className={s.howPlayer} data-reveal>
          <WalkthroughPlayer />
        </div>
      </div>
    </section>
  );
}
