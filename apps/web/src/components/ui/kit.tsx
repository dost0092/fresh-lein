"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { ArrowDownRight, ArrowUpRight, CircleAlert, CircleCheck, Info, Minus, Search as SearchIcon, X } from "lucide-react";
import { Sparkline } from "./charts";
import s from "./ui.module.css";

// ── Card ──────────────────────────────────────────────────

export function Card({ title, sub, actions, footer, children, pad = true, className = "", style }: {
  title?: React.ReactNode; sub?: React.ReactNode; actions?: React.ReactNode; footer?: React.ReactNode;
  children: React.ReactNode; pad?: boolean; className?: string; style?: React.CSSProperties;
}) {
  return (
    <section className={`${s.card} ${className}`} style={style}>
      {(title || actions) && (
        <header className={s.cardHead}>
          <div className={s.cardTitle}>{title && <h3>{title}</h3>}{sub && <p>{sub}</p>}</div>
          {actions}
        </header>
      )}
      {pad ? <div className={s.cardBody}>{children}</div> : children}
      {footer && <footer className={s.cardFoot}>{footer}</footer>}
    </section>
  );
}

// ── Stat tile (optionally a tab that drives a chart) ──────

export function Delta({ value, invert = false }: { value: number | null; invert?: boolean }) {
  if (value === null || !isFinite(value)) return null;
  const flat = Math.abs(value) < 0.005;
  const good = invert ? value < 0 : value > 0;
  const cls = flat ? s.deltaFlat : good ? s.deltaUp : s.deltaDown;
  const Icon = flat ? Minus : value > 0 ? ArrowUpRight : ArrowDownRight;
  return (
    <span className={`${s.delta} ${cls}`} title="vs previous period">
      <Icon size={11} />{value > 0 ? "+" : ""}{(value * 100).toFixed(Math.abs(value) < 0.1 ? 1 : 0)}%
    </span>
  );
}

export function Stat({ label, value, delta, invertDelta, sub, spark, on, onClick, icon }: {
  label: string; value: React.ReactNode; delta?: number | null; invertDelta?: boolean; sub?: React.ReactNode;
  spark?: number[]; on?: boolean; onClick?: () => void; icon?: React.ReactNode;
}) {
  const body = (
    <>
      <span className={s.statLabel}>{icon}{label}</span>
      <span className={s.statRow}><span className={s.statValue}>{value}</span>{delta !== undefined && <Delta value={delta} invert={invertDelta} />}</span>
      {sub && <span className={s.statSub}>{sub}</span>}
      {spark && spark.length > 1 && <div className={s.statSpark}><Sparkline values={spark} color={on ? "var(--series-1)" : "var(--faint)"} /></div>}
    </>
  );
  return onClick
    ? <button type="button" role="tab" aria-selected={on} className={`${s.stat} ${on ? s.statOn : ""}`} onClick={onClick}>{body}</button>
    : <div className={s.stat}>{body}</div>;
}

export function StatRow({ children, cols = 4 }: { children: React.ReactNode; cols?: number }) {
  return <div className={s.stats} role="tablist" style={{ ["--cols" as string]: cols }}>{children}</div>;
}

// ── Controls ──────────────────────────────────────────────

export function Segmented<T extends string>({ value, options, onChange, label }: {
  value: T; options: { value: T; label: React.ReactNode }[]; onChange: (v: T) => void; label: string;
}) {
  return (
    <div className={s.seg} role="radiogroup" aria-label={label}>
      {options.map((o) => (
        <button key={o.value} type="button" role="radio" aria-checked={value === o.value} className={`${s.segBtn} ${value === o.value ? s.segOn : ""}`} onClick={() => onChange(o.value)}>{o.label}</button>
      ))}
    </div>
  );
}

export type Tone = "ok" | "warn" | "danger" | "neutral";

export function StatusDot({ tone, label, pulse }: { tone: Tone; label: React.ReactNode; pulse?: boolean }) {
  return <span className={s.status}><i className={`${s.statusDot} ${s[`tone-${tone}`]} ${pulse ? s.pulse : ""}`} />{label}</span>;
}

export function Meter({ value, max, warnAt = 0.8 }: { value: number; max: number; warnAt?: number }) {
  const r = max > 0 ? value / max : 0;
  return (
    <div className={`${s.meter} ${r >= 1 ? s.meterDanger : r >= warnAt ? s.meterWarn : ""}`} role="meter" aria-valuenow={value} aria-valuemin={0} aria-valuemax={max}>
      <span style={{ width: `${Math.min(100, r * 100)}%` }} />
    </div>
  );
}

export function Skeleton({ w = "100%", h = 14, r }: { w?: number | string; h?: number | string; r?: number }) {
  return <div className="skel" style={{ width: w, height: h, borderRadius: r }} />;
}

export function Empty({ icon, title, children, action }: { icon?: React.ReactNode; title: string; children?: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className={s.empty}>
      {icon && <div className={s.emptyIcon}>{icon}</div>}
      <h3>{title}</h3>
      {children && <p>{children}</p>}
      {action}
    </div>
  );
}

export function Avatar({ name, size = 28 }: { name: string; size?: number }) {
  const ini = name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]?.toUpperCase()).join("") || "?";
  return <span className={s.avatar} style={{ width: size, height: size, fontSize: Math.round(size * 0.38) }} aria-hidden>{ini}</span>;
}

/** Search field; "/" focuses it from anywhere on the page. */
export function Search({ value, onChange, placeholder = "Search…" }: { value: string; onChange: (v: string) => void; placeholder?: string }) {
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      if (e.key === "/" && !/input|textarea|select/i.test(el.tagName) && !el.isContentEditable) { e.preventDefault(); ref.current?.focus(); }
    };
    window.addEventListener("keydown", on);
    return () => window.removeEventListener("keydown", on);
  }, []);
  return (
    <label className={s.search}>
      <SearchIcon size={14} />
      <input ref={ref} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} onKeyDown={(e) => { if (e.key === "Escape") { onChange(""); ref.current?.blur(); } }} />
      {!value && <span className="kbd">/</span>}
    </label>
  );
}

// ── Toasts ────────────────────────────────────────────────

type Toast = { id: number; title: string; body?: string; tone: "ok" | "info" | "danger" };
const ToastCtx = createContext<(t: Omit<Toast, "id">) => void>(() => {});
export const useToast = () => useContext(ToastCtx);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<Toast[]>([]);
  const close = useCallback((id: number) => setItems((l) => l.filter((t) => t.id !== id)), []);
  const push = useCallback((t: Omit<Toast, "id">) => {
    const id = Date.now() + Math.random();
    setItems((l) => [...l.slice(-2), { ...t, id }]);
    setTimeout(() => close(id), 4200);
  }, [close]);
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div className={s.toasts} role="status" aria-live="polite">
        {items.map((t) => (
          <div key={t.id} className={s.toast}>
            <span className={s.toastIcon} style={{ color: t.tone === "ok" ? "var(--ok)" : t.tone === "danger" ? "var(--danger)" : "var(--muted)" }}>
              {t.tone === "ok" ? <CircleCheck size={16} /> : t.tone === "danger" ? <CircleAlert size={16} /> : <Info size={16} />}
            </span>
            <div><b>{t.title}</b>{t.body && <p>{t.body}</p>}</div>
            <button className={s.toastClose} onClick={() => close(t.id)} aria-label="Dismiss"><X size={14} /></button>
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}

export { s as ui };
