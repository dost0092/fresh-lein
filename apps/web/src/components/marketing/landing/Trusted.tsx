"use client";

import { useState } from "react";
import { Pause, Play } from "lucide-react";
import { customers, founderClients } from "@/lib/proof";
import { Landmark } from "./Landmark";
import s from "./trusted.module.css";

/** A moving row under the street: customer logos once lib/proof.ts has them, and until then the
 *  founder's own client history, each region with its own landmark. Never a firm that isn't a client. */
export function Trusted() {
  const [paused, setPaused] = useState(false);
  const Control = paused ? Play : Pause;
  const logos = customers.length > 0;
  const base = logos
    ? customers.map(c => ({ key: c.name, node: <img src={c.src} alt={c.name} /> })) // eslint-disable-line @next/next/no-img-element
    : founderClients.map(c => ({ key: c.region, node: <span className={s.client}><Landmark id={c.art} /><span><b>{c.count} {c.label}</b> {c.region}</span></span> }));
  const row = Array.from({ length: Math.ceil(12 / base.length) }, () => base).flat();
  return (
    <div className={s.trusted} role="region" aria-labelledby="trusted-label">
      <p id="trusted-label">{logos ? "Trusted by teams at" : "Clients our founder has worked with"}</p>
      <div className={s.window}>
        <div className={s.track} data-paused={paused || undefined}>
          {[0, 1].map(copy => <ul key={copy} aria-hidden={copy === 1 || undefined}>{row.map((x, i) => <li key={i} aria-hidden={i >= base.length || undefined}>{x.node}</li>)}</ul>)}
        </div>
      </div>
      <button type="button" className={s.control} onClick={() => setPaused(!paused)} aria-label={paused ? "Start the moving row" : "Pause the moving row"}><Control size={13} fill="currentColor" aria-hidden="true" /></button>
    </div>
  );
}
