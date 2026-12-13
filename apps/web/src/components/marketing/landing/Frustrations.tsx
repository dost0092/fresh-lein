import { SectionHead } from "./SectionHead";
import s from "./landing.module.css";

// The chore as it is today, and what FreshLien does instead.
const ROWS: { topic: string; before: string; after: string }[] = [
  { topic: "Finding people", before: "Buy a list and hope it doesn’t bounce", after: "Real people matched to your brief, every email checked before it’s used" },
  { topic: "Writing", before: "Fifty cold emails written by hand", after: "A short, personal draft for every person, in your voice" },
  { topic: "Following up", before: "Forget, or send “just bumping this”", after: "On time, with a new angle, and stopped the moment someone replies" },
  { topic: "Replies", before: "Buried in your inbox between newsletters", after: "Sorted by intent, the yeses first, answers drafted" },
  { topic: "Pace", before: "Blast everyone on Monday, burn the domain by Friday", after: "A steady number a day from warmed inboxes, on autopilot or on your say-so" },
  { topic: "Cost", before: "Tools, data and an SDR salary before the first reply", after: "8 cents an email. First 100 free after your call. Stops when your emails run out" },
];

/** Before and after, as a plain comparison table. */
export function Frustrations() {
  return (
    <section id="compare" className={s.section}>
      <div className="container">
        <SectionHead eyebrow="Why FreshLien" title={<>The busywork, <em>handled.</em></>} sub="The parts of outreach that eat your week, and what happens to them instead." />
        <div className={s.compare} data-reveal>
          <table>
            <thead>
              <tr><td /><th scope="col">Doing it yourself</th><th scope="col">With FreshLien</th></tr>
            </thead>
            <tbody>
              {ROWS.map((r) => (
                <tr key={r.topic}>
                  <th scope="row">{r.topic}</th>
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
