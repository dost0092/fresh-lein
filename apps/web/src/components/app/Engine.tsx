import Link from "next/link";
import { Icon } from "@/components/Icon";
import { WALKTHROUGH, WatchButton } from "@/components/Walkthrough";
import { Section, sheet } from "./Sheet";
import e from "./engine.module.css";

const STEPS: { title: string; text: string }[] = [
  { title: "We find them", text: "The right role, at the right company." },
  { title: "We read up on each one", text: "So the email is about them, not about everyone." },
  { title: "We write", text: "A short email to each person, signed by you." },
  { title: "We send", text: "A few a day, with two follow-ups. A reply or an opt-out stops them." },
  { title: "You answer the yeses", text: "They come first in your inbox, with a reply drafted." },
];

/** What happens after a campaign is approved, in order. */
export function Engine() {
  return (
    <Section title="What happens next" more={<WatchButton className={`${sheet.sectionLink} ${e.watch}`}><Icon name="play" size="xs" />Watch it work · {WALKTHROUGH.length}</WatchButton>}>
      <ol className={e.steps}>
        {STEPS.map((s) => <li key={s.title}><b>{s.title}</b><span>{s.text}</span></li>)}
      </ol>
      <p className={e.foot}>Want replies in Slack? <Link href="/app/integrations" className="link">Connect it</Link>.</p>
    </Section>
  );
}
