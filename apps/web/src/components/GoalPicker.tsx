import { Doorway } from "@/components/doors/Doorway";
import { GOAL_DOOR } from "@/lib/doorArt";
import { goals, goalIds, type OutreachGoal } from "@/lib/outreach";
import s from "./goals.module.css";

/** Six doors on one pavement, one for each kind of person. The one you pick is open. */
export function GoalPicker({ value, onChange }: { value: OutreachGoal; onChange: (goal: OutreachGoal) => void }) {
  return (
    <div className={s.fit}><div className={s.row} role="group" aria-label="Who do you want to reach?">
      {goalIds.map(id => (
        <button key={id} type="button" aria-pressed={value === id} title={goals[id].hint} onClick={() => onChange(id)}>
          <Doorway door={GOAL_DOOR[id]} open={value === id} className={s.door} />
          <b>{goals[id].label}</b>
        </button>
      ))}
    </div></div>
  );
}
