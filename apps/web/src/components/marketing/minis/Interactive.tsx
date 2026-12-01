"use client";

import { useState } from "react";
import { Icon } from "@/components/Icon";
import { quote } from "@/lib/plans";
import { Stage } from "./Stage";
import s from "./minis.module.css";

const STEPS = [5, 50, 100, 250, 500, 1000, 2000, 3000, 5000, 7500, 10000];

/** "Any volume you want": drag the dial, the price and the usage meter follow. */
export function VolumeMini() {
  const [n, setN] = useState(6);
  const volume = STEPS[n];
  const q = quote(volume);
  const perDay = q.total / 30;
  const fill = Math.min(1, volume / q.plan.monthlyEmails);
  return (
    <Stage interactive bleed={false} label="Volume dial preview">
      <div className={s.mini}>
        <div className={s.volTop}>
          <div><span className={s.k}>Emails / month</span><b className="num">{volume.toLocaleString()}</b></div>
          <div className={s.volPrice}><span className={s.k}>Cost</span><b className="num">{q.total === 0 ? "Free" : `$${perDay.toFixed(2)}`}</b>{q.total > 0 && <small>/ day</small>}</div>
        </div>
        <input
          className={`range ${s.volRange}`} type="range" min={0} max={STEPS.length - 1} value={n}
          onChange={(e) => setN(Number(e.target.value))}
          aria-label="Emails per month" aria-valuetext={`${volume.toLocaleString()} emails per month`}
        />
        <div className={s.usage}>
          <div className={s.usageHead}><span>Usage · {q.plan.name}</span><span className="num">{Math.round(fill * 100)}% of included</span></div>
          <div className={s.usageTrack}><span style={{ width: `${Math.max(2, fill * 100)}%` }} /></div>
        </div>
      </div>
    </Stage>
  );
}

const MCP = `{
  "mcpServers": {
    "freshlien": {
      "url": "https://freshlien.com/mcp"
    }
  }
}`;

// Tiny JSON tinting: keys ink, strings muted, punctuation faint.
function tint(line: string) {
  const out: React.ReactNode[] = [];
  const re = /("(?:[^"\\]|\\.)*")(\s*:)?|([{}[\],:])/g;
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(line))) {
    if (m.index > last) out.push(line.slice(last, m.index));
    if (m[1]) out.push(<span key={m.index} className={m[2] ? s.tkKey : s.tkStr}>{m[1]}</span>, m[2] ? <span key={`${m.index}c`} className={s.tkPunct}>{m[2]}</span> : null);
    else out.push(<span key={m.index} className={s.tkPunct}>{m[3]}</span>);
    last = re.lastIndex;
  }
  out.push(line.slice(last));
  return out;
}

/** "MCP & integrations": the config as an editor tab, with a working copy button. */
export function McpMini() {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try { await navigator.clipboard.writeText(MCP); } catch { /* clipboard blocked */ }
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };
  return (
    <Stage interactive label="MCP config">
      <div className={`${s.mini} ${s.editor}`}>
        <div className={s.tabs}>
          <span className={s.tabFile}><Icon name="file" size="xs" />mcp.json</span>
          <button type="button" className={`corner-action ${s.copy}`} onClick={copy} aria-label={copied ? "Copied" : "Copy MCP config"}>
            <Icon name={copied ? "check" : "copy"} size="sm" />
          </button>
          <span className={s.copied} data-on={copied} aria-live="polite">{copied ? "Copied" : ""}</span>
        </div>
        <pre className={s.code}>
          {MCP.split("\n").map((line, n) => (
            <span key={n} className={s.line}><span className={s.ln}>{n + 1}</span><span>{tint(line)}</span></span>
          ))}
        </pre>
      </div>
    </Stage>
  );
}
