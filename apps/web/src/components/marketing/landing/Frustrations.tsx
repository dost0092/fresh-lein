import { Icon, type IconName } from "@/components/Icon";
import { SectionHead } from "./SectionHead";
import s from "./landing.module.css";

// The chore as it is today, and what FreshLien does instead.
const ROWS: { icon: IconName; topic: string; before: string; after: string }[] = [
  { icon: "people", topic: "Finding people", before: "Research companies and check contact details", after: "FreshLien matches people to your brief and checks their email addresses" },
  { icon: "pen", topic: "Writing", before: "Write and adapt each email by hand", after: "A short, personal draft for every person, in your voice" },
  { icon: "followup", topic: "Following up", before: "Track dates and write reminders", after: "Scheduled reminders stop when someone replies" },
  { icon: "inbox", topic: "Replies", before: "Scan your inbox for interested prospects", after: "Interested replies appear first, with a suggested answer for each" },
  { icon: "volume", topic: "Pace", before: "Monitor mailbox limits across campaigns", after: "Set a daily sending limit and pause a campaign at any time" },
  { icon: "budget", topic: "Cost", before: "Pay separately for contact data and sending tools", after: "$0.08 per email after your first 100 free emails. Sending stops at zero credits." },
];

/** Before and after, as a plain comparison table. */
export function Frustrations() {
  return (
    <section id="compare" className={s.section}>
      <div className="container">
        <SectionHead eyebrow="Why FreshLien" title={<>What FreshLien handles for you.</>} sub="You choose the audience, review the emails and decide when to launch." />
        <div className={s.compare} data-reveal>
          <table>
            <thead>
              <tr><td /><th scope="col">Doing it yourself</th><th scope="col">With FreshLien</th></tr>
            </thead>
            <tbody>
              {ROWS.map((r) => (
                <tr key={r.topic}>
                  <th scope="row"><span className={s.topic}><Icon name={r.icon} />{r.topic}</span></th>
                  <td>{r.before}</td>
                  <td>{r.after}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
