import { CAMPAIGN_POST, Stamp } from "@/components/post/Post";
import type { Goal } from "@/lib/types";
import s from "./goalMark.module.css";

/** A campaign's stamp: one for each kind of person it writes to, the same on every page. */
export function GoalMark({ goal, off }: { goal?: Goal; off?: boolean }) {
  return <span className={s.mark} data-off={off || undefined}><Stamp name={goal ? CAMPAIGN_POST[goal].stamp : "letterbox"} /></span>;
}
