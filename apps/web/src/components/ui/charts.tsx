"use client";

import Link from "next/link";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import s from "./ui.module.css";

// Hand-rolled SVG charts. One y-axis, hairline grid, 2px lines, crosshair + tooltip,
// arrow-key navigation, and a legend whenever there's more than one series.

export type Series = { key: string; label: string; color: string; dashed?: boolean; area?: boolean };
export type Row = { x: string; label?: string } & Record<string, number | string | null | undefined>;

export function niceTicks(max: number, count = 4): number[] {
  if (!isFinite(max) || max <= 0) return [0, 1];
  const raw = max / count;
  const pow = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * pow).find((st) => st >= raw) ?? raw;
  const top = Math.ceil(max / step) * step;
  return Array.from({ length: Math.round(top / step) + 1 }, (_, i) => +(i * step).toFixed(10));
}

export function compact(n: number) {
  if (Math.abs(n) >= 1e6) return `${+(n / 1e6).toFixed(1)}M`;
  if (Math.abs(n) >= 1e4) return `${Math.round(n / 1e3)}k`;
  if (Math.abs(n) >= 1e3) return `${+(n / 1e3).toFixed(1)}k`;
  return `${+n.toFixed(2)}`;
}

/** Monotone cubic path (no overshoot), Fritsch–Carlson. */
function monotone(pts: [number, number][]): string {
  const n = pts.length;
  if (n === 0) return "";
  if (n < 3) return pts.map((p, i) => `${i ? "L" : "M"}${p[0]},${p[1]}`).join("");
  const dx = pts.slice(1).map((p, i) => p[0] - pts[i][0]);
  const m = pts.slice(1).map((p, i) => (p[1] - pts[i][1]) / dx[i]);
  const t = pts.map((_, i) => {
    if (i === 0) return m[0];
    if (i === n - 1) return m[n - 2];
    return m[i - 1] * m[i] <= 0 ? 0 : (3 * (dx[i - 1] + dx[i])) / ((2 * dx[i] + dx[i - 1]) / m[i - 1] + (dx[i] + 2 * dx[i - 1]) / m[i]);
  });
  let d = `M${pts[0][0]},${pts[0][1]}`;
  for (let i = 0; i < n - 1; i++) {
    const h = dx[i] / 3;
    d += `C${pts[i][0] + h},${pts[i][1] + t[i] * h} ${pts[i + 1][0] - h},${pts[i + 1][1] - t[i + 1] * h} ${pts[i + 1][0]},${pts[i + 1][1]}`;
  }
  return d;
}

function useWidth<T extends HTMLElement>(fallback = 640) {
  const ref = useRef<T>(null);
  const [w, setW] = useState(fallback);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setW(Math.max(200, Math.round(e.contentRect.width))));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, w] as const;
}

export function Legend({ series }: { series: Series[] }) {
  if (series.length < 2) return null;
  return (
    <div className={s.legend}>
      {series.map((se) => (
        <span key={se.key}><i className={`${s.swatch} ${se.dashed ? s.swatchDash : ""}`} style={se.dashed ? { borderColor: se.color } : { background: se.color }} />{se.label}</span>
      ))}
    </div>
  );
}

