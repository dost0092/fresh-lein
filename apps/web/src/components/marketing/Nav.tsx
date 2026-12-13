"use client";

import Link from "next/link";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Icon } from "@/components/Icon";
import type { IconName } from "@/components/icons";
import { ArrowIcon } from "@/components/ArrowIcon";
import { Logo } from "@/components/Logo";
import { solutions } from "@/lib/site";
import { Person } from "@/components/ui/Identity";
import { supabaseBrowser } from "@/lib/supabase/client";
import s from "./marketing.module.css";

type Item = { href: string; title: string; sub: string; icon: IconName; img?: string };
type Feature = { href: string; img: string; eyebrow: string; title: string; em: string; cta: string };
type MenuDef = { id: string; label: string; items: Item[]; feature?: Feature; foot?: { href: string; label: string } };

const CASE_ICON: Record<string, IconName> = { fundraising: "raise", "real-estate": "home", sales: "target", agencies: "partners" };

// Dropdowns share one panel: moving between triggers slides and resizes it instead of
// closing and reopening. Each panel pairs a photo card with real product or scene thumbnails.
const MENUS: MenuDef[] = [
  {
    id: "product", label: "Product",
    feature: { href: "/#network", img: "/photos/focus.webp", eyebrow: "The network", title: "No lists to buy.", em: "No inboxes to warm.", cta: "How it works" },
    items: [
      { href: "/app/new", title: "Autopilot", sub: "Your website in, replies out.", icon: "launch", img: "/product/campaigns.webp" },
      { href: "/app/inbox", title: "Inbox", sub: "Replies sorted, answers drafted.", icon: "inbox", img: "/product/inbox.webp" },
      { href: "/app/room", title: "Data Room", sub: "Deck, files, tracked links.", icon: "deal-room", img: "/product/leads.webp" },
      { href: "/app/analytics", title: "Analytics", sub: "What lands, by step and angle.", icon: "pitch-lab", img: "/product/analytics.webp" },
    ],
    foot: { href: "/#how-it-works", label: "Watch how it works · 2:44" },
  },
  {
    id: "cases", label: "Use cases",
    feature: { href: "/book", img: "/photos/handshake.webp", eyebrow: "The point of all of it", title: "Less time on lists.", em: "More time in the room.", cta: "Book your setup call" },
    items: solutions.map((x) => ({ href: `/solutions/${x.slug}`, title: x.name, sub: x.short, icon: CASE_ICON[x.slug] ?? "target", img: `/photos/${x.slug}.webp` })),
    foot: { href: "/#try", label: "Something else? Try it on your deck" },
  },
  {
    id: "resources", label: "Resources",
    feature: { href: "/book", img: "/photos/agencies.webp", eyebrow: "Talk to us", title: "Thirty minutes.", em: "Bring your list.", cta: "Book a call" },
    items: [
      { href: "/pricing", title: "Pricing", sub: "$0.08 an email. Set up on a call.", icon: "upgrade" },
      { href: "/app/integrations", title: "Integrations & MCP", sub: "Gmail, Slack, HubSpot, Claude.", icon: "integrations" },
      { href: "/#compare", title: "Why FreshLien", sub: "The outreach problems it solves.", icon: "success" },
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

/** Who is signed in, read from the local session (no network). Null while signed out. */
function useSignedIn() {
  const [me, setMe] = useState<{ name: string; email: string } | null>(null);
  useEffect(() => {
    const sb = supabaseBrowser();
    if (!sb) return;
    const read = (u: { email?: string; user_metadata?: Record<string, unknown> } | null | undefined) => {
      if (!u?.email) return setMe(null);
      const meta = u.user_metadata ?? {};
      const name = String(meta.full_name || meta.name || u.email.split("@")[0]);
      setMe({ name, email: u.email });
    };
    sb.auth.getSession().then(({ data }) => read(data.session?.user));
    const { data } = sb.auth.onAuthStateChange((_e, session) => read(session?.user));
    return () => data.subscription.unsubscribe();
  }, []);
  return me;
}

export function Nav() {
  const [scrolled, setScrolled] = useState(false);
  const me = useSignedIn();
  const [open, setOpen] = useState<string | null>(null);
  const [geo, setGeo] = useState<{ x: number; w: number; h: number } | null>(null);
  const [morph, setMorph] = useState(false);
  const [sheet, setSheet] = useState(false);
  // Menu photos (~1 MB) load only once someone reaches for the menu, not on every page view.
  const [warm, setWarm] = useState(false);

  const timer = useRef<number | undefined>(undefined);
  const openedBy = useRef<"hover" | "click" | "key" | null>(null);
  const groupRef = useRef<HTMLDivElement>(null);
  const headerRef = useRef<HTMLElement>(null);
  const burgerRef = useRef<HTMLButtonElement>(null);
  const triggers = useRef<Record<string, HTMLButtonElement | null>>({});
  const sections = useRef<Record<string, HTMLDivElement | null>>({});

  const clear = () => window.clearTimeout(timer.current);
  const later = (fn: () => void, ms: number) => { clear(); timer.current = window.setTimeout(fn, ms); };
  const show = (id: string, via: "hover" | "click" | "key") => { clear(); setWarm(true); openedBy.current = via; setOpen(id); };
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
        // Start under the trigger; never past the right edge of the window.
        const room = window.innerWidth - group.getBoundingClientRect().left - 16;
        const x = Math.max(0, Math.min(t.offsetLeft - 8, room - sec.offsetWidth));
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
            <nav className={s.pill} aria-label="Main">
              <div
                ref={groupRef}
                className={s.navGroup}
                onPointerEnter={() => setWarm(true)}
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
                        <div className={s.menuBody}>
                          {m.feature && (
                            <Link href={m.feature.href} className={s.menuFeature} onClick={() => hide()} tabIndex={open === m.id ? 0 : -1}>
                              <img src={warm ? m.feature.img : undefined} alt="" width={240} height={300} loading="eager" fetchPriority="low" decoding="async" />
                              <span className={s.menuFeatureText}>
                                <small>{m.feature.eyebrow}</small>
                                <b>{m.feature.title} <em>{m.feature.em}</em></b>
                                <span>{m.feature.cta} <ArrowIcon size={9} /></span>
                              </span>
                            </Link>
                          )}
                          <div className={s.menuGrid}>
                            {m.items.map((it) => (
                              <Link key={it.href} href={it.href} className={`${s.menuItem} ${it.img ? s.menuItemCard : ""}`} onClick={() => hide()} tabIndex={open === m.id ? 0 : -1}>
                                {it.img
                                  ? <span className={s.menuThumb}><img src={warm ? it.img : undefined} alt="" width={232} height={110} loading="eager" fetchPriority="low" decoding="async" /></span>
                                  : <span className={s.menuIcon}><Icon name={it.icon} size="md" /></span>}
                                <strong>{it.title} <ArrowIcon size={9} /></strong>
                                <span className={s.menuSub}>{it.sub}</span>
                              </Link>
                            ))}
                          </div>
                        </div>
                        {m.foot && (
                          <Link href={m.foot.href} className={s.menuFoot} onClick={() => hide()} tabIndex={open === m.id ? 0 : -1}>
                            {m.foot.label}<ArrowIcon size={9} />
                          </Link>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
              <span className={s.pillSep} aria-hidden="true" />
              {me ? (
                <>
                  <Link href="/app" className={s.meChip} title={me.email} aria-label={`Signed in as ${me.email}`}>
                    <Person name={me.name} size={24} />
                    <span>{me.name.split(" ")[0]}</span>
                  </Link>
                  <Link href="/app" className={s.pillCta}>Open app <ArrowIcon size={10} /></Link>
                </>
              ) : (
                <>
                  <Link href="/login" className={s.navLink}>Log in</Link>
                  <Link href="/#try" className={s.pillBook}>Try your deck</Link>
                  <Link href="/demo" className={s.pillCta}>Book a demo</Link>
                </>
              )}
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
          <details key={m.id} className={s.sheetGroup}>
            <summary className={s.sheetRow}>{m.label}<Icon name="chevron-down" size="sm" className={s.sheetChev} /></summary>
            <div className={s.sheetItems}>
              {m.items.map((it) => (
                <Link key={it.href} href={it.href} className={s.sheetSub} onClick={close}>
                  <b>{it.title}</b>{it.sub && <small>{it.sub}</small>}
                </Link>
              ))}
            </div>
          </details>
        ))}
        <Link href="/pricing" className={s.sheetRow} onClick={close}>Pricing <ArrowIcon size={11} /></Link>
        {!me && <Link href="/login" className={s.sheetRow} onClick={close}>Log in <ArrowIcon size={11} /></Link>}
        <div className={s.sheetFoot}>
          {me
            ? <Link href="/app" className="btn btn-primary btn-lg" onClick={close}>Open app <ArrowIcon size={12} /></Link>
            : <Link href="/demo" className="btn btn-primary btn-lg" onClick={close}>Book a demo <ArrowIcon size={12} /></Link>}
          <Link href="/#try" className="btn btn-ghost btn-lg" onClick={close}>Try it on your deck</Link>
        </div>
      </div>
    </>
  );
}
