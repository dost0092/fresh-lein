import Link from "next/link";
import s from "./landing.module.css";

// Short reads that already exist on the site. Each card links to a real page.
const READS = [
  { title: "Raising a round with FreshLien", href: "/solutions/fundraising" },
  { title: "Putting a property in front of buyers", href: "/solutions/real-estate" },
  { title: "Building pipeline while you sell", href: "/solutions/sales" },
  { title: "Running outreach for every client", href: "/solutions/agencies" },
  { title: "Use FreshLien from Claude or Cursor", href: "/app/integrations#mcp" },
  { title: "How pricing works", href: "/pricing" },
  { title: "What we store and why", href: "/privacy" },
  { title: "Talk to the team for 30 minutes", href: "/book" },
];

/** Isometric blocks joined by thin lines: deck, revenue and code, sealed into one link. */
function Blocks() {
  const block = (x: number, y: number, h: number, key: string) => (
    <g key={key} transform={`translate(${x} ${y})`}>
      <path d={`M0 ${-h} L40 ${-h - 23} L80 ${-h} L40 ${-h + 23} Z`} className={s.isoTop} />
      <path d={`M0 ${-h} L40 ${-h + 23} L40 23 L0 0 Z`} className={s.isoLeft} />
      <path d={`M80 ${-h} L40 ${-h + 23} L40 23 L80 0 Z`} className={s.isoRight} />
    </g>
  );
  return (
    <svg className={s.iso} viewBox="0 0 420 300" aria-hidden="true">
      <g className={s.isoGrid}>
        {Array.from({ length: 9 }, (_, i) => <path key={`a${i}`} d={`M${-40 + i * 60} 300 L${180 + i * 60} 170`} />)}
        {Array.from({ length: 9 }, (_, i) => <path key={`b${i}`} d={`M${i * 60 - 60} 170 L${i * 60 + 160} 300`} />)}
      </g>
      <g className={s.isoLinks}>
        <path d="M110 170 L210 120" /><path d="M310 170 L210 120" /><path d="M210 230 L210 140" />
      </g>
      {block(70, 190, 30, "deck")}
      {block(270, 190, 46, "rev")}
      {block(170, 250, 22, "code")}
      {block(170, 140, 70, "seal")}
      <g className={s.isoLabels}>
        <text x="110" y="214">Deck</text><text x="310" y="214">Revenue</text><text x="210" y="276">Code</text><text x="210" y="40">Sealed link</text>
      </g>
    </svg>
  );
}

export function DealRoomIntro() {
  return (
    <section className={s.section}>
      <div className="container">
        <h2 className="h-section" data-reveal>Introducing <em>Deal Room</em></h2>
        <div className={s.wide} data-reveal>
          <div className={s.wideArt}><Blocks /></div>
          <div className={s.wideCopy}>
            <span className="label-mono">For founders raising</span>
            <h3>Prove your numbers before the first call.</h3>
            <p className={s.grey}>
              Connect Stripe with a read-only key and your GitHub repo. FreshLien checks your revenue and shipping
              against your deck and seals it into one link investors can trust.
            </p>
            <Link href="/app/room" className="btn btn-soft">Learn more</Link>
          </div>
        </div>
      </div>
      <div className={s.readsWrap} aria-label="Reads">
        <div className={s.readsTrack}>
          {[...READS, ...READS].map((r, i) => (
            <Link key={i} href={r.href} className={s.read} tabIndex={i >= READS.length ? -1 : 0} aria-hidden={i >= READS.length}>
              <span className="label-mono">Guide</span>
              <strong>{r.title}</strong>
              <span className={s.readMore}>Read more →</span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
