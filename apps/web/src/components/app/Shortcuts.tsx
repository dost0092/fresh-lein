"use client";

import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/Icon";
import s from "./shortcuts.module.css";

const EVENT = "fl-shortcuts";
export const openShortcuts = () => window.dispatchEvent(new Event(EVENT));

/** `mod` stands for ⌘ or Ctrl. */
const GROUPS: { title: string; keys: [label: string, ...keys: string[]][] }[] = [
  { title: "Anywhere", keys: [["Search", "mod", "K"], ["New campaign", "C"], ["Hide or show the sidebar", "mod", "B"], ["Settings", "mod", ","], ["This list", "?"]] },
  { title: "Inbox", keys: [["Next conversation", "J"], ["Previous conversation", "K"], ["Go to your reply", "R"], ["Send", "mod", "↵"]] },
  { title: "Press G, then", keys: [["Autopilot", "A"], ["Campaigns", "C"], ["Inbox", "I"], ["Pipeline", "P"], ["Interested", "L"], ["Data Room", "D"], ["Analytics", "R"], ["Plan & billing", "B"], ["Settings", "S"]] },
];

export function Shortcuts() {
  const [open, setOpen] = useState(false);
  const [mod, setMod] = useState("⌘");
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => { if (!/Mac|iPhone|iPad|iPod/.test(navigator.platform)) setMod("Ctrl"); }, []);
  useEffect(() => {
    const show = () => setOpen(true);
    const key = (e: KeyboardEvent) => {
      if (e.key !== "?" || e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey) return;
      const at = e.target as HTMLElement;
      if (at.isContentEditable || /input|textarea|select/i.test(at.tagName) || document.querySelector('[role="dialog"]:not([inert]), dialog[open]')) return;
      e.preventDefault(); setOpen(true);
    };
    window.addEventListener(EVENT, show);
    window.addEventListener("keydown", key);
    return () => { window.removeEventListener(EVENT, show); window.removeEventListener("keydown", key); };
  }, []);
  useEffect(() => { if (open && !dialog.current?.open) dialog.current?.showModal(); }, [open]);
  if (!open) return null;
  return (
    <dialog ref={dialog} className={s.dialog} aria-labelledby="shortcuts-title" onClose={() => setOpen(false)}
      onClick={(e) => { if (e.target === e.currentTarget) dialog.current?.close(); }}>
      <div className={s.inner}>
        <header>
          <h2 id="shortcuts-title">Keyboard shortcuts</h2>
          <button type="button" className="btn btn-quiet btn-sm btn-icon" onClick={() => dialog.current?.close()} aria-label="Close"><Icon name="x" size="md" /></button>
        </header>
        <div className={s.groups}>
          {GROUPS.map((g) => (
            <section key={g.title}>
              <h3>{g.title}</h3>
              <dl>{g.keys.map(([label, ...keys]) => (
                <div key={label}><dt>{label}</dt><dd>{keys.map((k) => <kbd key={k}>{k === "mod" ? mod : k}</kbd>)}</dd></div>
              ))}</dl>
            </section>
          ))}
        </div>
      </div>
    </dialog>
  );
}
