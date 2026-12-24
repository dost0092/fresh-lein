import { DOOR_RATIO, type DoorName } from "@/lib/doorArt";
import s from "./doorway.module.css";

/** One real door. Closed it is a photograph; open, it swings back on a yellow room with `children` inside.
 *  Set its height with --h, and the open width with --room. */
export function Doorway({ door, open, small, children, className = "" }: {
  door: DoorName; open?: boolean; small?: boolean; children?: React.ReactNode; className?: string;
}) {
  const ratio = DOOR_RATIO[door];
  return (
    <div className={`${s.way} ${className}`} data-open={open || undefined} data-arch={door === "navy" || undefined} style={{ "--ratio": ratio } as React.CSSProperties}>
      <span className={s.light} aria-hidden="true" />
      {children && <div className={s.inside} hidden={!open}>{children}</div>}
      <span className={s.leaf} aria-hidden="true">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={`/photos/doors/${small ? "s/" : ""}${door}.webp`} alt="" width={Math.round(ratio * (small ? 260 : 880))} height={small ? 260 : 880} />
      </span>
    </div>
  );
}
