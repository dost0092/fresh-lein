import Link from "next/link";
import { ArrowRight, CirclePlay, Play } from "lucide-react";
import { WALKTHROUGH as film } from "@/components/film";
import { WatchButton } from "@/components/Walkthrough";
import { backers } from "@/lib/proof";

import s from "./hero.module.css";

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
            <h1>Book demos for <br />your AI <span>receptionist.</span></h1>
            <p>Tell us who your voice agency serves. FreshLien finds decision-makers, writes personal emails and follows up after you approve. You handle the demos.</p>
            <div className={s.actions}>
              <Link href="/demo" className="btn btn-primary">Book a demo <ArrowRight size={16} /></Link>
              <WatchButton className={s.watch}><CirclePlay size={20} strokeWidth={1.7} />Watch the film</WatchButton>
            </div>
          </div>
          <WatchButton className={s.film}>
            <img src={film.poster} alt="" width={1600} height={900} fetchPriority="high" />
            <span className={s.play}>
              <Play size={16} fill="currentColor" aria-hidden="true" />
              <span>Play<span className={s.filmName}> Inside Autopilot</span></span>
              <span className={s.duration}>{film.length}</span>
            </span>
          </WatchButton>
        </div>
      </section>

    </>
  );
}
