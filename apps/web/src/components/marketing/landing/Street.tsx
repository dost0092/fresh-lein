"use client";

import { useEffect, useRef, useState } from "react";
import type { Door } from "@/lib/doors";
import s from "./street.module.css";

/** A street of real doors. Each is a kind of buyer; open one to read the first email to them. */
export function Street({ street, source }: { street: Door[]; source: string }) {
  const [open, setOpen] = useState(() => Math.max(0, street.findIndex(d => d.who === "Investors")));
  const row = useRef<HTMLDivElement>(null);
  const seen = useRef(false);
  // On narrow screens the street scrolls sideways, so keep the open door in view.
  useEffect(() => {
    const el = row.current;
    const house = el?.querySelector<HTMLElement>("[data-open]");
    if (!el || !house || el.scrollWidth <= el.clientWidth) return;
    const still = !seen.current || matchMedia("(prefers-reduced-motion: reduce)").matches;
    seen.current = true;
    // The doorway is still widening on a click, so aim for where it will end.
    const timer = setTimeout(() => el.scrollTo({ left: house.offsetLeft + house.offsetWidth / 2 - el.clientWidth / 2, behavior: still ? "instant" : "smooth" }), still ? 0 : 260);
    return () => clearTimeout(timer);
  }, [open]);
  return (
    <section data-flush className={s.street} aria-label="Example buyers. Open a door to read an example email.">
      <div className={s.row} ref={row}>
        <Neighbour photo="azure" ratio={436 / 880} />
        <Neighbour photo="teal" ratio={347 / 880} />
        {street.map((d, i) => {
          const on = i === open;
          return (
            <div key={d.id} className={s.house} data-open={on || undefined} data-arch={d.arch || undefined} style={{ "--ratio": d.ratio } as React.CSSProperties}>
              <div className={s.way}>
                <span className={s.light} aria-hidden="true" />
                <div className={s.inside} id={`door-${d.id}`} hidden={!on}>
                  <p className={s.to}>Example email to {/^[aeiou]/i.test(d.ask) ? "an" : "a"} {d.ask.split(" or ")[0].toLowerCase().replace(/^vp/, "VP")}</p>
                  {d.lines.map(line => <p key={line}>{line}</p>)}
                </div>
                <button type="button" className={s.leaf} aria-expanded={on} aria-controls={`door-${d.id}`} aria-label={`${d.who}: open the door`} onClick={() => setOpen(i)}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={`/photos/doors/${d.photo}.webp`} alt="" width={Math.round(d.ratio * 880)} height={880} />
                </button>
              </div>
              <p className={s.name}><strong>{d.who}</strong>{d.count && <span>{d.count} in the US</span>}</p>
            </div>
          );
        })}
        <Neighbour photo="azure" ratio={436 / 880} />
        <Neighbour photo="teal" ratio={347 / 880} />
      </div>
      <p className={s.source}>Open a door. The emails are examples. {source}</p>
    </section>
  );
}

/** Doors past the edge of the page, so the street carries on. */
function Neighbour({ photo, ratio }: { photo: string; ratio: number }) {
  return (
    <div className={s.neighbour} aria-hidden="true" style={{ "--ratio": ratio } as React.CSSProperties}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={`/photos/doors/${photo}.webp`} alt="" width={Math.round(ratio * 880)} height={880} loading="lazy" />
    </div>
  );
}
