"use client";

import { useState } from "react";
import { Pause, Play } from "lucide-react";
import { FIRMS } from "./brands";
import s from "./hero.module.css";

// These are examples of outreach targets. Only announce the first copy.
export function ReachMarquee() {
  const [paused, setPaused] = useState(false);
  const Control = paused ? Play : Pause;
  return (
    <section className={s.reach} aria-labelledby="reach-label">
      <p id="reach-label">Built for reaching investors and real estate firms like these</p>
      <div className={s.marquee}>
        <div className={s.window}>
          <div className={s.track} data-paused={paused}>
            {[0, 1].map((copy) => (
              <ul key={copy} aria-hidden={copy === 1}>
                {FIRMS.map((f) => (
                  <li key={f.name} title={f.sector}>
                    <img src={f.src} alt={f.label ? "" : f.name} width={f.w} height={f.h} />
                    {f.label}
                  </li>
                ))}
              </ul>
            ))}
          </div>
        </div>
        <button type="button" className={s.control} onClick={() => setPaused(!paused)}
          aria-label={paused ? "Resume scrolling logos" : "Pause scrolling logos"}>
          <Control size={13} fill="currentColor" aria-hidden="true" />
        </button>
      </div>
    </section>
  );
}
