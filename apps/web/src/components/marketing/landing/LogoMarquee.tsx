"use client";

import { useState } from "react";
import { Pause, Play } from "lucide-react";
import { customers } from "@/lib/proof";
import { FIRMS } from "./brands";
import s from "./hero.module.css";

/**
 * The moving logos under the first screen. Add real customers to `customers` in lib/proof.ts and it
 * becomes "Trusted by". Until then it shows the kind of firms people reach, and says so.
 */
export function LogoMarquee() {
  const [paused, setPaused] = useState(false);
  const Control = paused ? Play : Pause;
  const real = customers.length > 0;
  const logos: { name: string; src: string; label?: string; w?: number; h?: number }[] = real ? customers : FIRMS;
  // A short customer list repeats until it fills a wide screen.
  const row = Array.from({ length: Math.max(1, Math.ceil(12 / logos.length)) }, () => logos).flat();
  return (
    <div role="region" className={s.logos} aria-labelledby="logos-label">
      <p id="logos-label">{real ? "Trusted by teams at" : "Reach the people who decide at firms like these"}</p>
      <div className={s.marquee}>
        <div className={s.window}>
          <div className={s.track} data-paused={paused}>
            {/* Only the first copy is announced. */}
            {[0, 1].map((copy) => (
              <ul key={copy} aria-hidden={copy === 1}>
                {row.map((f, i) => (
                  <li key={i}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={f.src} alt={f.label ? "" : f.name} width={f.w} height={f.h} />
                    {f.label}
                  </li>
                ))}
              </ul>
            ))}
          </div>
        </div>
        <button type="button" className={s.control} onClick={() => setPaused(!paused)} aria-label={paused ? "Resume scrolling logos" : "Pause scrolling logos"}>
          <Control size={13} fill="currentColor" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
