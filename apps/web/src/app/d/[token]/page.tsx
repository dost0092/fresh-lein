"use client";

import { use, useCallback, useEffect, useRef, useState } from "react";
import { Icon } from "@/components/Icon";
import { LogoMark } from "@/components/Logo";
import { Slide } from "@/components/room/Slide";
import { fileType, fmtBytes, type Deck } from "@/lib/rooms";
import s from "@/components/room/viewer.module.css";

type Item = { id: string; folder: string; name: string; kind: "file" | "deck"; mime: string; size: number; deck: Deck | null; updated_at: string };
type Info = { room: { name: string; summary: string; kind: string }; requireEmail: boolean; allowDownload: boolean; items: Item[] | null };

const BEAT = 10;

export default function RoomLink({ params }: { params: Promise<{ token: string }> }) {
  const { token } = use(params);
  const key = `fl-visit-${token}`;
  const [info, setInfo] = useState<Info | null>(null);
  const [error, setError] = useState("");
  const [visit, setVisit] = useState("");
  const [items, setItems] = useState<Item[] | null>(null);
  const [query, setQuery] = useState("");
  const [opening, setOpening] = useState("");
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [formErr, setFormErr] = useState("");
  const [open, setOpen] = useState<{ item: Item; view: string; url: string } | null>(null);
  const [page, setPage] = useState(0);
  const pageRef = useRef(0);
  pageRef.current = page;

  const api = useCallback((body: object) => fetch(`/api/d/${token}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }).then(async (r) => ({ ok: r.ok, j: await r.json().catch(() => ({})) })), [token]);

  useEffect(() => {
    const saved = (() => { try { return localStorage.getItem(key) ?? ""; } catch { return ""; } })();
    fetch(`/api/d/${token}${saved ? `?visit=${saved}` : ""}`).then((r) => r.json().then((j) => ({ ok: r.ok, j }))).then(({ ok, j }) => {
      if (!ok) { setError(j.error ?? "This link is no longer active."); return; }
      setInfo(j.data);
      if (j.data.items) { setItems(j.data.items); setVisit(saved); }
    }).catch(() => setError("Couldn't load the room. Check your connection."));
  }, [token, key]);

  // Time on the room and on the open file or slide, in small steps while the tab is visible.
  useEffect(() => {
    if (!visit) return;
    const t = setInterval(() => {
      if (document.visibilityState !== "visible") return;
      void api({ op: "beat", visit, view: open?.view, seconds: BEAT, page: open?.item.kind === "deck" ? pageRef.current : undefined });
    }, BEAT * 1000);
    return () => clearInterval(t);
  }, [visit, open, api]);

  async function enter(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setFormErr("");
    const result = await api({ op: "enter", email, name }).catch(() => null);
    setBusy(false);
    if (!result) { setFormErr("Couldn’t reach the room. Check your connection and retry."); return; }
    const { ok, j } = result;
    if (!ok) { setFormErr(j.error ?? "Couldn't open the room."); return; }
    try { localStorage.setItem(key, j.data.visit); } catch { /* ignore */ }
    setVisit(j.data.visit); setItems(j.data.items);
  }

  async function view(item: Item) {
    if (opening) return;
    setOpening(item.id);
    setFormErr("");
    const result = await api({ op: "open", visit, item: item.id }).catch(() => null);
    setOpening("");
    if (!result) { setFormErr("Couldn’t open the file. Check your connection and retry."); return; }
    const { ok, j } = result;
    if (!ok) {
      setFormErr(j.error || "This file is unavailable.");
      if (j.error === "Open the room again.") { try { localStorage.removeItem(key); } catch { /* ignore */ } setVisit(""); setItems(null); }
      return;
    }
    if (item.kind === "deck" && !item.deck?.slides.length) {
      setFormErr("There are no slides in this deck yet.");
      return;
    }
    setPage(0);
    setOpen({ item, view: j.data.view, url: j.data.url });
  }

  useEffect(() => {
    if (!open) return;
    const slides = open.item.deck?.slides.length ?? 0;
    const k = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(null);
      if (e.key === " " && e.target instanceof HTMLButtonElement) return;
      if (slides && ["ArrowRight", " "].includes(e.key)) { e.preventDefault(); setPage((p) => Math.min(slides - 1, p + 1)); }
      if (slides && e.key === "ArrowLeft") setPage((p) => Math.max(0, p - 1));
    };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [open]);

  if (error) return <Shell><div className={s.center}><Icon name="lock" size="lg" /><h1>{error}</h1><p>Ask the person who sent it for a new link.</p></div></Shell>;
  if (!info) return <Shell><div className={s.center}><Icon name="loader" size="md" className="spin" /></div></Shell>;

  if (!items) {
    return (
      <Shell>
        <form className={s.gate} onSubmit={enter}>
          <span className={s.mark}>{info.room.name.slice(0, 1).toUpperCase()}</span>
          <p className={s.kicker}>Private data room</p>
          <h1>{info.room.name}</h1>
          {info.room.summary && <p className={s.sub}>{info.room.summary}</p>}
          <label className="field"><span className="label">Your name</span><input className="input" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" maxLength={80} /></label>
          {info.requireEmail && <label className="field"><span className="label">Work email</span><input className="input" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" maxLength={160} /></label>}
          {formErr && <p className={s.err} role="alert">{formErr}</p>}
          <button className="btn btn-signal" disabled={busy}>{busy ? <Icon name="loader" size="sm" className="spin" /> : <Icon name="lock" size="sm" />}Open the room</button>
          <p className={s.fine}>The owner can see who visited, which files you opened and how long you viewed them.</p>
        </form>
      </Shell>
    );
  }

  const term = query.trim().toLowerCase();
  const visible = items.filter((i) => !term || [i.name, i.folder, i.kind].some((field) => field?.toLowerCase().includes(term)));
  const folders = Array.from(new Set(visible.map((i) => i.folder)));
  return (
    <Shell>
      <div className={s.room}>
        <header className={s.roomHead}>
          <span className={s.mark}>{info.room.name.slice(0, 1).toUpperCase()}</span>
          <div><span className={s.kicker}>Data room</span><h1>{info.room.name}</h1>{info.room.summary && <p>{info.room.summary}</p>}</div>
          <span className={s.count}>{items.length} item{items.length === 1 ? "" : "s"}</span>
        </header>
        {items.length > 0 && <div className={s.toolbar}>
          <label className={s.search}><Icon name="search" size="sm" />
            <input type="search" aria-label="Search files and folders" placeholder="Search files and folders" value={query} onChange={(e) => setQuery(e.target.value)} />
          </label>
          <span className={s.access}>{info.allowDownload ? "Downloads enabled" : "Preview access"}</span>
        </div>}
        {formErr && <p className={s.err} role="alert">{formErr}</p>}
        {term && !visible.length && <div className={s.center}><h1>No matching files</h1><button className="btn btn-outline" onClick={() => setQuery("")}>Clear search</button></div>}
        {items.length === 0 && <p className={s.empty}>Nothing has been shared here yet.</p>}
        {folders.map((f) => (
          <section key={f} className={s.folder}>
            <h2><Icon name="folder" size="sm" />{f}</h2>
            <ul>
              {visible.filter((i) => i.folder === f).map((i) => {
                const t = i.kind === "deck" ? { label: "Deck", tone: "deck" } : fileType(i.name, i.mime);
                return (
                  <li key={i.id}>
                    <button disabled={!!opening} aria-busy={opening === i.id} onClick={() => view(i)}>
                      <span className={s.icon} data-tone={t.tone}><Icon name={i.kind === "deck" ? "slides" : t.tone === "sheet" ? "file-sheet" : "file"} size="sm" /></span>
                      <span className={s.name}><b>{i.name}</b><small>{i.kind === "deck" ? `${i.deck?.slides.length ?? 0} slides` : `${t.label} · ${fmtBytes(i.size)}`}</small></span>
                      {i.updated_at && Number.isFinite(Date.parse(i.updated_at)) && <time dateTime={i.updated_at}>{new Date(i.updated_at).toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" })}</time>}
                      {opening === i.id ? <Icon name="loader" className="spin" size="sm" /> : <Icon name="arrow-right" size="sm" />}
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>

      {open && (
        <div className={s.viewer} role="dialog" aria-label={open.item.name}>
          <div className={s.viewerBar}>
            <b>{open.item.name}</b>
            {open.item.kind === "deck" && <span className="num">{page + 1} / {open.item.deck?.slides.length}</span>}
            {open.url && info.allowDownload && <a className="btn btn-outline btn-sm" href={open.url}><Icon name="export" size="sm" />Download</a>}
            <button className={s.close} onClick={() => setOpen(null)} aria-label="Close"><Icon name="x" size="md" /></button>
          </div>
          <div className={s.viewerBody}>
            {open.item.kind === "deck" && open.item.deck ? (
              <div className={s.deck}>
                <div className={s.slide}><Slide deck={open.item.deck} slide={open.item.deck.slides[page]} index={page} /></div>
                <div className={s.deckNav}>
                  <button onClick={() => setPage(Math.max(0, page - 1))} disabled={page === 0} aria-label="Previous"><Icon name="chevron-left" size="md" /></button>
                  <div className={s.dots}>{open.item.deck.slides.map((_, n) => <i key={n} data-on={n === page || undefined} onClick={() => setPage(n)} />)}</div>
                  <button onClick={() => setPage(Math.min(open.item.deck!.slides.length - 1, page + 1))} disabled={page === open.item.deck.slides.length - 1} aria-label="Next"><Icon name="chevron-right" size="md" /></button>
                </div>
              </div>
            ) : /^image\//.test(open.item.mime) ? <img className={s.media} src={open.url} alt={open.item.name} />
              : /^video\//.test(open.item.mime) ? <video className={s.media} src={open.url} controls />
              : /pdf/.test(open.item.mime) || /\.pdf$/i.test(open.item.name) ? <iframe className={s.frame} src={`${open.url}#toolbar=${info.allowDownload ? 1 : 0}`} title={open.item.name} />
              : (
                <div className={s.center}>
                  <Icon name="file" size="lg" />
                  <h1>{open.item.name}</h1>
                  <p>This file type can&rsquo;t be previewed in the browser.</p>
                  {open.url && <a className="btn btn-signal" href={open.url}>{info.allowDownload ? "Download" : "Open file"}</a>}
                </div>
              )}
          </div>
        </div>
      )}
    </Shell>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className={s.shell}>
      <main className={s.main}>{children}</main>
      <footer className={s.foot}><LogoMark size={14} />Shared with FreshLien</footer>
    </div>
  );
}
