"use client";

import { useEffect, useState } from "react";
import { Icon, type IconName } from "@/components/Icon";
import styles from "./marketing.module.css";

// A live-looking campaign graph: each stage lights up in turn, wires carry the signal,
// and a small pulse runs down the wires every few seconds like data moving.
const nodes: { id: string; x: number; y: number; icon: IconName; name: string; meta: string; fill: number }[] = [
  { id: "brief", x: 6, y: 8, icon: "file", name: "Brief", meta: "pre-seed · proptech · US", fill: 100 },
  { id: "research", x: 52, y: 22, icon: "research", name: "Research", meta: "12 sources read", fill: 100 },
  { id: "people", x: 8, y: 44, icon: "people", name: "People", meta: "100 found · 5 picked", fill: 100 },
  { id: "send", x: 50, y: 60, icon: "send", name: "Sending", meta: "3 emails · day 0, 3, 7", fill: 60 },
  { id: "replies", x: 14, y: 80, icon: "inbox", name: "Replies", meta: "2 interested", fill: 40 },
];

// Wire paths in % of the field, between node anchor points.
const wires = [
  "M 30 14 C 42 14, 44 28, 54 28",
  "M 56 34 C 56 44, 30 42, 30 50",
  "M 32 56 C 44 56, 44 66, 52 66",
  "M 54 72 C 54 82, 36 80, 36 86",
];

export function FlightCanvas() {
  const [lit, setLit] = useState(0);
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) { setLit(nodes.length); return; }
    const id = setInterval(() => setLit((n) => (n + 1) % (nodes.length + 2)), 1400);
    return () => clearInterval(id);
  }, []);

  return (
    <div className={styles.canvas} role="img" aria-label="Preview of a FreshLien campaign running: brief, research, people, sending and replies">
      <div className={styles.canvasTop} aria-hidden="true">
        <span style={{ display: "flex", alignItems: "center", gap: 8 }}><span className="icon-tile icon-tile-sm"><Icon name="campaign" size="xs" /></span><span className="mono">pre-seed-investors</span></span>
        <span className={styles.liveLabel}><span className="dot dot-live" /><span className="label-mono">Live</span></span>
      </div>
      <div className={`${styles.canvasField} dots`} aria-hidden="true">
        <svg className={styles.wires} viewBox="0 0 100 100" preserveAspectRatio="none">
          {wires.map((d, i) => (
            <g key={i}>
              <path d={d} className={i < lit ? styles.wireLive : styles.wire} vectorEffect="non-scaling-stroke" />
              <path d={d} pathLength={100} className={styles.wirePulse} style={{ animationDelay: `${i * 450}ms` }} vectorEffect="non-scaling-stroke" />
            </g>
          ))}
        </svg>
        {nodes.map((n, i) => {
          const on = i <= lit && lit <= nodes.length;
          return (
            <div key={n.id} className={`${styles.node} ${on ? styles.nodeLit : ""}`} style={{ left: `${n.x}%`, top: `${n.y}%` }}>
              <div className={styles.nodeHead}>
                <span className={styles.nodeName}><span className={`icon-tile icon-tile-sm ${on ? "icon-tile-solid" : ""}`}><Icon name={n.icon} size="xs" /></span>{n.name}</span>
                {on ? <span className="dot dot-live" /> : <span className="dot" style={{ background: "var(--faint)" }} />}
              </div>
              <div className={styles.nodeMeta}>{n.meta}</div>
              <div className={styles.nodeBar}><span style={{ width: on ? `${n.fill}%` : "0%", transitionDelay: on ? "200ms" : "0ms" }} /></div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
