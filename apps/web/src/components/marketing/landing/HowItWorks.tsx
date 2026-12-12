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
          title={<>From one brief to a booked call, <em>in under three minutes.</em></>}
          sub="Watch the whole thing in the real app: the brief, the people it finds, the emails it writes, the replies and the call. Jump to any part."
        />
        <div className={s.howPlayer} data-reveal>
          <WalkthroughPlayer />
        </div>
      </div>
    </section>
  );
}
