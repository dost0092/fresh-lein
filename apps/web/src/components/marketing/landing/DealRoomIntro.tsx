import Link from "next/link";
import { Icon } from "@/components/Icon";
import { SectionHead } from "./SectionHead";
import s from "./landing.module.css";

// Short reads that already exist on the site. Each card links to a real page.
const READS = [
  { kind: "Playbook", title: "Raising a round with FreshLien", href: "/solutions/fundraising" },
  { kind: "Playbook", title: "Putting a property in front of buyers", href: "/solutions/real-estate" },
  { kind: "Playbook", title: "Building pipeline while you sell", href: "/solutions/sales" },
  { kind: "Playbook", title: "Running outreach for every client", href: "/solutions/agencies" },
  { kind: "Setup", title: "Use FreshLien from Claude or Cursor", href: "/app/integrations#mcp" },
  { kind: "Pricing", title: "How the dial and the free campaign work", href: "/pricing" },
  { kind: "Trust", title: "What we store and why", href: "/privacy" },
  { kind: "Talk", title: "30 minutes with the team", href: "/book" },
];

/** An example Deal Room: the deck's claims, each checked at the source, sealed into one link. */
function SealedDoc() {
  return (
    <div className={s.doc} aria-hidden="true">
      <div className={s.docHead}>
        <span><b>Acme Robotics</b><small>Seed round · Example</small></span>
        <span className="label-mono">Deal Room</span>
      </div>
      <ul className={s.docRows}>
        <li><Icon name="check" size="xs" /><span>Monthly revenue <b className="num">$42,180</b></span><em>Stripe</em></li>
        <li><Icon name="check" size="xs" /><span>Releases this year <b className="num">38</b></span><em>GitHub</em></li>
        <li><Icon name="check" size="xs" /><span>Customers paying <b className="num">27</b></span><em>Stripe</em></li>
        <li><Icon name="file" size="xs" /><span>Pitch deck <b>12 slides</b></span><em>PDF</em></li>
      </ul>
      <div className={s.docFoot}>
        <span className={s.seal}><span>Sealed</span></span>
        <span className={s.docLink}><Icon name="lock" size="xs" />Read-only link · numbers can't be edited</span>
      </div>
    </div>
  );
}

export function DealRoomIntro() {
  return (
    <section className={s.section}>
      <div className="container">
        <SectionHead n="03" label="New in FreshLien" title={<>Meet <em>Deal Room</em></>} aside="For founders raising: show the numbers behind the deck, checked at the source." />
        <div className={s.wide} data-reveal>
          <div className={s.wideArt}><SealedDoc /></div>
          <div className={s.wideCopy}>
            <h3>Prove your numbers before the first call.</h3>
            <p className={s.grey}>
              Connect Stripe with a read-only key and your GitHub repo. FreshLien checks your revenue and shipping
              against your deck and seals it into one link investors can trust.
            </p>
            <ul className={s.ticks}>
              <li><Icon name="check" size="xs" />Read-only keys, never a secret key</li>
              <li><Icon name="check" size="xs" />Every number shows where it came from</li>
              <li><Icon name="check" size="xs" />Attach it to every investor email</li>
            </ul>
            <Link href="/app/room" className="btn btn-soft">Build your Deal Room</Link>
          </div>
        </div>
      </div>
      <div className={s.readsWrap} aria-label="Reads">
        <div className={s.readsTrack}>
          {[...READS, ...READS].map((r, i) => (
            <Link key={i} href={r.href} className={s.read} tabIndex={i >= READS.length ? -1 : 0} aria-hidden={i >= READS.length}>
              <span className={s.readKind}>{r.kind}</span>
              <strong>{r.title}</strong>
              <span className={s.readMore}>Read <Icon name="arrow-right" size="xs" /></span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
