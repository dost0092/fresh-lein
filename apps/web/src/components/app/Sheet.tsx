"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/Icon";
import type { IconName } from "@/components/icons";
import { Envelope, GOAL_POST } from "@/components/post/Post";
import { Doorway } from "@/components/doors/Doorway";
import { DOOR_RATIO, type DoorName } from "@/lib/doorArt";
import s from "./sheet.module.css";
import t from "@/components/ui/tabs.module.css";

export { s as sheet };

/** A page in the app: a title, a short line under it, actions on the right. */
export type TocItem = { id: string; label: string; icon: IconName };

export function PageTitle({ children }: { children: React.ReactNode }) {
  return <h1 className={s.title}>{children}</h1>;
}

export function Sheet({ title, sub, eyebrow, actions, width, toc, children }: {
  title: React.ReactNode; sub?: React.ReactNode; eyebrow?: React.ReactNode; actions?: React.ReactNode;
  width?: "wide" | "full"; toc?: TocItem[]; children: React.ReactNode;
}) {
  return (
    <div className={s.page} data-wide={width === "wide" || undefined} data-full={width === "full" || undefined}>
      <header className={s.head}>
        <div>
          {eyebrow && <p className={s.eyebrow}>{eyebrow}</p>}
          <PageTitle>{title}</PageTitle>
          {sub && <p className={s.sub}>{sub}</p>}
        </div>
        {actions && <div className={s.headActions}>{actions}</div>}
      </header>
      {toc ? (
        <div className={s.layout}>
          <Toc items={toc} />
          <div className={s.body}>{children}</div>
        </div>
      ) : <div className={s.body}>{children}</div>}
    </div>
  );
}

/** The section list on the left, like a document outline. Follows your scroll. */
function Toc({ items }: { items: TocItem[] }) {
  const [active, setActive] = useState(items[0]?.id ?? "");
  const nav = useRef<HTMLElement>(null);
  useEffect(() => {
    const els = items.map(x => document.getElementById(x.id)).filter(Boolean) as HTMLElement[];
    let frame = 0;
    function update() {
      frame = 0;
      const bottom = window.scrollY > 0 && window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 3;
      const current = bottom ? els.at(-1) : els.filter(el => el.getBoundingClientRect().top <= 130).at(-1) ?? els[0];
      if (current) setActive(current.id);
    }
    function schedule() { if (!frame) frame = requestAnimationFrame(update); }
    schedule();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, [items]);
  useEffect(() => {
    const bar = nav.current;
    const item = bar?.querySelector<HTMLElement>("[aria-current]");
    if (!bar || !item || bar.scrollWidth <= bar.clientWidth) return;
    bar.scrollLeft = item.offsetLeft - (bar.clientWidth - item.offsetWidth) / 2;
  }, [active]);
  return (
    <nav ref={nav} className={s.toc} aria-label="On this page">
      {items.map((x) => (
        <a key={x.id} href={`#${x.id}`} className={t.tab} aria-current={active === x.id || undefined}>
          {x.label}
        </a>
      ))}
    </nav>
  );
}

/** A setting-style row: what it is and why on the left, the value or control on the right. */
export function Field({ label, help, children }: { label: React.ReactNode; help?: React.ReactNode; children?: React.ReactNode }) {
  return (
    <div className={s.field}>
      <div className={s.fieldText}><b>{label}</b>{help && <small>{help}</small>}</div>
      <div className={s.fieldControl}>{children}</div>
    </div>
  );
}

/** A small heading over one card. `more` is a quiet link on the right. */
export function Section({ title, note, more, id, children, label }: {
  title?: React.ReactNode; note?: React.ReactNode; more?: { href: string; label: string } | React.ReactNode;
  id?: string; label?: string; children: React.ReactNode;
}) {
  const link = more && typeof more === "object" && "href" in (more as object) ? (more as { href: string; label: string }) : null;
  return (
    <section className={s.section} id={id} aria-label={label ?? (typeof title === "string" ? title : undefined)}>
      {(title || more) && (
        <div className={s.sectionHead}>
          <h2>{title}{note && <small>{note}</small>}</h2>
          {link ? <Link href={link.href} className={s.sectionLink}>{link.label}<Icon name="arrow-right" size="xs" /></Link> : (more as React.ReactNode)}
        </div>
      )}
      {children}
    </section>
  );
}

export function Panel({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <div className={`${s.card} ${className}`}>{children}</div>;
}

/** One line in a card. Pass `href` to make the whole row a link. */
export function Row({ lead, title, detail, aside, href, onClick, wrap }: {
  lead?: React.ReactNode; title: React.ReactNode; detail?: React.ReactNode; aside?: React.ReactNode;
  href?: string; onClick?: () => void; wrap?: boolean;
}) {
  const inner = (
    <>
      {lead}
      <span className={s.rowText}><b>{title}</b>{detail && <small data-wrap={wrap || undefined}>{detail}</small>}</span>
      {aside !== undefined ? <span className={s.rowAside}>{aside}</span> : <span />}
    </>
  );
  const nolead = lead ? undefined : true;
  if (href) return <Link href={href} className={s.row} data-nolead={nolead}>{inner}</Link>;
  if (onClick) return <button type="button" className={s.row} data-nolead={nolead} onClick={onClick}>{inner}</button>;
  return <div className={s.row} data-nolead={nolead}>{inner}</div>;
}

export function Lead({ icon, tone, children }: { icon?: IconName; tone?: "signal" | "ok" | "warn" | "orange" | "quiet"; children?: React.ReactNode }) {
  return <span className={s.lead} data-tone={tone}>{icon ? <Icon name={icon} size="sm" /> : children}</span>;
}

export type Figure = { label: string; value: React.ReactNode; unit?: string; hint?: React.ReactNode; on?: boolean; onClick?: () => void };

/** A strip of numbers split by hairlines. */
export function Figures({ items }: { items: Figure[] }) {
  return (
    <dl className={s.figures} style={{ ["--n" as string]: items.length }}>
      {items.map((f) => (
        <div key={f.label} data-on={f.on || undefined} data-click={f.onClick ? true : undefined} onClick={f.onClick}
          aria-pressed={f.onClick ? f.on : undefined} role={f.onClick ? "button" : undefined} tabIndex={f.onClick ? 0 : undefined}
          onKeyDown={f.onClick ? (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); f.onClick?.(); } } : undefined}>
          <dt>{f.label}</dt>
          <dd>{f.value}{f.unit && <small>{f.unit}</small>}</dd>
          {f.hint !== undefined && <span>{f.hint}</span>}
        </div>
      ))}
    </dl>
  );
}

