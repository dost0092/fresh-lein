"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { CornerDownLeft, Download, Moon, Plus, Search, ShieldCheck, SquareTerminal, Zap, type LucideIcon } from "lucide-react";
import { allNav } from "./nav";
import s from "./palette.module.css";

type Cmd = { id: string; label: string; hint: string; icon: LucideIcon; keywords: string; run: () => void };

export const openPalette = () => window.dispatchEvent(new Event("fl-palette"));

export function CommandPalette() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [i, setI] = useState(0);
  const input = useRef<HTMLInputElement>(null);

  const commands = useMemo<Cmd[]>(() => {
    const go = (href: string) => () => router.push(href);
    return [
      { id: "new", label: "New board from a deck or URL", hint: "Canvas", icon: Plus, keywords: "start create launch drop pdf campaign", run: go("/app?new=1") },
      { id: "room", label: "Verify numbers in a Deal Room", hint: "Trust", icon: ShieldCheck, keywords: "stripe github proof", run: go("/app/room") },
      { id: "ask-inv", label: "Find investors…", hint: "Agent", icon: SquareTerminal, keywords: "raise fundraising vc angel", run: go("/app/agent?prompt=" + encodeURIComponent("Find investors for my company")) },
      { id: "ask-buy", label: "Find buyers for a deal…", hint: "Agent", icon: SquareTerminal, keywords: "real estate property cash", run: go("/app/agent?prompt=" + encodeURIComponent("Find buyers for my deal")) },
      ...allNav.map((n) => ({ id: n.href, label: `Go to ${n.label}`, hint: "Page", icon: n.icon, keywords: n.keywords ?? "", run: go(n.href) })),
      { id: "csv", label: "Export hot leads (CSV)", hint: "Export", icon: Download, keywords: "sheet excel spreadsheet download", run: go("/app/leads?export=csv") },
      { id: "pdf", label: "Download PDF report", hint: "Export", icon: Download, keywords: "print board client", run: go("/app/report") },
      { id: "upgrade", label: "Unlock more volume", hint: "Billing", icon: Zap, keywords: "upgrade pro scale", run: go("/app/billing") },
      {
        id: "theme", label: "Toggle light / dark", hint: "Theme", icon: Moon, keywords: "appearance mode", run: () => {
          const next = document.documentElement.dataset.theme === "light" ? "dark" : "light";
          document.documentElement.dataset.theme = next;
          try { localStorage.setItem("fl-theme", next); } catch { /* ignore */ }
        },
      },
    ];
  }, [router]);

  const results = useMemo(() => {
    const t = q.trim().toLowerCase();
    if (!t) return commands;
    return commands.filter((c) => `${c.label} ${c.keywords} ${c.hint}`.toLowerCase().includes(t));
  }, [q, commands]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); setOpen((o) => !o); }
      if (e.key === "Escape") setOpen(false);
    };
    const onOpen = () => setOpen(true);
    window.addEventListener("keydown", onKey);
    window.addEventListener("fl-palette", onOpen);
    return () => { window.removeEventListener("keydown", onKey); window.removeEventListener("fl-palette", onOpen); };
  }, []);

  useEffect(() => {
    if (open) { setQ(""); setI(0); setTimeout(() => input.current?.focus(), 10); }
  }, [open]);

  useEffect(() => setI(0), [q]);

  if (!open) return null;

  const run = (c: Cmd | undefined) => { if (!c) return; setOpen(false); c.run(); };

  return (
    <div className={s.backdrop} onMouseDown={() => setOpen(false)}>
      <div className={s.panel} role="dialog" aria-label="Command menu" onMouseDown={(e) => e.stopPropagation()}>
        <div className={s.inputRow}>
          <Search size={16} />
          <input
            ref={input}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search pages, actions, exports…"
            onKeyDown={(e) => {
              if (e.key === "ArrowDown") { e.preventDefault(); setI((n) => Math.min(n + 1, results.length - 1)); }
              if (e.key === "ArrowUp") { e.preventDefault(); setI((n) => Math.max(n - 1, 0)); }
              if (e.key === "Enter") { e.preventDefault(); run(results[i]); }
            }}
          />
          <span className="kbd">esc</span>
        </div>
        <div className={s.list}>
          {results.length === 0 && <div className={s.none}>Nothing found. Try “export” or “inbox”.</div>}
          {results.map((c, n) => {
            const Icon = c.icon;
            return (
              <button key={c.id} className={`${s.item} ${n === i ? s.itemOn : ""}`} onMouseEnter={() => setI(n)} onClick={() => run(c)}>
                <span className={s.icon}><Icon size={15} /></span>
                <span>{c.label}</span>
                <span className={s.hint}>{c.hint}</span>
                {n === i && <CornerDownLeft size={13} className={s.enter} />}
              </button>
            );
          })}
        </div>
        <div className={s.foot}>
          <span><span className="kbd">↑</span><span className="kbd">↓</span> move</span>
          <span><span className="kbd">↵</span> open</span>
          <span><span className="kbd">⌘</span><span className="kbd">K</span> toggle</span>
        </div>
      </div>
    </div>
  );
}
