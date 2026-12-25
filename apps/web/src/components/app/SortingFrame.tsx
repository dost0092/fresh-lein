import s from "./sortingFrame.module.css";

export type Hole<T extends string> = {
  id: T;
  label: string;
  /** null while it loads, undefined when the number can’t be read right now. */
  n: number | null | undefined;
  /** Letters here wait for the user, so the top one is yellow. */
  waiting?: boolean;
};

/** The post office sorting frame: one pigeonhole for each place a letter can be. Pick one to see what’s in it. */
export function SortingFrame<T extends string>({ label, holes, value, onPick, small }: {
  label: string; holes: Hole<T>[]; value: T | undefined; onPick: (id: T) => void; small?: boolean;
}) {
  const most = small ? 5 : 9;
  return (
    <div className={s.frame} role="group" aria-label={label} data-small={small || undefined} style={{ "--n": holes.length } as React.CSSProperties}>
      {holes.map((h) => (
        <button key={h.id} type="button" className={s.hole} aria-pressed={h.id === value} onClick={() => onPick(h.id)}>
          <span className={s.mouth} aria-hidden="true">
            {Array.from({ length: Math.min(h.n ?? 0, most) }, (_, i) => (
              <i key={i} data-top={(h.waiting && i === 0) || undefined} style={{ width: `${82 + (i * 7) % 15}%`, marginLeft: `${(i * 5) % 9 - 4}px`, "--sheet": `var(--sheet-${i % 4 + 1})` } as React.CSSProperties} />
            ))}
          </span>
          <span className={s.plate}>
            {h.n === null ? <span className={`skel ${s.wait}`} aria-label="Loading" /> : <b data-late={h.n === undefined || undefined}>{h.n === undefined ? "Updating" : h.n.toLocaleString()}</b>}
            <span>{h.label}</span>
          </span>
        </button>
      ))}
    </div>
  );
}
