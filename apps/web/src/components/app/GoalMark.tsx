import { CAMPAIGN_DOOR, DOOR_RATIO } from "@/lib/doorArt";
import type { Goal } from "@/lib/types";
import s from "./goalMark.module.css";

/** A campaign's door: one for each kind of person it writes to, the same on every page and on the site. */
export function GoalMark({ goal, off }: { goal?: Goal; off?: boolean }) {
  const door = goal ? CAMPAIGN_DOOR[goal] : "teal";
  return (
    <span className={s.mark} data-off={off || undefined} aria-hidden="true">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={`/photos/doors/s/${door}.webp`} alt="" width={Math.round(DOOR_RATIO[door] * 260)} height={260} />
    </span>
  );
}
