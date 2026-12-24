import { LoaderCircle } from "lucide-react";
import { Doorway } from "@/components/doors/Doorway";
import type { DoorName } from "@/lib/doorArt";
import s from "./steps.module.css";

/** The scan is three doors. Each one opens when its part is done. */
export const STEPS: { title: string; short: string; before: string; door: DoorName }[] = [
  { title: "Your business", short: "Business", before: "We read your website", door: "azure" },
  { title: "Who buys", short: "Buyers", before: "Groups, companies and people", door: "signal" },
  { title: "First email", short: "Email", before: "Written for you to edit", door: "mint" },
];

/** `ready` is how many are done, `view` the one on screen, `lines` what each one says about itself,
 *  `rooms` what stands in each open doorway. */
export function Steps({ ready = 0, view, busy, lines = [], rooms = [], onView }: { ready?: number; view?: number; busy?: boolean; lines?: (string | undefined)[]; rooms?: React.ReactNode[]; onView?: (i: number) => void }) {
  return (
    <nav className={s.street} aria-label="Scan steps">
      <ol>
        {STEPS.map((step, i) => {
          const state = i < ready ? "open" : busy && i === ready ? "ajar" : "shut";
          return (
            <li key={step.title}>
              <button type="button" className={s.step} data-state={state} aria-current={i === view ? "step" : undefined} disabled={!onView || state === "shut"} onClick={() => onView?.(i)}>
                <Doorway door={step.door} open={state === "open"} className={s.door}>{rooms[i]}</Doorway>
                <span className={s.words}>
                  <b><span className={s.long}>{step.title}</span><span className={s.short}>{step.short}</span></b>
                  <span className={s.line}>{state === "ajar" && <LoaderCircle size={15} aria-hidden />}<span>{lines[i] ?? step.before}</span></span>
                </span>
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
