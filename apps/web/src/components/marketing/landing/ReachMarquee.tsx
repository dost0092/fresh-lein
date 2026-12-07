import { FIRMS, type Firm } from "./brands";
import s from "./landing.module.css";

const LOGO_H = 26;

function Card({ f }: { f: Firm }) {
  // Every logo gets the same height; wide wordmarks are capped so no single one dominates.
  const width = Math.min(Math.round((f.w / f.h) * LOGO_H), 150);
  return (
    <li className={s.firm}>
      <span className={s.firmLogo}>
        <img src={f.src} alt={f.name} width={width} height={LOGO_H} loading="eager" decoding="async" draggable={false} />
        {f.label && <b>{f.label}</b>}
      </span>
      <small>{f.sector}</small>
    </li>
  );
}

/** Who FreshLien is built for: the investors, funds and property firms its users reach. Moves right to left. */
export function ReachMarquee() {
  return (
    <div className={s.reach}>
      <p className={s.reachLabel}>
        <span>Built for reaching <b>investors, funds and property firms</b> like these</span>
        <span className={s.reachStat}>80M+ decision-makers · 105M+ companies</span>
      </p>
      <div className={s.marquee}>
        <ul className={s.marqueeTrack} aria-label="Firms FreshLien users reach">
          {FIRMS.map((f) => <Card key={f.name} f={f} />)}
        </ul>
        <ul className={s.marqueeTrack} aria-hidden="true">
          {FIRMS.map((f) => <Card key={f.name} f={f} />)}
        </ul>
      </div>
    </div>
  );
}
