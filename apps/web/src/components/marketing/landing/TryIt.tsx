import { DropZone } from "@/components/canvas/DropZone";
import s from "./landing.module.css";

/** A dark banner with the real intake card: drop a deck or a link and watch the first board build, no account needed. */
export function TryIt() {
  return (
    <section id="try" className={s.tryBand}>
      <div className={`container ${s.tryGrid}`}>
        <div className={s.tryCopy} data-reveal>
          <p className={s.tryEyebrow}>No sign-up</p>
          <h2 className="h-section">Try it on your own deck.</h2>
          <p>
            Drop a pitch deck, a listing or your website. The agent reads it, works out who should hear about it
            and builds your first board in about a minute. Nothing is sent.
          </p>
          <ul className={s.tryFacts}>
            <li><b>PDF, PowerPoint, Word</b><span>or just a link</span></li>
            <li><b>About a minute</b><span>to your first board</span></li>
            <li><b>Nothing sends</b><span>until you approve</span></li>
          </ul>
        </div>
        <div className={s.tryCard} id="start"><DropZone hero /></div>
      </div>
    </section>
  );
}
