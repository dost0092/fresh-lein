import { Icon, type IconName } from "@/components/Icon";
import { CheckCircle2 } from "lucide-react";
import { SectionHead } from "./SectionHead";
import story from "./story.module.css";
import s from "./landing.module.css";

// The chore as it is today, and what FreshLien does instead.
const ROWS: { icon: IconName; topic: string; before: string; after: string }[] = [
  { icon: "people", topic: "Finding people", before: "Research companies and check contact details", after: "Find matches for your brief and verify their email addresses" },
  { icon: "pen", topic: "Writing", before: "Write and adapt each email by hand", after: "A short, personal draft for every person, in your voice" },
  { icon: "followup", topic: "Following up", before: "Track dates and write reminders", after: "Scheduled reminders stop when someone replies" },
  { icon: "inbox", topic: "Replies", before: "Scan your inbox for interested prospects", after: "Interested replies appear first, with a suggested answer for each" },
  { icon: "volume", topic: "Pace", before: "Monitor mailbox limits across campaigns", after: "Set a daily sending limit and pause a campaign at any time" },
  { icon: "budget", topic: "Cost", before: "Pay for research and sending tools separately", after: "$0.08 per email after your first 100 free emails. Sending stops at zero credits." },
];

/** Before and after, as a plain comparison table. */
export function Frustrations() {
  return (
    <section id="compare" className={s.section}>
      <div className="container">
        <SectionHead eyebrow="Why FreshLien" title="What changes when you turn on Autopilot?" sub="You set the audience, approve the plan and choose the pace. FreshLien handles the work between introductions and replies." />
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
