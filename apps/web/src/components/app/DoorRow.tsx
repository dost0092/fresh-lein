"use client";

import { useEffect, useRef } from "react";
import { DOOR_RATIO, type DoorName } from "@/lib/doorArt";
import s from "./doorRow.module.css";

export type House<T extends string> = {
  id: T;
  label: string;
  door: DoorName;
  /** null while it loads, undefined when the number can’t be read right now. */
  n: number | null | undefined;
  /** People here wait for an answer from the user. */
  waiting?: number;
};

/** The street from the homepage, with your own people behind the doors. The open door shows `children`. */
export function DoorRow<T extends string>({ label, houses, value, onPick, small, children }: {
  label: string; houses: House<T>[]; value: T | undefined; onPick: (id: T) => void; small?: boolean; children?: React.ReactNode;
}) {
  const row = useRef<HTMLDivElement>(null);
  const seen = useRef(false);
  // On narrow screens the street scrolls sideways, so keep the open door in view.
  useEffect(() => {
    const el = row.current;
    const house = el?.querySelector<HTMLElement>("[data-open]");
    if (!el || !house) return;
    const still = !seen.current || matchMedia("(prefers-reduced-motion: reduce)").matches;
    seen.current = true;
    const timer = setTimeout(() => {
      if (el.scrollWidth > el.clientWidth) el.scrollTo({ left: house.offsetLeft + house.offsetWidth / 2 - el.clientWidth / 2, behavior: still ? "instant" : "smooth" });
    }, still ? 0 : 320);
    return () => clearTimeout(timer);
  }, [value]);
  return (
    <section className={s.street} aria-label={label} data-small={small || undefined}>
      <div className={s.row} ref={row}>
        {houses.map((h) => {
          const on = h.id === value;
          return (
            <div key={h.id} className={s.house} data-open={on || undefined} data-arch={h.door === "navy" || undefined} style={{ "--ratio": DOOR_RATIO[h.door] } as React.CSSProperties}>
              <div className={s.way}>
                <span className={s.light} aria-hidden="true" />
                {on && <div className={s.inside} aria-live="polite">{children}</div>}
                <button type="button" className={s.leaf} aria-pressed={on} aria-label={`${h.label}${h.n == null ? "" : `, ${h.n}`}${h.waiting ? `, ${h.waiting} waiting for you` : ""}`} onClick={() => onPick(h.id)}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={`/photos/doors/${h.door}.webp`} alt="" width={Math.round(DOOR_RATIO[h.door] * 880)} height={880} />
                </button>
              </div>
              <p className={s.name} aria-hidden="true">
                {h.n === null ? <span className={`skel ${s.wait}`} /> : <b data-late={h.n === undefined || undefined}>{h.n === undefined ? "Updating" : h.n.toLocaleString()}</b>}
                <span>{h.label}</span>
              </p>
            </div>
          );
        })}
      </div>
    </section>
  );
}
