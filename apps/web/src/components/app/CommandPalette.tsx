"use client";

import { WALKTHROUGH, openWalkthrough } from "@/components/Walkthrough";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { Icon, type IconName } from "@/components/Icon";
import { sampleFor } from "@/lib/sample";
import { accountIsEmpty, sampleHidden } from "@/lib/sampleClient";
import type { Campaign, Lead, Reply } from "@/lib/types";
import { useWorkspace } from "@/lib/workspace";
import { allNav } from "./nav";
import { useAccount } from "./useAccount";
import { openGuide } from "./Guide";
import { openShortcuts } from "./Shortcuts";
import { SETTINGS } from "./settingsIndex";
import { chooseTheme } from "@/components/ThemeToggle";
import s from "./palette.module.css";

type Kind = "Help" | "Page" | "Action" | "Campaign" | "Lead" | "Setting";
type Cmd = { id: string; label: string; sub?: string; kind: Kind; icon: IconName; keywords: string; run: () => void };

const RECENT = "fl-palette-recent.v1";
const GROUPS: Kind[] = ["Campaign", "Lead", "Page", "Action", "Setting", "Help"];
const GROUP_LABEL: Record<Kind, string> = { Campaign: "Campaigns", Lead: "People", Page: "Navigation", Action: "Quick actions", Setting: "Settings", Help: "Help" };

