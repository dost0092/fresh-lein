import { Icon } from "@/components/Icon";
import { tutorials } from "@/components/tutorials";
import { SectionHead } from "./SectionHead";
import { WalkthroughPlayer, WatchButton } from "@/components/Walkthrough";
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
          title="See a campaign from brief to reply"
          sub="Watch a voice agency approach a dental practice in 28 seconds. The feature tutorials below use earlier sample campaigns."
        />
        <div className={s.howPlayer} data-reveal>
          <WalkthroughPlayer />
        </div>
        <div id="tutorials" className={s.tutorials}>
          {tutorials.map((video) => (
            <WatchButton key={video.path} tutorial={video} className={s.lesson}>
              <Icon name="play" />
              <span><b>{video.title}</b>{video.length}</span>
              <small>{video.description}</small>
            </WatchButton>
          ))}
        </div>
      </div>
    </section>
  );
}
