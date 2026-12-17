import Link from "next/link";
import { ArrowRight, CirclePlay, Play } from "lucide-react";
import { WatchButton } from "@/components/Walkthrough";
import type { Tutorial } from "@/components/tutorials";
import { backers } from "@/lib/proof";
import { ReachMarquee } from "./ReachMarquee";
import s from "./hero.module.css";

const film: Tutorial = {
  title: "Inside Autopilot",
  description: "From one brief to a booked call",
  src: "/video/inside-autopilot.mp4",
  poster: "/video/inside-autopilot.webp",
  captions: "/video/inside-autopilot.vtt",
  length: "1:12",
  chapters: [
    { at: 0, title: "Who to reach", line: "Investors, buyers and customers" },
    { at: 14.5, title: "Build a campaign", line: "Review the shortlist and email" },
    { at: 28.5, title: "Mailbox warm-up", line: "Sending limits and exclusions" },
    { at: 44.5, title: "Investor replies", line: "Review a draft and share a deck" },
    { at: 56, title: "Track meetings", line: "Hot leads, pipeline and analytics" },
  ],
};

export function Hero() {
  return (
    <>
      <section className={s.hero}>
        <div className={`container ${s.layout}`}>
          <div className={s.copy}>
            {backers.length > 0 && (
              <div className={s.backers}>
                Backed by
                {backers.map((b) => <img key={b.name} src={b.src} alt={b.name} height={16} />)}
              </div>
            )}
            <h1>Raise capital with <br />cold outreach <span>on autopilot.</span></h1>
            <p>FreshLien finds investors and property buyers, writes personal emails and follows up for you. You approve every campaign before it starts.</p>
            <div className={s.actions}>
              <Link href="/demo" className="btn btn-primary">Book a demo <ArrowRight size={16} /></Link>
              <WatchButton tutorial={film} className={s.watch}><CirclePlay size={20} strokeWidth={1.7} />Watch the film</WatchButton>
            </div>
          </div>
          <WatchButton tutorial={film} className={s.film}>
            <img src={film.poster} alt="" width={1600} height={900} fetchPriority="high" />
            <span className={s.play}>
              <Play size={16} fill="currentColor" aria-hidden="true" />
              <span>Play<span className={s.filmName}> Inside Autopilot</span></span>
              <span className={s.duration}>{film.length}</span>
            </span>
          </WatchButton>
        </div>
      </section>
      <ReachMarquee />
    </>
  );
}
