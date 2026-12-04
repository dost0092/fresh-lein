"use client";

import Link from "next/link";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Icon } from "@/components/Icon";
import type { IconName } from "@/components/icons";
import { ArrowIcon } from "@/components/ArrowIcon";
import { Logo } from "@/components/Logo";
import { ThemeToggle } from "@/components/ThemeToggle";
import { solutions } from "@/lib/site";
import s from "./marketing.module.css";

type Item = { href: string; title: string; sub: string; icon: IconName };
type MenuDef = { id: string; label: string; items: Item[]; foot?: { href: string; label: string } };

const CASE_ICON: Record<string, IconName> = { fundraising: "raise", "real-estate": "home", sales: "target", agencies: "partners" };

// Dropdowns share one panel: moving between triggers slides and resizes it instead of
// closing and reopening. Add a menu here and it just works.
const MENUS: MenuDef[] = [
  {
    id: "product", label: "Product",
    items: [
      { href: "/app/agent", title: "Agent", sub: "Say who you need. It plans, finds and writes.", icon: "agent" },
      { href: "/app", title: "Canvas", sub: "Drop a deck and see real matches.", icon: "canvas" },
      { href: "/app/inbox", title: "Inbox", sub: "Replies sorted, answers drafted.", icon: "inbox" },
      { href: "/app/room", title: "Deal Room", sub: "Prove your numbers to investors.", icon: "deal-room" },
    ],
    foot: { href: "/#capabilities", label: "See every capability" },
  },
  {
    id: "cases", label: "Use cases",
    items: solutions.map((x) => ({ href: `/solutions/${x.slug}`, title: x.name, sub: x.short, icon: CASE_ICON[x.slug] ?? "target" })),
    foot: { href: "/app/agent", label: "Something else? Describe it to the agent" },
  },
  {
    id: "resources", label: "Resources",
    items: [
      { href: "/book", title: "Book a call", sub: "30 minutes with the team.", icon: "calendar" },
      { href: "/app/integrations#mcp", title: "Integrations & MCP", sub: "Run FreshLien from Claude or Cursor.", icon: "integrations" },
      { href: "/#frustrations", title: "Why FreshLien", sub: "The outreach problems it solves.", icon: "success" },
      { href: "/privacy", title: "Privacy & data", sub: "What we store and why.", icon: "shield" },
    ],
  },
];
const LINKS = [{ href: "/pricing", label: "Pricing" }];

const OPEN_DELAY = 80;
const CLOSE_DELAY = 150;

function Chevron() {
  return (
    <svg className={s.chev} width="10" height="10" viewBox="0 0 10 10" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M2 3.75l3 3 3-3" />
    </svg>
  );
}

