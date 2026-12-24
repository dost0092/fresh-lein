import { goals, goalIds, type OutreachGoal } from "@/lib/outreach";
import { GOAL_DOOR } from "@/lib/doorArt";
import { Doorway } from "@/components/doors/Doorway";
import s from "./goals.module.css";

/** Six doors on one pavement. The one you pick opens. */
export function GoalPicker({ value, onChange }: { value: OutreachGoal; onChange: (goal: OutreachGoal) => void }) {
  return (
    <div className={s.street} role="group" aria-label="Who do you want to reach?">
      {goalIds.map(id => (
        <button key={id} type="button" aria-pressed={value === id} title={goals[id].hint} onClick={() => onChange(id)}>
          <Doorway small door={GOAL_DOOR[id]} open={value === id} className={s.door} />
          <b>{goals[id].label}</b>
        </button>
      ))}
    </div>
  );
}
