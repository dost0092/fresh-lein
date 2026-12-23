import { goals, goalIds, type OutreachGoal } from "@/lib/outreach";
import { Icon } from "./Icon";
import s from "./goals.module.css";

export function GoalPicker({ value, onChange, compact = false }: {
  value: OutreachGoal;
  onChange: (goal: OutreachGoal) => void;
  compact?: boolean;
}) {
  return (
    <div className={compact ? s.tabs : s.cards} role="group" aria-label="Who do you want to reach?">
      {goalIds.map((id, n) => (
        <button key={id} type="button" aria-pressed={value === id} onClick={() => onChange(id)}>
          {compact ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={`/photos/thumbs/${goals[id].photo}.webp`} alt="" width={44} height={44} />
          ) : (
            <i style={{ background: `var(--k${(n % 5) + 1})` }}><Icon name={goals[id].icon} /></i>
          )}
          <span><b>{goals[id].label}</b>{!compact && <small>{goals[id].hint}</small>}</span>
        </button>
      ))}
    </div>
  );
}