export function Nav() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState<string | null>(null);
  const [geo, setGeo] = useState<{ x: number; w: number; h: number } | null>(null);
  const [morph, setMorph] = useState(false);
  const [sheet, setSheet] = useState(false);

  const timer = useRef<number | undefined>(undefined);
  const openedBy = useRef<"hover" | "click" | "key" | null>(null);
  const groupRef = useRef<HTMLDivElement>(null);
  const headerRef = useRef<HTMLElement>(null);
  const burgerRef = useRef<HTMLButtonElement>(null);
  const triggers = useRef<Record<string, HTMLButtonElement | null>>({});
  const sections = useRef<Record<string, HTMLDivElement | null>>({});

  const clear = () => window.clearTimeout(timer.current);
  const later = (fn: () => void, ms: number) => { clear(); timer.current = window.setTimeout(fn, ms); };
  const show = (id: string, via: "hover" | "click" | "key") => { clear(); openedBy.current = via; setOpen(id); };
  const hide = (refocus = false) => {
    clear();
    if (refocus && open) triggers.current[open]?.focus();
    setOpen(null);
  };

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Panel geometry: under the active trigger, sized to its content, kept inside the pill's right edge.
  const prevOpen = useRef<string | null>(null);
  useLayoutEffect(() => {
    if (open) {
      const t = triggers.current[open];
      const sec = sections.current[open];
      const group = groupRef.current;
      if (t && sec && group) {
        const x = Math.min(t.offsetLeft - 8, group.offsetWidth - sec.offsetWidth);
        setGeo({ x, w: sec.offsetWidth, h: sec.offsetHeight });
      }
      setMorph(prevOpen.current !== null && prevOpen.current !== open);
    }
    prevOpen.current = open;
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => { if (!groupRef.current?.contains(e.target as Node)) hide(); };
    const onScroll = () => hide();
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") hide(true); };
    document.addEventListener("pointerdown", onDown);
    window.addEventListener("scroll", onScroll, { passive: true });
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      window.removeEventListener("scroll", onScroll);
      document.removeEventListener("keydown", onKey);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  useEffect(() => {
    if (!sheet) return;
    const top = headerRef.current?.getBoundingClientRect().bottom ?? 64;
    document.documentElement.style.setProperty("--sheet-top", `${Math.max(0, Math.round(top))}px`);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") { setSheet(false); burgerRef.current?.focus(); } };
    const mq = window.matchMedia("(min-width: 1001px)");
    const onMq = () => { if (mq.matches) setSheet(false); };
    document.addEventListener("keydown", onKey);
    mq.addEventListener("change", onMq);
    return () => {
      document.body.style.overflow = prev;
      document.removeEventListener("keydown", onKey);
      mq.removeEventListener("change", onMq);
    };
  }, [sheet]);

  function focusItem(id: string, which: "first" | "last" | 1 | -1) {
    const items = Array.from(sections.current[id]?.querySelectorAll<HTMLAnchorElement>("a") ?? []);
    if (!items.length) return;
    const at = items.indexOf(document.activeElement as HTMLAnchorElement);
    const next = which === "first" ? 0 : which === "last" ? items.length - 1 : (at + which + items.length) % items.length;
    items[next].focus({ preventScroll: true });
  }

  const close = () => setSheet(false);

  return (
    <>
      <header ref={headerRef} className={`${s.nav} ${scrolled || sheet ? s.navScrolled : ""}`}>
        <div className={`container ${s.navInner}`}>
          <Logo />
          <div className={s.navRight}>
            <ThemeToggle className={`btn btn-quiet ${s.iconBtn}`} />
            <nav className={s.pill} aria-label="Main">
              <div
                ref={groupRef}
                className={s.navGroup}
                onPointerLeave={(e) => {
                  if (e.pointerType !== "mouse") return;
                  if (open) later(() => setOpen(null), CLOSE_DELAY); else clear();
                }}
                onBlur={(e) => { if (open && !e.currentTarget.contains(e.relatedTarget as Node)) setOpen(null); }}
              >
                {MENUS.map((m) => (
                  <button
                    key={m.id}
                    ref={(el) => { triggers.current[m.id] = el; }}
                    type="button"
                    className={`${s.navLink} ${open === m.id ? s.navLinkOn : ""}`}
                    aria-haspopup="true"
                    aria-expanded={open === m.id}
                    aria-controls={`menu-${m.id}`}
                    onPointerEnter={(e) => {
                      if (e.pointerType !== "mouse") return;
                      if (open) show(m.id, "hover");
                      else later(() => show(m.id, "hover"), OPEN_DELAY);
                    }}
                    onClick={() => {
                      if (open === m.id && openedBy.current === "hover") { openedBy.current = "click"; return; }
                      if (open === m.id) hide(); else show(m.id, "click");
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "ArrowDown") {
                        e.preventDefault();
                        show(m.id, "key");
                        requestAnimationFrame(() => requestAnimationFrame(() => focusItem(m.id, "first")));
                      }
                    }}
                  >
                    {m.label} <Chevron />
                  </button>
                ))}
                {LINKS.map((l) => (
                  <Link
                    key={l.href}
                    href={l.href}
                    className={s.navLink}
                    onPointerEnter={(e) => {
                      if (e.pointerType !== "mouse") return;
                      if (open) later(() => setOpen(null), CLOSE_DELAY); else clear();
                    }}
                  >
                    {l.label}
                  </Link>
                ))}

                <div
                  className={s.menuWrap}
                  data-open={open ? "true" : "false"}
                  data-morph={morph ? "true" : "false"}
                  style={geo ? ({ "--x": `${geo.x}px`, "--w": `${geo.w}px`, "--h": `${geo.h}px` } as React.CSSProperties) : undefined}
                  onPointerEnter={() => { if (open) clear(); }}
                >
                  <div className={s.menu}>
                    {MENUS.map((m) => (
                      <div
                        key={m.id}
                        id={`menu-${m.id}`}
                        ref={(el) => { sections.current[m.id] = el; }}
                        className={`${s.menuSection} ${open === m.id ? s.menuSectionOn : ""}`}
                        onKeyDown={(e) => {
                          if (e.key === "ArrowDown") { e.preventDefault(); focusItem(m.id, 1); }
                          if (e.key === "ArrowUp") { e.preventDefault(); focusItem(m.id, -1); }
                          if (e.key === "Home") { e.preventDefault(); focusItem(m.id, "first"); }
                          if (e.key === "End") { e.preventDefault(); focusItem(m.id, "last"); }
                        }}
                      >
                        <div className={s.menuGrid}>
                          {m.items.map((it) => (
                            <Link key={it.href} href={it.href} className={s.menuItem} onClick={() => hide()} tabIndex={open === m.id ? 0 : -1}>
                              <span className={s.menuIcon}><Icon name={it.icon} size="md" /></span>
                              <strong>{it.title} <ArrowIcon size={9} /></strong>
                              <span className={s.menuSub}>{it.sub}</span>
                            </Link>
                          ))}
                        </div>
                        {m.foot && (
                          <Link href={m.foot.href} className={s.menuFoot} onClick={() => hide()} tabIndex={open === m.id ? 0 : -1}>
                            <Icon name="agent" size="sm" />{m.foot.label}<ArrowIcon size={9} />
                          </Link>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
              <span className={s.pillSep} aria-hidden="true" />
              <Link href="/login" className={s.navLink}>Log in</Link>
              <Link href="/book" className={s.pillBook}><Icon name="calendar" size="sm" />Book a call</Link>
              <Link href="/signup" className={s.pillCta}>Start free</Link>
            </nav>
          </div>
          <button
            ref={burgerRef}
            type="button"
            className={s.burger}
            aria-label={sheet ? "Close menu" : "Open menu"}
            aria-expanded={sheet}
            aria-controls="mobile-sheet"
            onClick={() => setSheet((v) => !v)}
          >
            {sheet ? <Icon name="x" size="lg" /> : <Icon name="menu" size="lg" />}
          </button>
        </div>
      </header>

      {/* Outside the header: its backdrop-filter would otherwise trap position: fixed. */}
      <div id="mobile-sheet" className={`${s.sheet} ${sheet ? s.sheetOpen : ""}`} inert={!sheet}>
        {MENUS.map((m) => (
          <div key={m.id}>
            <span className={`label-mono ${s.sheetLabel}`}>{m.label}</span>
            {m.items.map((it) => (
              <Link key={it.href} href={it.href} className={s.sheetRow} onClick={close}>{it.title} <ArrowIcon size={11} /></Link>
            ))}
          </div>
        ))}
        <span className={`label-mono ${s.sheetLabel}`}>FreshLien</span>
        <Link href="/pricing" className={s.sheetRow} onClick={close}>Pricing <ArrowIcon size={11} /></Link>
        <Link href="/login" className={s.sheetRow} onClick={close}>Log in <ArrowIcon size={11} /></Link>
        <Link href="/book" className="btn btn-primary btn-lg" style={{ width: "100%", marginTop: 18 }} onClick={close}><Icon name="calendar" size="sm" />Book a call</Link>
        <div className={s.sheetFoot}>
          <Link href="/signup" className="btn btn-signal btn-lg" style={{ flex: 1 }} onClick={close}>Start free <ArrowIcon size={12} /></Link>
          <ThemeToggle className={`btn btn-outline ${s.sheetIcon}`} />
        </div>
      </div>
    </>
  );
}
