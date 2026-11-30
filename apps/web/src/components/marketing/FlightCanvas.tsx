"use client";

import { useEffect, useState } from "react";
import { FileText, Globe, Inbox, Send, Users } from "lucide-react";
import styles from "./marketing.module.css";

// A live-looking campaign graph: each stage lights up in turn, wires carry the signal.
const nodes = [
  { id: "brief", x: 6, y: 8, icon: FileText, name: "Brief", meta: "pre-seed · proptech · US", fill: 100 },
  { id: "research", x: 52, y: 22, icon: Globe, name: "Research", meta: "12 sources read", fill: 100 },
  { id: "people", x: 8, y: 44, icon: Users, name: "People", meta: "100 found · 5 picked", fill: 100 },
  { id: "send", x: 50, y: 60, icon: Send, name: "Sending", meta: "3 emails · day 0, 3, 7", fill: 60 },
  { id: "replies", x: 14, y: 80, icon: Inbox, name: "Replies", meta: "2 interested", fill: 40 },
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
    const id = setInterval(() => setLit((n) => (n + 1) % (nodes.length + 2)), 1400);
    return () => clearInterval(id);
  }, []);

  return (
    <div className={styles.canvas} aria-label="Preview of a FreshLien campaign running">
      <div className={styles.canvasTop}>
        <span style={{ display: "flex", alignItems: "center", gap: 8 }}><span className="dot dot-live" /> <span className="mono">pre-seed-investors</span></span>
        <span className="label-mono">Live</span>
      </div>
      <div className={`${styles.canvasField} dots`}>
        <svg className={styles.wires} viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          {wires.map((d, i) => (
            <path key={i} d={d} className={i < lit ? styles.wireLive : styles.wire} vectorEffect="non-scaling-stroke" />
          ))}
        </svg>
        {nodes.map((n, i) => {
          const Icon = n.icon;
          const on = i <= lit && lit <= nodes.length;
          return (
            <div key={n.id} className={`${styles.node} ${on ? styles.nodeLit : ""}`} style={{ left: `${n.x}%`, top: `${n.y}%` }}>
              <div className={styles.nodeHead}>
                <span className={styles.nodeName}><span className={styles.nodeIcon}><Icon size={12} /></span>{n.name}</span>
                {on ? <span className="dot dot-live" /> : <span className="dot" style={{ background: "var(--faint)" }} />}
              </div>
              <div className={styles.nodeMeta}>{n.meta}</div>
              <div className={styles.nodeBar}><span style={{ width: on ? `${n.fill}%` : "0%" }} /></div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
