"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { Icon } from "@/components/Icon";
import s from "./select.module.css";

export type SelectOption = readonly [value: string, label: string];

/**
 * The one dropdown, on the site and in the app. Focus stays on the button and the arrow keys move
 * through the list, as with a native select. Do not put it inside a <label>: use `label` instead.
 */
export function Select({ label, value, options, onChange, icon, size = "sm", plain, disabled, className = "" }: {
  label: string; value: string; options: readonly SelectOption[]; onChange: (value: string) => void;
  /** Shown before the chosen option. */
  icon?: React.ReactNode;
  size?: "sm" | "md";
  /** No border until hovered, for use inside table rows. */
  plain?: boolean;
  disabled?: boolean; className?: string;
}) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [at, setAt] = useState(0);
  const button = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const typed = useRef({ text: "", time: 0 });
  const chosen = options.findIndex(([v]) => v === value);

  function show() { setAt(Math.max(0, chosen)); setOpen(true); }
  function pick(i: number) {
    setOpen(false);
    button.current?.focus();
    if (options[i] && options[i][0] !== value) onChange(options[i][0]);
  }

  // The list sits in the top layer, so no scroller or dialog can clip it.
  useLayoutEffect(() => {
    const el = list.current, from = button.current;
    if (!open || !el || !from) return;
    el.showPopover();
    const r = from.getBoundingClientRect();
    el.style.minWidth = `${Math.max(r.width, 160)}px`;
    const below = innerHeight - r.bottom - 12, above = r.top - 12;
    const up = below < Math.min(el.scrollHeight, 240) && above > below;
    el.style.maxHeight = `${Math.min(340, up ? above : below)}px`;
    el.style.top = up ? "auto" : `${r.bottom + 6}px`;
    el.style.bottom = up ? `${innerHeight - r.top + 6}px` : "auto";
    el.style.left = `${Math.max(8, Math.min(r.left, innerWidth - el.offsetWidth - 8))}px`;
    return () => { if (el.isConnected) el.hidePopover(); };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const away = (e: Event) => {
      const t = e.target as Node;
      if (!list.current?.contains(t) && !button.current?.contains(t)) setOpen(false);
    };
    const close = () => setOpen(false);
    document.addEventListener("pointerdown", away);
    document.addEventListener("scroll", away, true);
    addEventListener("resize", close);
    return () => {
      document.removeEventListener("pointerdown", away);
      document.removeEventListener("scroll", away, true);
      removeEventListener("resize", close);
    };
  }, [open]);

  useEffect(() => {
    if (open) list.current?.children[at]?.scrollIntoView({ block: "nearest" });
  }, [open, at]);

  function onKey(e: React.KeyboardEvent) {
    const last = options.length - 1;
    if (e.key === "Tab") { setOpen(false); return; }
    if (e.key === "Escape") { if (open) { e.preventDefault(); e.stopPropagation(); setOpen(false); } return; }
    if (e.key === "Enter" || (e.key === " " && Date.now() - typed.current.time > 700)) {
      e.preventDefault();
      if (open) pick(at); else show();
      return;
    }
    const to = { ArrowDown: Math.min(last, at + 1), ArrowUp: Math.max(0, at - 1), Home: 0, End: last, PageDown: Math.min(last, at + 8), PageUp: Math.max(0, at - 8) }[e.key];
    if (to !== undefined) {
      e.preventDefault();
      if (open) setAt(to); else show();
      return;
    }
    if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
      // Keep page shortcuts (j, k, c) from firing while someone types to find an option.
      e.preventDefault(); e.stopPropagation();
      const now = Date.now();
      typed.current = { text: (now - typed.current.time > 700 ? "" : typed.current.text) + e.key.toLowerCase(), time: now };
      const hit = options.findIndex(([, text]) => text.toLowerCase().startsWith(typed.current.text));
      const near = hit >= 0 ? hit : options.findIndex(([, text]) => text.toLowerCase().includes(typed.current.text));
      if (near >= 0) { setAt(near); setOpen(true); }
    }
  }

  return (
    <span className={`${s.wrap} ${className}`}>
      <button ref={button} type="button" role="combobox" className={s.button} data-size={size} data-plain={plain || undefined}
        aria-label={label} aria-haspopup="listbox" aria-expanded={open} aria-controls={`${id}-list`}
        aria-activedescendant={open ? `${id}-${at}` : undefined} disabled={disabled}
        onClick={() => open ? setOpen(false) : show()} onKeyDown={onKey}>
        {icon}
        <span className={s.value}>{options[chosen]?.[1] ?? "Choose"}</span>
        <Icon name="chevron-down" size="xs" className={s.chevron} />
      </button>
      <ul ref={list} id={`${id}-list`} role="listbox" aria-label={label} popover="manual" className={s.list}>
        {open && options.map(([v, text], i) => (
          <li key={v} id={`${id}-${i}`} role="option" aria-selected={i === chosen} data-at={i === at || undefined}
            onPointerMove={() => { if (i !== at) setAt(i); }} onClick={() => pick(i)}>
            <span>{text}</span>
            {i === chosen && <Icon name="check" size="sm" />}
          </li>
        ))}
      </ul>
    </span>
  );
}