export function Notice({ icon = "info", tone, children, action, onClose }: {
  icon?: IconName; tone?: "warn" | "ok"; children: React.ReactNode; action?: React.ReactNode; onClose?: () => void;
}) {
  return (
    <div className={s.notice} data-tone={tone} role={tone === "ok" ? "status" : "note"}>
      <Icon name={icon} size="sm" /><span>{children}</span>{action}
      {onClose && <button className={s.x} onClick={onClose} aria-label="Dismiss"><Icon name="x" size="sm" /></button>}
    </div>
  );
}

export function Blank({ icon, title, children, actions, photo }: { photo?: string; icon: IconName; title: string; children?: React.ReactNode; actions?: React.ReactNode }) {
  return (
    <div className={s.empty} data-photo={photo || undefined}>
      {!photo ? <span className={s.emptyIcon}><Icon name={icon} size="lg" /></span>
        : photo === "post" ? <div className={`${s.scene} ${s.post}`} aria-hidden="true"><Envelope look={GOAL_POST.customers} /></div>
        : photo in DOOR_RATIO ? <div className={s.scene} aria-hidden="true"><Doorway door={photo as DoorName} open /></div>
        // eslint-disable-next-line @next/next/no-img-element
        : <img src={`/photos/doors/${photo}.webp`} loading="lazy" alt="" width={320} height={220} />}
      <b>{title}</b>
      {children && <p>{children}</p>}
      {actions && <div>{actions}</div>}
    </div>
  );
}

/** Words to switch or filter a view; the chosen one is underlined. */
export function Seg<T extends string>({ value, options, onChange, label }: {
  value: T; options: { id: T; label: string; n?: number }[]; onChange: (v: T) => void; label: string;
}) {
  return (
    <div className={t.strip} role="group" aria-label={label}>
      {options.map((o) => (
        <button key={o.id} type="button" className={t.tab} aria-pressed={o.id === value} onClick={() => onChange(o.id)}>
          {o.label}{o.n !== undefined && <em>{o.n}</em>}
        </button>
      ))}
    </div>
  );
}

export function Find({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder: string }) {
  return (
    <label className={s.find}>
      <Icon name="search" size="sm" />
      <input type="search" value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} aria-label={placeholder} />
    </label>
  );
}

export type Tile = {
  icon: IconName; tone?: "signal" | "ok" | "warn" | "orange" | "quiet"; title: React.ReactNode; text: React.ReactNode;
  tag?: React.ReactNode; foot?: React.ReactNode; href?: string;
};

/** The Integrations card, for things that read best side by side: what shows up, the stages, what you get. */
export function Tiles({ items, min = 220 }: { items: Tile[]; min?: number }) {
  return (
    <ul className={s.tiles} style={{ ["--min" as string]: `${min}px` }}>
      {items.map((t, i) => {
        const inner = (
          <>
            <span className={s.tileTop}><Lead icon={t.icon} tone={t.tone} />{t.tag !== undefined && <span className={s.tileTag}>{t.tag}</span>}</span>
            <b>{t.title}</b>
            <p>{t.text}</p>
            {t.foot && <span className={s.tileFoot}>{t.foot}</span>}
          </>
        );
        return <li key={i}>{t.href ? <Link href={t.href} className={s.tile} data-link>{inner}</Link> : <div className={s.tile}>{inner}</div>}</li>;
      })}
    </ul>
  );
}

/** The shape of a list while it loads: a mark, a name, a line. Not a grey slab. */
export function WaitingRows({ rows = 5, label = "Loading" }: { rows?: number; label?: string }) {
  return (
    <div className={s.waiting} role="status" aria-label={label}>
      {Array.from({ length: rows }, (_, i) => (
        <div key={i}><span className="skel" /><span><i className="skel" style={{ width: `${38 - (i % 3) * 7}%` }} /><i className="skel" style={{ width: `${68 - (i % 4) * 9}%` }} /></span></div>
      ))}
    </div>
  );
}
