"use client";

import { WALKTHROUGH, openWalkthrough } from "@/components/Walkthrough";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { Icon, type IconName } from "@/components/Icon";
import type { Campaign, Lead } from "@/lib/types";
import { useWorkspace } from "@/lib/workspace";
import { allNav } from "./nav";
import s from "./palette.module.css";

type Kind = "Page" | "Action" | "Campaign" | "Lead";
type Cmd = { id: string; label: string; sub?: string; kind: Kind; icon: IconName; keywords: string; run: () => void };

const RECENT = "fl-palette-recent.v1";
const GROUPS: Kind[] = ["Campaign", "Lead", "Page", "Action"];
const GROUP_LABEL: Record<Kind, string> = { Campaign: "Campaigns", Lead: "Leads", Page: "Pages", Action: "Actions" };

export const openPalette = () => window.dispatchEvent(new Event("fl-palette"));

function readRecent(): string[] {
  try { return JSON.parse(localStorage.getItem(RECENT) ?? "[]"); } catch { return []; }
}

export function CommandPalette() {
  const router = useRouter();
  const ws = useWorkspace();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [i, setI] = useState(0);
  const [recent, setRecent] = useState<string[]>([]);
  const [remote, setRemote] = useState<{ campaigns: Campaign[]; leads: Lead[] } | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const returnFocus = useRef<HTMLElement | null>(null);

  // Campaigns and leads are fetched the first time the palette opens.
  useEffect(() => {
    if (!open || remote) return;
    const get = (u: string) => fetch(u).then((r) => r.json()).then((j) => (Array.isArray(j?.data) ? j.data : [])).catch(() => []);
    Promise.all([get("/api/campaigns"), get("/api/leads")]).then(([campaigns, leads]) => setRemote({ campaigns, leads }));
  }, [open, remote]);

  const commands = useMemo<Cmd[]>(() => {
    const go = (href: string) => () => router.push(href);
    const campaigns = [...ws.campaigns, ...(remote?.campaigns ?? []).filter((r) => !ws.campaigns.some((l) => l.id === r.id))];
    return [
      { id: "walkthrough", label: "Watch how it works", sub: `${WALKTHROUGH.length} walkthrough of the app`, kind: "Action", icon: "play", keywords: "video tutorial demo help learn walkthrough guide how", run: () => openWalkthrough() },
      { id: "new", label: "New campaign on autopilot", kind: "Action", icon: "plus", keywords: "start create launch website campaign autopilot", run: go("/app/new") },
      { id: "deck", label: "Build a deck", kind: "Action", icon: "slides", keywords: "pitch deck slides brochure pdf", run: go("/app/room/deck") },
      { id: "pipeline", label: "Open the pipeline", kind: "Action", icon: "kanban", keywords: "stages interested call committed offer", run: go("/app/pipeline") },
      { id: "room", label: "Verify numbers in a Deal Room", kind: "Action", icon: "deal-room", keywords: "stripe github proof seal", run: go("/app/room") },
      { id: "ask-inv", label: "Find investors…", kind: "Action", icon: "raise", keywords: "raise fundraising vc angel", run: go("/app/new?book=raise") },
      { id: "ask-buy", label: "Find buyers for a deal…", kind: "Action", icon: "company", keywords: "real estate property cash", run: go("/app/new?book=re_buyers") },
      { id: "csv", label: "Export hot leads (CSV)", kind: "Action", icon: "export", keywords: "sheet excel spreadsheet download", run: go("/app/leads?export=csv") },
      { id: "pdf", label: "Download PDF report", kind: "Action", icon: "report", keywords: "print board client export", run: go("/app/report") },
      { id: "upgrade", label: "Unlock more volume", kind: "Action", icon: "upgrade", keywords: "upgrade pro scale billing", run: go("/app/billing") },
      {
        id: "theme", label: "Toggle light / dark", kind: "Action", icon: "moon", keywords: "appearance mode theme", run: () => {
          const next = document.documentElement.dataset.theme === "light" ? "dark" : "light";
          document.documentElement.dataset.theme = next;
          try { localStorage.setItem("fl-theme", next); } catch { /* ignore */ }
        },
      },
      ...allNav.filter((n) => !n.adminOnly).map((n): Cmd => ({ id: n.href, label: n.label, kind: "Page", icon: n.icon, keywords: n.keywords ?? "", run: go(n.href) })),
      ...campaigns.map((c): Cmd => ({ id: `c:${c.id}`, label: c.name, sub: `${c.contacted.toLocaleString()} contacted · ${c.replies} replies`, kind: "Campaign", icon: "campaign", keywords: c.status, run: go(`/app/campaigns/${c.id}`) })),
      ...(remote?.leads ?? []).map((l): Cmd => ({ id: `l:${l.id}`, label: l.name, sub: [l.title, l.company].filter(Boolean).join(" · "), kind: "Lead", icon: "people", keywords: `${l.email ?? ""} ${l.campaignName}`, run: go("/app/leads") })),
    ];
  }, [router, remote, ws.campaigns]);

  const sections = useMemo(() => {
    const t = q.trim().toLowerCase();
    if (!t) {
      const recents = recent.map((id) => commands.find((c) => c.id === id)).filter(Boolean) as Cmd[];
      return [
        ...(recents.length ? [{ title: "Recent", items: recents }] : []),
        { title: "Actions", items: commands.filter((c) => c.kind === "Action").slice(0, 5) },
        { title: "Pages", items: commands.filter((c) => c.kind === "Page") },
      ];
    }
    const hit = (c: Cmd) => `${c.label} ${c.sub ?? ""} ${c.keywords} ${c.kind}`.toLowerCase().includes(t);
    return GROUPS.map((g) => ({ title: GROUP_LABEL[g], items: commands.filter((c) => c.kind === g && hit(c)).slice(0, g === "Lead" ? 6 : 8) })).filter((g) => g.items.length);
  }, [q, commands, recent]);

  const flat = sections.flatMap((x) => x.items);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); setOpen((o) => !o); }
    };
    const onOpen = () => setOpen(true);
    window.addEventListener("keydown", onKey);
    window.addEventListener("fl-palette", onOpen);
    return () => { window.removeEventListener("keydown", onKey); window.removeEventListener("fl-palette", onOpen); };
  }, []);

  useEffect(() => {
    if (open) {
      returnFocus.current = document.activeElement as HTMLElement | null;
      setQ(""); setI(0); setRecent(readRecent());
      setTimeout(() => input.current?.focus(), 10);
    } else {
      returnFocus.current?.focus?.();
    }
  }, [open]);

  useEffect(() => setI(0), [q]);
  useEffect(() => {
    list.current?.querySelector<HTMLElement>(`[data-idx="${i}"]`)?.scrollIntoView({ block: "nearest" });
  }, [i]);

  if (!open) return null;

  const run = (c: Cmd | undefined) => {
    if (!c) return;
    const next = [c.id, ...recent.filter((x) => x !== c.id)].slice(0, 5);
    try { localStorage.setItem(RECENT, JSON.stringify(next)); } catch { /* ignore */ }
    setOpen(false);
    c.run();
  };

  let n = -1;
  return (
    <div className={s.backdrop} onMouseDown={() => setOpen(false)}>
      <div className={s.panel} role="dialog" aria-modal="true" aria-label="Command menu" onMouseDown={(e) => e.stopPropagation()}>
        <div className={s.inputRow}>
          <Icon name="search" size="md" />
          <input
            ref={input}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search campaigns, leads, pages…"
            role="combobox"
            aria-expanded="true"
            aria-controls="palette-list"
            aria-activedescendant={flat[i] ? `pal-${i}` : undefined}
            onKeyDown={(e) => {
              if (e.key === "ArrowDown") { e.preventDefault(); setI((x) => Math.min(x + 1, flat.length - 1)); }
              if (e.key === "ArrowUp") { e.preventDefault(); setI((x) => Math.max(x - 1, 0)); }
              if (e.key === "Home") { e.preventDefault(); setI(0); }
              if (e.key === "End") { e.preventDefault(); setI(flat.length - 1); }
              if (e.key === "Enter") { e.preventDefault(); run(flat[i]); }
              if (e.key === "Escape") { e.preventDefault(); setOpen(false); }
            }}
          />
          <kbd className="kbd">esc</kbd>
        </div>
        <div className={s.list} id="palette-list" role="listbox" ref={list}>
          {flat.length === 0 && <div className={s.none}>Nothing matches “{q}”. Try a campaign name, a person or “export”.</div>}
          {sections.map((sec) => (
            <div key={sec.title} role="group" aria-label={sec.title}>
              <div className={s.group}>{sec.title}</div>
              {sec.items.map((c) => {
                n += 1;
                const idx = n;
                return (
                  <div
                    key={`${sec.title}-${c.id}`} id={`pal-${idx}`} data-idx={idx} role="option" aria-selected={idx === i}
                    className={`${s.item} ${idx === i ? s.itemOn : ""}`} onMouseMove={() => setI(idx)} onClick={() => run(c)}
                  >
                    <span className={s.icon}><Icon name={c.icon} size="sm" /></span>
                    <span className={s.label}>{c.label}{c.sub && <small>{c.sub}</small>}</span>
                    <span className={s.hint}>{c.kind}</span>
                    <Icon name="enter" size="sm" className={s.enter} />
                  </div>
                );
              })}
            </div>
          ))}
        </div>
        <div className={s.foot}>
          <span><kbd className="kbd">↑</kbd><kbd className="kbd">↓</kbd> move</span>
          <span><kbd className="kbd">↵</kbd> open</span>
          <span><kbd className="kbd">⌘</kbd><kbd className="kbd">K</kbd> toggle</span>
        </div>
      </div>
    </div>
  );
}
