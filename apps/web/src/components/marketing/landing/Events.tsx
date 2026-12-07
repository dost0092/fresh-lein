import Link from "next/link";
import { Icon } from "@/components/Icon";
import { events } from "@/lib/proof";
import { SectionHead } from "./SectionHead";
import s from "./landing.module.css";

/** Upcoming events. Hidden until lib/proof.ts lists real ones. */
export function Events() {
  if (!events.length) return null;
  return (
    <section className={s.section}>
      <div className="container">
        <SectionHead eyebrow="Events" title="Learn with the team." />
        <div className={s.grid3} data-reveal-group>
          {events.map((e, i) => (
            <Link key={e.title} href={e.href} className={`${s.card} ${s.cardLink}`} style={{ "--i": i } as React.CSSProperties}>
              {e.image && <span className={s.eventImage} style={{ backgroundImage: `url(${e.image})` }} />}
              <span className={s.eventDate}><Icon name="calendar" size="sm" />{e.date}</span>
              <h3>{e.title}</h3>
              <p>{e.body}</p>
              <span className={s.textLink}>Register <Icon name="arrow-right" size="xs" /></span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
