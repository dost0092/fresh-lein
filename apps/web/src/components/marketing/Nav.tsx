"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Icon } from "@/components/Icon";
import type { IconName } from "@/components/icons";
import { ArrowIcon } from "@/components/ArrowIcon";
import { Logo } from "@/components/Logo";
import { featuredSolutions as solutions } from "@/lib/site";
import { Person } from "@/components/ui/Identity";
import { supabaseBrowser } from "@/lib/supabase/client";
import s from "./marketing.module.css";

type Item = { href: string; workspace?: string; title: string; sub: string; icon: IconName; image?: string };
type Feature = { image: string; label: string; title: string; action: string; href: string };
type MenuDef = { id: string; label: string; feature: Feature; items: Item[]; foot?: { href: string; label: string } };

const CASE_ICON: Record<string, IconName> = { "ai-tools": "target", websites: "integrations", services: "people", dental: "company", "home-services": "home", "auto-service": "target", salons: "people" };

// Dropdowns share one panel: moving between triggers slides and resizes it instead of
// closing and reopening.
const MENUS: MenuDef[] = [
  {
    id: "product", label: "Product",
    feature: {
      image: "/photos/focus.webp", label: "Product tour", title: "From your website to a reply.",
      action: "Explore the product", href: "/product",
    },
    items: [
      { href: "/#autopilot", workspace: "/app/new", title: "Autopilot", sub: "Plan and launch your outreach.", icon: "launch", image: "/product/campaigns.webp" },
      { href: "/#replies", workspace: "/app/inbox", title: "Inbox", sub: "Replies sorted, answers drafted.", icon: "inbox", image: "/product/inbox.webp" },
      { href: "/#data-room", workspace: "/app/room", title: "Data Room", sub: "Deck, files, tracked links.", icon: "deal-room", image: "/video/data-room.jpg" },
      { href: "/#pipeline", workspace: "/app/pipeline", title: "Pipeline", sub: "Track replies and booked calls.", icon: "kanban", image: "/video/hot-leads.jpg" },
    ],
    foot: { href: "/integrations", label: "Explore integrations" },
  },
  {
    id: "cases", label: "Use cases",
    feature: {
      image: "/photos/handshake.webp", label: "Campaign examples", title: "See what your first email could say.",
      action: "Explore examples", href: "/#use-cases",
    },
    items: solutions.map((x) => ({ href: `/solutions/${x.slug}`, title: x.name, sub: x.short, icon: CASE_ICON[x.slug] ?? "target" })),
    foot: { href: "/demo", label: "Book a demo" },
  },
  {
    id: "resources", label: "Resources",
    feature: {
      image: "/photos/agencies.webp", label: "Meet the team", title: "Plan your first campaign with us.",
      action: "Book a setup call", href: "/demo",
    },
    items: [
      { href: "/product#tutorials", title: "Product videos", sub: "Analytics, hot leads and deck builder.", icon: "play" },
      { href: "/integrations", workspace: "/app/integrations", title: "Integrations & MCP", sub: "Slack, Calendly, Claude and more.", icon: "integrations" },
      { href: "/#compare", title: "Why FreshLien", sub: "The outreach problems it solves.", icon: "success" },
      { href: "/privacy", title: "Privacy & data", sub: "What we store and why.", icon: "shield" },
    ],
    foot: { href: "/demo", label: "Plan your first campaign" },
  },
];
const LINKS = [{ href: "/product#how-it-works", label: "How it works" }, { href: "/pricing", label: "Pricing" }];

const OPEN_DELAY = 80;
const CLOSE_DELAY = 150;

function FeaturedLink({ feature, close, active }: { feature: Feature; close: () => void; active: boolean }) {
  return (
    <Link className={s.menuFeature} href={feature.href} onClick={close} tabIndex={active ? 0 : -1}>
      <img src={active ? feature.image : undefined} width={320} height={420} alt="" decoding="async" />
      <span className={s.featureLabel}>{feature.label}</span>
      <strong>{feature.title}</strong>
      <span className={s.featureAction}>{feature.action} <Icon name="arrow-right" size="sm" /></span>
    </Link>
  );
}

function Chevron() {
  return (
    <svg className={s.chev} width="10" height="10" viewBox="0 0 10 10" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M2 3.75l3 3 3-3" />
    </svg>
  );
}

