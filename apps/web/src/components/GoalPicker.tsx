import { GOAL_POST, Stamp } from "@/components/post/Post";
import { goals, goalIds, type OutreachGoal } from "@/lib/outreach";
import s from "./goals.module.css";

/** Six stamps in a row, one for each kind of person. */
export function GoalPicker({ value, onChange }: { value: OutreachGoal; onChange: (goal: OutreachGoal) => void }) {
  return (
    <div className={s.fit}><div className={s.row} role="group" aria-label="Who do you want to reach?">
      {goalIds.map(id => (
        <button key={id} type="button" aria-pressed={value === id} title={goals[id].hint} onClick={() => onChange(id)}>
          <Stamp name={GOAL_POST[id].stamp} />
          <b>{goals[id].label}</b>
        </button>
      ))}
    </div></div>
  );
}