export function AreaChart({
  data, series, height = 240, format = (n: number) => n.toLocaleString(), yFormat = compact, ariaLabel,
}: {
  data: Row[];
  series: Series[];
  height?: number;
  format?: (n: number) => string;
  yFormat?: (n: number) => string;
  ariaLabel: string;
}) {
  const [ref, width] = useWidth<HTMLDivElement>();
  const [hover, setHover] = useState<number | null>(null);
  const gid = useId().replace(/:/g, "");

  const pad = { l: 40, r: 8, t: 10, b: 26 };
  const iw = Math.max(1, width - pad.l - pad.r);
  const ih = height - pad.t - pad.b;
  const n = data.length;

  const max = Math.max(0, ...data.flatMap((d) => series.map((se) => Number(d[se.key] ?? 0))));
  const ticks = niceTicks(max);
  const top = ticks[ticks.length - 1] || 1;
  const x = (i: number) => pad.l + (n <= 1 ? iw / 2 : (i / (n - 1)) * iw);
  const y = (v: number) => pad.t + ih - (v / top) * ih;

  const paths = useMemo(() => series.map((se) => {
    const pts = data.map((d, i) => [d[se.key], i] as const).filter(([v]) => v !== null && v !== undefined)
      .map(([v, i]) => [x(i), y(Number(v))] as [number, number]);
    const line = monotone(pts);
    const area = pts.length ? `${line}L${pts[pts.length - 1][0]},${pad.t + ih}L${pts[0][0]},${pad.t + ih}Z` : "";
    return { se, line, area };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }), [data, series, width, height, top]);

  const every = Math.max(1, Math.ceil(n / Math.max(2, Math.floor(iw / 72))));

  function pick(clientX: number) {
    const r = ref.current?.getBoundingClientRect();
    if (!r || n === 0) return;
    const i = Math.round(((clientX - r.left - pad.l) / iw) * (n - 1));
    setHover(Math.min(n - 1, Math.max(0, i)));
  }

  const h = hover !== null ? data[hover] : null;
  const tipLeft = hover !== null ? x(hover) : 0;
  const flip = tipLeft > width - 200;

  return (
    <div
      ref={ref}
      className={s.chartWrap}
      style={{ height }}
      tabIndex={0}
      role="img"
      aria-label={ariaLabel}
      onPointerMove={(e) => pick(e.clientX)}
      onPointerLeave={() => setHover(null)}
      onBlur={() => setHover(null)}
      onKeyDown={(e) => {
        if (e.key === "ArrowRight") { e.preventDefault(); setHover((v) => Math.min(n - 1, (v ?? -1) + 1)); }
        if (e.key === "ArrowLeft") { e.preventDefault(); setHover((v) => Math.max(0, (v ?? n) - 1)); }
        if (e.key === "Escape") setHover(null);
      }}
    >
      <svg width={width} height={height} aria-hidden style={{ position: "absolute", inset: 0 }}>
        <defs>
          {series.map((se) => (
            <linearGradient key={se.key} id={`${gid}-${se.key}`} x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" stopColor={se.color} stopOpacity={0.1} />
              <stop offset="100%" stopColor={se.color} stopOpacity={0} />
            </linearGradient>
          ))}
        </defs>
        {ticks.map((tk) => (
          <g key={tk}>
            <line className={tk === 0 ? s.baseline : s.gridLine} x1={pad.l} x2={width - pad.r} y1={Math.round(y(tk)) + 0.5} y2={Math.round(y(tk)) + 0.5} />
            <text className={s.axis} x={pad.l - 8} y={y(tk)} dy="0.32em" textAnchor="end">{yFormat(tk)}</text>
          </g>
        ))}
        {data.map((d, i) => (n - 1 - i) % every === 0 && (
          <text key={d.x} className={s.axis} x={x(i)} y={height - 6} textAnchor={i === 0 ? "start" : i === n - 1 ? "end" : "middle"}>{d.label ?? d.x}</text>
        ))}
        {paths.map(({ se, area }) => se.area !== false && !se.dashed && area && <path key={`a-${se.key}`} className={s.areaIn} d={area} fill={`url(#${gid}-${se.key})`} />)}
        {paths.map(({ se, line }) => (
          // Solid lines draw in from the left on load; dashed comparison lines fade in.
          <path key={`l-${se.key}-${n}`} className={se.dashed ? s.areaIn : s.drawIn} pathLength={se.dashed ? undefined : 1} d={line} fill="none" stroke={se.color} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" strokeDasharray={se.dashed ? "4 4" : undefined} opacity={se.dashed ? 0.75 : 1} />
        ))}
        {hover === null && paths.map(({ se }) => {
          // End-of-line dot on the latest value of each solid series.
          let last = -1;
          for (let k = n - 1; k >= 0; k--) { const v = data[k][se.key]; if (v !== null && v !== undefined) { last = k; break; } }
          if (last < 0 || se.dashed) return null;
          return <circle key={`end-${se.key}`} className={s.areaIn} cx={x(last)} cy={y(Number(data[last][se.key]))} r={3.5} fill={se.color} stroke="var(--bg-2)" strokeWidth={2} />;
        })}
        {hover !== null && (
          <g>
            <line className={s.cross} x1={Math.round(x(hover)) + 0.5} x2={Math.round(x(hover)) + 0.5} y1={pad.t} y2={pad.t + ih} />
            {series.map((se) => {
              const v = data[hover][se.key];
              if (v === null || v === undefined) return null;
              return <circle key={se.key} cx={x(hover)} cy={y(Number(v))} r={4} fill={se.color} stroke="var(--bg-2)" strokeWidth={2} />;
            })}
          </g>
        )}
      </svg>
      {h && (
        <div className={s.tip} style={{ left: 0, transform: `translateX(${flip ? tipLeft - 180 : tipLeft + 12}px)` }}>
          <span className={s.tipHead}>{(h.tip as string) ?? h.label ?? h.x}</span>
          {series.map((se) => {
            const v = h[se.key];
            return (
              <div key={se.key} className={s.tipRow}>
                <i className={`${s.swatch} ${se.dashed ? s.swatchDash : ""}`} style={se.dashed ? { borderColor: se.color } : { background: se.color }} />
                <span className="muted">{se.label}</span>
                <b>{v === null || v === undefined ? "—" : format(Number(v))}</b>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

/** Tiny trend line for stat tiles. Decorative: the number beside it is the data. */
export function Sparkline({ values, color = "currentColor", height = 28 }: { values: number[]; color?: string; height?: number }) {
  const W = 100;
  const max = Math.max(...values);
  const min = Math.min(0, ...values);
  const pts = values.map((v, i) => [values.length < 2 ? W / 2 : (i / (values.length - 1)) * W, 2 + (height - 4) * (1 - (v - min) / (max - min || 1))] as [number, number]);
  return (
    <svg width="100%" height={height} viewBox={`0 0 ${W} ${height}`} preserveAspectRatio="none" style={{ color, overflow: "visible" }} aria-hidden>
      <path d={monotone(pts)} fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

export type BarItem = { label: React.ReactNode; value: number; display?: string; hint?: string; href?: string; key: string };

/** Top-N list: label sits on its bar, value right-aligned (like Vercel's "Top pages"). */
export function BarList({ items, head, max }: { items: BarItem[]; head?: [string, string]; max?: number }) {
  const top = max ?? Math.max(1, ...items.map((i) => i.value));
  return (
    <div className={s.barList}>
      {head && <div className={s.barHead}><span>{head[0]}</span><span>{head[1]}</span></div>}
      {items.map((it) => {
        const inner = (
          <>
            <span className={s.barFill} style={{ width: `${Math.max(1.5, (it.value / top) * 100)}%` }} />
            <span className={s.barLabel}>{it.label}</span>
            <span className={s.barValue}>{it.display ?? it.value.toLocaleString()}{it.hint !== undefined && <small>{it.hint}</small>}</span>
          </>
        );
        return it.href
          ? <Link key={it.key} href={it.href} className={s.barRow}>{inner}</Link>
          : <div key={it.key} className={s.barRow}>{inner}</div>;
      })}
    </div>
  );
}
