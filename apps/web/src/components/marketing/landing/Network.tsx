import { integrations } from "@/lib/site";
import { Brand, brandFor } from "@/components/ui/Brand";
import { SectionHead } from "./SectionHead";
import s from "./autopilot.module.css";

export function Network() {
  return (
    <section id="network" className={s.section}>
      <div className="container">
        <SectionHead eyebrow="Integrations" title="Keep your tools connected." sub="Get replies in Slack, share a calendar link and bring campaign results into your team’s reports." />
        <div className={s.tiles}>
          {integrations.filter((item) => item.status === "live").map(({ name, body }) => (
            <article key={name}>
              <span className="icon-tile"><Brand id={brandFor(name)} size={18} title="" /></span>
              <h3>{name}</h3>
              <p>{body}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
