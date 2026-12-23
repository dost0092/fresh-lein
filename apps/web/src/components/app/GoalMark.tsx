import { Icon } from "@/components/Icon";
import type { IconName } from "@/components/icons";
import type { Goal } from "@/lib/types";
import s from "./goalMark.module.css";

// One colour and one icon for each kind of person a campaign writes to, the same on every page.
const MARKS: Record<Goal, { icon: IconName; tint: number }> = {
  customers: { icon: "people", tint: 3 },
  investors: { icon: "raise", tint: 1 },
  partners: { icon: "partners", tint: 5 },
  buyers: { icon: "home", tint: 4 },
  hiring: { icon: "user", tint: 2 },
};

export function GoalMark({ goal, off }: { goal?: Goal; off?: boolean }) {
  const mark = goal ? MARKS[goal] : undefined;
  return (
    <span className={s.mark} data-off={off || undefined} style={mark && !off ? { background: `var(--k${mark.tint})` } : undefined} aria-hidden>
      <Icon name={mark?.icon ?? "campaign"} />
    </span>
  );
}
