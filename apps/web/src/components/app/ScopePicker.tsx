"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { Icon, type IconName } from "@/components/Icon";
import s from "./scope.module.css";

export type Option = { id: string; label: string; hint?: string };
export type Group = { label: string; options: Option[] };

/**
 * A compact picker that lives in the composer: a chip that opens a searchable list,
 * grouped so the important options come first. Arrow keys move, Enter picks, Esc closes.
 */
export function ScopePicker({ icon, placeholder, anyLabel, groups, value, onChange, search }: {
  icon: IconName; placeholder: string; anyLabel: string; groups: Group[];
  value: Option | null; onChange: (o: Option | null) => void; search: string;
}) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [active, setActive] = useState(0);
  const wrap = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const id = useId();

  const shown = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const anyGroup: Group = { label: "", options: [{ id: "", label: anyLabel }] };
    const gs = needle
      ? [{ label: "Results", options: groups.flatMap((g) => g.options).filter((o) => o.label.toLowerCase().includes(needle) || o.id.toLowerCase() === needle) }]
      : [anyGroup, ...groups];
    return gs.filter((g) => g.options.length);
  }, [q, groups, anyLabel]);
  const flat = useMemo(() => shown.flatMap((g) => g.options), [shown]);

  useEffect(() => { setActive(0); }, [q]);
  useEffect(() => {
    if (!open) return;
    requestAnimationFrame(() => input.current?.focus());
    const down = (e: PointerEvent) => { if (!wrap.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("pointerdown", down);
    return () => document.removeEventListener("pointerdown", down);
  }, [open]);
  useEffect(() => {
    list.current?.querySelector<HTMLElement>(`[data-i="${active}"]`)?.scrollIntoView({ block: "nearest" });
  }, [active]);

  const pick = (o: Option) => { onChange(o.id ? o : null); setOpen(false); setQ(""); };
  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") { e.preventDefault(); setActive((i) => Math.min(flat.length - 1, i + 1)); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setActive((i) => Math.max(0, i - 1)); }
    else if (e.key === "Enter") { e.preventDefault(); if (flat[active]) pick(flat[active]); }
    else if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); setOpen(false); }
  };

  let i = -1;
  return (
    <div className={s.wrap} ref={wrap}>
      <button type="button" className={s.chip} data-set={Boolean(value)} aria-haspopup="listbox" aria-expanded={open} onClick={() => setOpen((v) => !v)}>
        <Icon name={icon} size="sm" />
        <span className={s.chipLabel}>{value?.label ?? placeholder}</span>
        <Icon name="chevron-down" size="xs" className={s.chev} />
      </button>
      {open && (
        <div className={s.pop}>
          <div className={s.searchRow}>
            <Icon name="search" size="sm" />
            <input ref={input} value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={onKey} placeholder={search}
              role="combobox" aria-expanded="true" aria-controls={id} aria-activedescendant={flat[active] ? `${id}-${active}` : undefined} aria-label={search} />
          </div>
          <div className={s.list} id={id} role="listbox" ref={list}>
            {shown.map((g) => (
              <div key={g.label || "any"} role="group" aria-label={g.label || anyLabel}>
                {g.label && <div className={s.group}>{g.label}</div>}
                {g.options.map((o) => {
                  i += 1;
                  const n = i;
                  const on = (value?.id ?? "") === o.id;
                  return (
                    <div key={`${g.label}-${o.id}`} id={`${id}-${n}`} data-i={n} role="option" aria-selected={on}
                      className={s.opt} data-active={n === active} onPointerMove={() => setActive(n)} onClick={() => pick(o)}>
                      <span>{o.label}</span>
                      {o.hint && <small>{o.hint}</small>}
                      {on && <Icon name="check" size="sm" className={s.tick} />}
                    </div>
                  );
                })}
              </div>
            ))}
            {!flat.length && <p className={s.empty}>No match. Try another name.</p>}
          </div>
        </div>
      )}
    </div>
  );
}