const shortcuts: Record<string, string> = {
  "/app": "A", "/app/campaigns": "C", "/app/inbox": "I",
  "/app/pipeline": "P", "/app/leads": "L", "/app/settings": "S",
  "/app/billing": "B", "/app/room": "D", "/app/analytics": "R",
};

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
  const [remote, setRemote] = useState<{ campaigns: Campaign[]; leads: Lead[]; replies: Reply[] } | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const { account } = useAccount();
  const [modifier, setModifier] = useState("⌘");
  useEffect(() => { if (!/Mac|iPhone|iPad|iPod/.test(navigator.platform)) setModifier("Ctrl"); }, []);

  const [searchStatus, setSearchStatus] = useState<"loading" | "ready" | "partial">("loading");
  useEffect(() => {
    if (!open) return;
    // Refresh on open so new replies and campaigns can be found without reloading the app.
    const controller = new AbortController();
    let partial = false;
    const get = async <T,>(endpoint: string): Promise<T[]> => {
      try {
        // The sample workspace is searchable too, so what is on screen can always be found.
        const res = await fetch(endpoint, { signal: controller.signal });
        if (res.ok) {
          const data = (await res.json())?.data;
          if (Array.isArray(data)) {
            const example = data.length || sampleHidden() ? undefined : sampleFor(endpoint);
            return example !== undefined && await accountIsEmpty() ? example as T[] : data;
          }
        }
      } catch { /* Navigation remains available if either request fails. */ }
      partial = true;
      return [];
    };
    setSearchStatus("loading");
    Promise.all([get<Campaign>("/api/campaigns"), get<Lead>("/api/leads"), get<Reply>("/api/inbox")]).then(([campaigns, leads, replies]) => {
      if (controller.signal.aborted) return;
      setRemote({ campaigns, leads, replies });
      setSearchStatus(partial ? "partial" : "ready");
    });
    return () => controller.abort();
  }, [open]);

  const commands = useMemo<Cmd[]>(() => {
    const go = (href: string) => () => router.push(href);
    const campaigns = [...ws.campaigns, ...(remote?.campaigns ?? []).filter((r) => !ws.campaigns.some((l) => l.id === r.id))];
    return [
      { id: "walkthrough", label: "Watch how it works", sub: `${WALKTHROUGH.length} walkthrough of the app`, kind: "Help", icon: "play", keywords: "video tutorial demo help learn walkthrough guide how", run: () => openWalkthrough() },
      { id: "new", label: "New campaign", kind: "Action", icon: "plus", keywords: "start create launch website campaign autopilot", run: go("/app/new") },
      { id: "deck", label: "Build a deck", kind: "Action", icon: "slides", keywords: "pitch deck slides brochure pdf", run: go("/app/room/deck") },
      { id: "pipeline", label: "Open the pipeline", kind: "Action", icon: "kanban", keywords: "stages interested call committed offer", run: go("/app/pipeline") },
      { id: "room", label: "Verify numbers in a data room", kind: "Action", icon: "deal-room", keywords: "stripe github proof seal", run: go("/app/room") },
      { id: "voice", label: "Find customers", kind: "Action", icon: "target", keywords: "voice dental demo calls", run: go("/app/new?book=customers") },
      { id: "csv", label: "Export interested people (CSV)", kind: "Action", icon: "export", keywords: "sheet excel spreadsheet download", run: go("/app/leads?export=csv") },
      { id: "pdf", label: "Download PDF report", kind: "Action", icon: "report", keywords: "print board client export", run: go("/app/report") },
      { id: "upgrade", label: "Add emails", kind: "Action", icon: "upgrade", keywords: "upgrade pro scale billing", run: go("/app/billing#emails") },
      {
        id: "theme", label: "Switch theme", kind: "Action", icon: "moon", keywords: "appearance mode theme", run: () => {
          chooseTheme(document.documentElement.dataset.theme === "light" ? "dark" : "light");
        },
      },
      { id: "guide", label: "Open the setup guide", kind: "Help", icon: "info", keywords: "get started onboarding tutorial help", run: openGuide },
      { id: "shortcuts", label: "Keyboard shortcuts", kind: "Help", icon: "command", keywords: "keys hotkeys commands", run: openShortcuts },
      { id: "team", label: "Talk to the team", kind: "Help", icon: "calendar", keywords: "book demo support", run: go("/demo") },
      {
        id: "logout", label: "Log out", kind: "Action", icon: "logout", keywords: "logout sign out",
        run: () => document.querySelector<HTMLFormElement>("#workspace-logout")?.requestSubmit(),
      },
      ...allNav.filter((n) => !n.adminOnly || account.operator).map((n): Cmd => ({ id: n.href, label: n.label, kind: "Page", icon: n.icon, keywords: n.keywords ?? "", run: go(n.href) })),
      ...SETTINGS.map((x): Cmd => ({ id: `set:${x.tab}:${x.label}`, label: x.label, kind: "Setting", icon: "settings", keywords: x.keywords, run: go(`/app/settings?tab=${x.tab}`) })),
      ...campaigns.map((c): Cmd => ({ id: `c:${c.id}`, label: c.name, sub: `${c.contacted.toLocaleString()} contacted · ${c.replies} replies`, kind: "Campaign", icon: "campaign", keywords: c.status, run: go(`/app/campaigns/${c.id}`) })),
      ...(remote?.leads ?? []).map((l): Cmd => ({ id: `l:${l.id}`, label: l.name, sub: [l.title, l.company].filter(Boolean).join(" · "), kind: "Lead", icon: "people", keywords: `${l.email ?? ""} ${l.campaignName}`, run: go(remote?.replies.some((r) => r.id === l.id) ? `/app/inbox?id=${encodeURIComponent(l.id)}` : "/app/leads") })),
      ...(remote?.replies ?? []).filter((r) => !r.locked && !remote?.leads.some((l) => l.id === r.id || (l.email && l.email === r.email))).map((r): Cmd => ({ id: `l:${r.id}`, label: r.name, sub: [r.title, r.company].filter(Boolean).join(" · "), kind: "Lead", icon: "people", keywords: `${r.email ?? ""} ${r.campaignName}`, run: go(`/app/inbox?id=${encodeURIComponent(r.id)}`) })),
    ];
  }, [router, remote, ws.campaigns, account.operator, account.signedIn]);

  const sections = useMemo(() => {
    const t = q.trim().toLowerCase();
    if (!t) {
      const recents = recent.map((id) => commands.find((c) => c.id === id)).filter(Boolean) as Cmd[];
      return [
        ...(recents.length ? [{ title: "Recent", items: recents }] : []),
        ...(["Page", "Help", "Action"] as const).map(kind => ({
          title: GROUP_LABEL[kind], items: commands.filter(c => c.kind === kind && !recents.includes(c)),
        })).filter(section => section.items.length),
      ];
    }
    const hit = (c: Cmd) => `${c.id} ${c.label} ${c.sub ?? ""} ${c.keywords} ${c.kind}`.toLowerCase().includes(t);
    return GROUPS.map((g) => ({ title: GROUP_LABEL[g], items: commands.filter((c) => c.kind === g && hit(c)).slice(0, g === "Lead" ? 6 : 20) })).filter((g) => g.items.length);
  }, [q, commands, recent]);

  const flat = sections.flatMap((x) => x.items);

  useEffect(() => {
    let prefixAt = -Infinity;
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.isComposing || e.repeat || e.altKey) return;
      if (!open && document.querySelector('[role="dialog"]:not([inert]), dialog[open]')) return;
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (open) dialog.current?.close();
        setOpen(!open);
        return;
      }
      if (open) return;
      if ((e.metaKey || e.ctrlKey) && e.key === ",") {
        e.preventDefault();
        router.push("/app/settings");
        return;
      }
      const target = e.target;
      if (e.metaKey || e.ctrlKey || (target instanceof HTMLElement && (target.isContentEditable || target.closest('input,textarea,select,[role="menu"],[role="textbox"]')))) {
        prefixAt = -Infinity;
        return;
      }
      const key = e.key.toUpperCase();
      const prefixed = performance.now() - prefixAt < 1200;
      prefixAt = key === "G" ? performance.now() : -Infinity;
      const path = prefixed ? Object.keys(shortcuts).find(href => shortcuts[href] === key)
        : key === "C" ? "/app/new" : undefined;
      if (path) { e.preventDefault(); router.push(path); }
    };
    const onOpen = () => setOpen(true);
    window.addEventListener("keydown", onKey);
    window.addEventListener("fl-palette", onOpen);
    return () => { window.removeEventListener("keydown", onKey); window.removeEventListener("fl-palette", onOpen); };
  }, [open, router]);

  useEffect(() => {
    const panel = dialog.current;
    if (!open || !panel) return;
    setQ(""); setI(0); setRecent(readRecent());
    panel.showModal();
    input.current?.focus();
    return () => panel.close();
  }, [open]);

  useEffect(() => setI(0), [q, remote]);
  useEffect(() => {
    list.current?.querySelector<HTMLElement>(`[data-idx="${i}"]`)?.scrollIntoView({ block: "nearest" });
  }, [i]);

  if (!open) return null;

  const close = () => {
    dialog.current?.close();
    setOpen(false);
  };

  const run = (c: Cmd | undefined) => {
    if (!c) return;
    const next = [c.id, ...recent.filter((x) => x !== c.id)].slice(0, 5);
    try { if (c.id !== "logout") localStorage.setItem(RECENT, JSON.stringify(next)); } catch { /* ignore */ }
    close();
    c.run();
  };

  let n = -1;
  return (
    <dialog ref={dialog} role="dialog" className={s.backdrop} aria-label="Command menu" onCancel={() => setOpen(false)} onMouseDown={close}>
      <div onMouseDown={(e) => e.stopPropagation()}>
        <div className={s.inputRow}>
          <Icon name="search" size="md" />
          <input
            ref={input}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search by name, ID or action"
            aria-label="Search by name, ID or action"
            role="combobox"
            aria-expanded="true"
            aria-controls="palette-list"
            aria-activedescendant={flat[i] ? `pal-${i}` : undefined}
            onKeyDown={(e) => {
              if (e.nativeEvent.isComposing) return;
              if (flat.length && e.key === "ArrowDown") { e.preventDefault(); setI((x) => Math.min(x + 1, flat.length - 1)); }
              if (e.key === "ArrowUp") { e.preventDefault(); setI((x) => Math.max(x - 1, 0)); }
              if (e.key === "Home") { e.preventDefault(); setI(0); }
              if (flat.length && e.key === "End") { e.preventDefault(); setI(flat.length - 1); }
              if (e.key === "Enter") { e.preventDefault(); run(flat[i]); }
              if (e.key === "Escape") { e.preventDefault(); close(); }
            }}
          />
          <kbd className="kbd">esc</kbd>
        </div>
        <div className={s.list} id="palette-list" role="listbox" aria-label="Search results" ref={list}>
          {q.trim() && searchStatus !== "ready" && (
            <div className={s.notice} role="status">
              {searchStatus === "loading" ? "Searching campaigns and leads…" : "Some campaigns or leads couldn’t load. Reopen search to retry."}
            </div>
          )}
          {flat.length === 0 && searchStatus === "ready" && <div className={s.none} role="status">Nothing matches “{q}”. Try a campaign name, a person or “export”.</div>}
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
                    <span className={s.label}><span>{c.kind === "Page" && "Go to "}<b>{c.label}</b></span>{c.sub && <small>{c.sub}</small>}</span>
                    <span className={s.hint}>
                      {c.id === "shortcuts" ? <kbd>?</kbd> : shortcuts[c.id] ? <><kbd>G</kbd><kbd>{shortcuts[c.id]}</kbd></> : c.id === "new" ? <kbd>C</kbd> : null}
                    </span>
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
          <span><kbd className="kbd">{modifier}</kbd><kbd className="kbd">K</kbd> toggle</span>
        </div>
      </div>
    </dialog>
  );
}
