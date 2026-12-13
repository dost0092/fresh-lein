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
          center
          eyebrow="How it works"
          title={<>See a campaign <em>from brief to reply.</em></>}
          sub="Follow a sample campaign in FreshLien. Watch the full walkthrough in under three minutes or jump to any step."
        />
        <div className={s.howPlayer} data-reveal>
          <WalkthroughPlayer />
        </div>
      </div>
    </section>
  );
}