/** Who is signed in, read from the local session (no network). Null while signed out. */
export function useSignedIn() {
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
  const path = usePathname();
  const demoHref = path === "/demo" || path === "/book" ? "#schedule" : "/demo";
  const [scrolled, setScrolled] = useState(false);
  const me = useSignedIn();
  // A client transition from the dark workspace can keep its document theme.
  useLayoutEffect(() => {
    const root = document.documentElement;
    const previous = root.dataset.theme;
    root.dataset.theme = "light";
    return () => { if (previous) root.dataset.theme = previous; };
  }, []);
  const [open, setOpen] = useState<string | null>(null);
  const [geo, setGeo] = useState<{ x: number; w: number; h: number } | null>(null);
  const [morph, setMorph] = useState(false);
  const [sheet, setSheet] = useState(false);
  const [mobileGroup, setMobileGroup] = useState<string | null>(null);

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

  // Allow the wider image panel to shift left on small laptops.
  const prevOpen = useRef<string | null>(null);
  useLayoutEffect(() => {
    setMorph(!!open && !!prevOpen.current && prevOpen.current !== open);
    prevOpen.current = open;
    if (!open) return;
    const trigger = triggers.current[open];
    const section = sections.current[open];
    const group = groupRef.current;
    if (!trigger || !section || !group) return;
    section.scrollTop = 0;
    function measure() {
      if (!trigger || !section || !group) return;
      if (window.innerWidth <= 1000) { setOpen(null); return; }
      const left = group.getBoundingClientRect().left;
      const w = section.offsetWidth + 2;
      const rightLimit = document.documentElement.clientWidth - left - w - 16;
      const x = Math.max(16 - left, Math.min(trigger.offsetLeft - 8, rightLimit));
      setGeo({ x, w, h: section.offsetHeight + 2 });
    }
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(section);
    window.addEventListener("resize", measure);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
    };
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
    items[next].scrollIntoView({ block: "nearest", behavior: "instant" });
  }

  const close = () => setSheet(false);

  return (
    <>
      <header ref={headerRef} className={`${s.nav} ${scrolled || sheet ? s.navScrolled : ""}`}>
        <div className={`container ${s.navInner}`}>
          <Logo size={31} />
          <div className={s.navRight}>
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
                        <div className={s.menuBody}>
                          <FeaturedLink feature={m.feature} active={open === m.id} close={() => hide()} />
                          <div className={s.menuGrid}>
                            {m.items.map((it) => (
                              <a key={it.href} href={me && it.workspace ? it.workspace : it.href}
                                className={s.menuItem} onClick={() => hide()} tabIndex={open === m.id ? 0 : -1}>
                                {it.image ? (
                                  <span className={s.menuThumb} data-product={m.id === "product"}>
                                    <img src={open === m.id ? it.image : undefined} alt="" width={232} height={100} decoding="async" />
                                  </span>
                                ) : (
                                  <span className={s.menuIcon}><Icon name={it.icon} size="lg" /></span>
                                )}
                                <strong>{it.title} <ArrowIcon size={10} /></strong>
                                <span className={s.menuSub}>{it.sub}</span>
                              </a>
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
                  <Link href={demoHref} className={s.pillCta}>Book a demo <ArrowIcon size={10} /></Link>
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
          <details key={m.id} className={s.sheetGroup} name="navigation"
            onToggle={(e) => {
              if (e.currentTarget.open) setMobileGroup(m.id);
              else setMobileGroup((id) => id === m.id ? null : id);
            }}>
            <summary className={s.sheetRow}>{m.label}<Icon name="chevron-down" size="sm" className={s.sheetChev} /></summary>
            <div className={s.sheetItems}>
              <FeaturedLink feature={m.feature} active={sheet && mobileGroup === m.id} close={close} />
              {m.items.map((it) => (
                <a key={it.href} href={me && it.workspace ? it.workspace : it.href} className={s.sheetSub} onClick={close}>
                  {it.image
                    ? <img src={sheet && mobileGroup === m.id ? it.image : undefined} alt="" width={68} height={44} />
                    : <span className={s.menuIcon}><Icon name={it.icon} /></span>}
                  <b>{it.title}</b><small>{it.sub}</small>
                </a>
              ))}
              {m.foot && <Link href={m.foot.href} className={s.menuFoot} onClick={close}>{m.foot.label} <ArrowIcon size={11} /></Link>}
            </div>
          </details>
        ))}
        <Link href="/product#how-it-works" className={s.sheetRow} onClick={close}>How it works <ArrowIcon size={11} /></Link>
        <Link href="/pricing" className={s.sheetRow} onClick={close}>Pricing <ArrowIcon size={11} /></Link>
        {!me && <Link href="/login" className={s.sheetRow} onClick={close}>Log in <ArrowIcon size={11} /></Link>}
        <div className={s.sheetFoot}>
          {me
            ? <Link href="/app" className="btn btn-primary btn-lg" onClick={close}>Open app <ArrowIcon size={12} /></Link>
            : <Link href={demoHref} className="btn btn-primary btn-lg" onClick={close}>Book a demo <ArrowIcon size={12} /></Link>}
        </div>
      </div>
    </>
  );
}
