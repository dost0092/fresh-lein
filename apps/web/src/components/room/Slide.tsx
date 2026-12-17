import type { Deck, Slide as SlideT } from "@/lib/rooms";
import { OUTLINES } from "@/lib/rooms";
import s from "./slide.module.css";

/** One 16:9 slide. Scales to its container's width, so the same markup works as a thumbnail, on screen and in print. */
export function Slide({ deck, slide, index }: { deck: Deck; slide: SlideT; index: number }) {
  const kicker = OUTLINES[deck.template].find((o) => o.kind === slide.kind)?.title ?? "";
  if (slide.kind === "cover") {
    return (
      <div className={`${s.slide} ${s.cover}`}>
        <span className={s.coverKicker}>{deck.template === "voice" ? "AI receptionist demo" : deck.template === "property" ? "Offering" : "Investor presentation"}</span>
        <h2 className={s.coverTitle}>{slide.title || deck.company}</h2>
        {slide.lines[0] && <p className={s.coverLine}>{slide.lines[0]}</p>}
        <span className={s.coverFoot}>{new Date().getFullYear()} · Confidential</span>
      </div>
    );
  }
  const placeholder = (l: string) => /^\[.*\]$/.test(l.trim());
  return (
    <div className={s.slide}>
      <span className={s.kicker}>{kicker}</span>
      <h2 className={s.title}>{slide.title}</h2>
      {slide.stats && slide.stats.length > 0 && (
        <div className={s.stats}>
          {slide.stats.map((x, i) => <div key={i}><b>{x.value}</b><span>{x.label}</span></div>)}
        </div>
      )}
      <ul className={s.lines}>
        {slide.lines.length === 0 && <li className={s.empty}>Add a line or two for this slide.</li>}
        {slide.lines.map((l, i) => <li key={i} className={placeholder(l) ? s.empty : undefined}>{l}</li>)}
      </ul>
      <span className={s.foot}><b>{deck.company}</b><i>{index + 1}</i></span>
    </div>
  );
}
