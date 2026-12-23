import { Icon, type IconName } from "@/components/Icon";
import { CheckCircle2 } from "lucide-react";
import { FREE_EMAILS, PRICE_PER_EMAIL } from "@/lib/plans";
import { SectionHead } from "./SectionHead";
import story from "./story.module.css";
import s from "./landing.module.css";

// The chore as it is today, and what FreshLien does instead.
const ROWS: { icon: IconName; topic: string; before: string; after: string }[] = [
  { icon: "people", topic: "Finding people", before: "Hours of searching and checking", after: "People who fit, emails checked" },
  { icon: "pen", topic: "Writing", before: "The same template, edited again", after: "A personal draft for each person" },
  { icon: "followup", topic: "Following up", before: "Reminders in a spreadsheet", after: "Automatic. Stops when they reply." },
  { icon: "inbox", topic: "Replies", before: "Digging through your inbox", after: "Interested replies appear first with a draft answer" },
  { icon: "volume", topic: "Pace", before: "Watching mailbox limits", after: "Pick a daily number. Pause any time." },
  { icon: "budget", topic: "Cost", before: "A bill for every tool", after: `${FREE_EMAILS} free emails, then $${PRICE_PER_EMAIL} per email. Sending stops at zero credits.` },
];

/** Before and after, as a plain comparison table. */
export function Frustrations() {
  return (
    <section id="compare" className={s.section}>
      <div className="container">
        <SectionHead title="What changes with Autopilot?" sub="You choose the audience, review the first email and set a daily limit." />
        <div className={story.table} data-reveal>
          <table aria-label="Outreach by hand and with FreshLien">
            <thead>
              <tr><th scope="col">Task</th><th scope="col">By hand</th><th scope="col"><span><CheckCircle2 size={18} />With FreshLien</span></th></tr>
            </thead>
            <tbody>
              {ROWS.map((r) => (
                <tr key={r.topic}>
                  <th scope="row"><span><Icon name={r.icon} />{r.topic}</span></th>
                  <td><small aria-hidden="true">By hand</small>{r.before}</td>
                  <td><small aria-hidden="true">With FreshLien</small>{r.after}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
