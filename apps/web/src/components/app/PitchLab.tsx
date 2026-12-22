"use client";

import { Icon } from "@/components/Icon";
import { useMemo } from "react";
import { useWorkspace } from "@/lib/workspace";
import s from "./lab.module.css";

// Pitch lab: which angle gets replies from which segment, and where readers stop in the deck.
// Live data needs two things that aren't wired yet: per-variant reply counts from the sending
// provider, and per-slide view events from a hosted deck (accounts + storage). Until then the
// numbers are a labelled sample, shaped on the user's real deck so the loop is legible.

type Lab = {
  angles: string[];
  segments: string[];
  replies: number[][]; // [angle][segment] reply rate 0..1
  sent: number[][];
  slides: { n: number; title: string; reading: number }[]; // share of openers still reading
};

function sampleLab(slideTitles: string[]): Lab {
  const titles = slideTitles.length >= 5 ? slideTitles.slice(0, 12) : ["Title", "Problem", "Solution", "Product", "Traction", "Pricing", "Market", "Team", "The ask"];
  let reading = 1;
  const pricingAt = Math.max(3, titles.findIndex((t) => /pric|business model|revenue model/i.test(t)));
  return {
    angles: ["A · Verified traction first", "B · Founder story", "C · Market timing"],
    segments: ["Fintech VCs", "Seed generalists", "Angels"],
    replies: [[0.112, 0.074, 0.061], [0.08, 0.069, 0.083], [0.058, 0.052, 0.047]],
    sent: [[214, 198, 120], [208, 190, 126], [211, 202, 118]],
    slides: titles.map((title, i) => {
      reading = i === 0 ? 1 : reading * (i === pricingAt ? 0.62 : 0.95 - (i % 3) * 0.01);
      return { n: i + 1, title, reading };
    }),
  };
}

const pct = (n: number) => `${(n * 100).toFixed(1)}%`;

export function PitchLab() {
  const ws = useWorkspace();
  const deck = ws.boards.find((b) => b.asset.slides.length > 0)?.asset;
  const lab = useMemo(() => sampleLab(deck?.slides.map((x) => x.title) ?? []), [deck]);

  // The verdict is computed from the table, never written by hand.
  const seg = 0;
  const col = lab.replies.map((r) => r[seg]);
  const best = col.indexOf(Math.max(...col));
  const rest = col.filter((_, i) => i !== best);
  const lift = col[best] / (rest.reduce((a, b) => a + b, 0) / rest.length) - 1;
  const drops = lab.slides.map((sl, i) => ({ ...sl, drop: i ? lab.slides[i - 1].reading - sl.reading : 0 }));
  const worst = drops.reduce((a, b) => (b.drop > a.drop ? b : a), drops[0]);

  return (
    <section className={s.lab}>
      <div className={s.head}>
        <div>
          <span className="eyebrow-brand">Pitch lab</span>
          <h2>This week’s fix</h2>
        </div>
        <span className="badge"><Icon name="sample" size="xs" /> Sample data</span>
      </div>

      <p className={s.verdict}>
        <b>{lab.angles[best].split(" · ")[1]}</b> gets <b className="num">{Math.round(lift * 100)}%</b> more replies from {lab.segments[seg]} than your other angles.{" "}
        <b className="num">{Math.round((worst.drop / lab.slides[worst.n - 2].reading) * 100)}%</b> of readers who reach slide {worst.n - 1} leave on <b>slide {worst.n} ({worst.title})</b> — fix that slide first.
      </p>

      <div className={s.grid}>
        <div className={s.panel}>
          <h3>Reply rate by angle and segment</h3>
          <div className={s.tableWrap}>
            <table className={s.table}>
              <thead><tr><th>Angle</th>{lab.segments.map((x) => <th key={x}>{x}</th>)}</tr></thead>
              <tbody>
                {lab.angles.map((ang, a) => (
                  <tr key={ang}>
                    <td>{ang}</td>
                    {lab.segments.map((_, sg) => {
                      const top = lab.replies[a][sg] === Math.max(...lab.replies.map((r) => r[sg]));
                      return <td key={sg} className={`num ${top ? s.top : ""}`} >{pct(lab.replies[a][sg])}<small>of {lab.sent[a][sg]}</small></td>;
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className={s.note}>Best per segment in bold. The small number is how many emails were sent.</p>
        </div>

        <div className={s.panel}>
          <h3>Readers still on the deck, by slide{deck ? ` · ${deck.company}` : ""}</h3>
          <div className={s.slides} role="list">
            {drops.map((sl) => (
              <div key={sl.n} role="listitem" className={`${s.slide} ${sl.n === worst.n ? s.flag : ""}`} title={`Slide ${sl.n} · ${sl.title}: ${Math.round(sl.reading * 100)}% still reading`}>
                <span className="num">{String(sl.n).padStart(2, "0")}</span>
                <span className={s.slideTitle}>{sl.title}</span>
                <span className={s.track}><span style={{ width: `${sl.reading * 100}%` }} /></span>
                <span className="num">{Math.round(sl.reading * 100)}%</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <p className={s.foot}>
        This turns live once your deck is opened by readers and replies come in per angle. These numbers are made up. {deck ? "Only the slide titles come from your deck." : "Slide titles are examples."}
      </p>
    </section>
  );
}
