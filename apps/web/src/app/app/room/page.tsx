"use client";

import { TabStrip } from "@/components/ui/TabStrip";

import { PageTitle, Blank, Panel } from "@/components/app/Sheet";
import { Overview } from "@/components/app/Overview";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Fragment, Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Icon } from "@/components/Icon";
import { handToReply } from "@/lib/replyInsert";
import { useToast } from "@/components/ui/kit";
import { SUPABASE_ANON_KEY } from "@/lib/supabase/config";
import { Slide } from "@/components/room/Slide";
import { SAMPLE_EVENT, accountIsEmpty, sampleHidden } from "@/lib/sampleClient";
import { SAMPLE_ROOM, changeSampleRoom, sampleRoom, sampleRoomCard } from "@/lib/sampleRoom";
import { VerifiedNumbers } from "@/components/room/VerifiedNumbers";
import { FOLDERS, KIND_LABEL, OUTLINES, fileType, fmtBytes, fmtDuration, type RoomCard, type RoomFull, type RoomItem, type RoomKind } from "@/lib/rooms";
import a from "@/components/app/app.module.css";
import s from "@/components/room/dataroom.module.css";

type Tab = "room" | "share" | "analytics" | "verified";
const PREVIEW_LABEL = "Preview (you)";

const ago = (iso: string) => {
  const m = Math.round((Date.now() - Date.parse(iso)) / 60000);
  if (m < 1) return "just now";
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} hour${h === 1 ? "" : "s"} ago`;
  const d = Math.round(h / 24);
  return d === 1 ? "Yesterday" : d < 7 ? `${d} days ago` : new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
};
const date = (iso: string) => new Date(iso).toLocaleDateString("en-US", { month: "short", day: "2-digit", year: "numeric" });

function FileIcon({ item }: { item: Pick<RoomItem, "name" | "mime" | "kind"> }) {
  const t = item.kind === "deck" ? { label: "DECK", tone: "deck" as const } : fileType(item.name, item.mime);
  return <span className={s.fileIcon} data-tone={t.tone}><Icon name={item.kind === "deck" ? "slides" : t.tone === "sheet" ? "file-sheet" : "file"} size="sm" /></span>;
}

function Toggle({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return <button type="button" role="switch" aria-checked={on} aria-label={label} className={s.toggle} onClick={() => onChange(!on)}><i /></button>;
}

/** Every slide of a deck, one under the other, without leaving the room. */
function DeckViewer({ item, onClose }: { item: RoomItem; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { ref.current?.showModal(); }, []);
  if (!item.deck) return null;
  const deck = item.deck;
  return (
    <dialog ref={ref} className={s.deckView} aria-label={item.name} onClose={onClose} onClick={(e) => { if (e.target === e.currentTarget) ref.current?.close(); }}>
      <header><b>{item.name}</b><button type="button" className={s.iconBtn} onClick={() => ref.current?.close()} aria-label="Close"><Icon name="x" size="sm" /></button></header>
      <div>{deck.slides.map((slide, i) => <Slide key={i} deck={deck} slide={slide} index={i} />)}</div>
    </dialog>
  );
}

/** First run: pick what the room is for. */
function NewRoom({ onCreated, compact = false }: { onCreated: (id: string) => void; compact?: boolean }) {
  const [kind, setKind] = useState<RoomKind>("sale");
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const KINDS: { k: RoomKind; title: string; body: string; icon: "raise" | "home" | "target" }[] = [
    { k: "raise", title: "Fundraise", body: "Deck, financials, cap table and product for investors.", icon: "raise" },
    { k: "property", title: "Property deal", body: "Offering, floor plans, numbers and title for buyers.", icon: "home" },
    { k: "sale", title: "Agency demo", body: "Sample calls, pricing and handoff guides for your prospects.", icon: "target" },
  ];
  async function create(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setErr("");
    const r = await fetch("/api/rooms", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: name || (kind === "property" ? "Property offering" : kind === "sale" ? "Sales room" : "Seed round"), kind }) });
    const j = await r.json().catch(() => ({}));
    setBusy(false);
    if (!r.ok) { setErr(j.error ?? "Couldn't create the room."); return; }
    onCreated(j.data.id);
  }
  return (
    <form className={compact ? s.newCompact : s.newRoom} onSubmit={create}>
      {!compact && (
        <div className={s.newHead}>
          <h2>Create a data room</h2>
          <p>Send one link. See who read what, and for how long.</p>
        </div>
      )}
      <div className={s.kinds} role="radiogroup" aria-label="What the room is for">
        {KINDS.map((x) => (
          <button type="button" key={x.k} role="radio" aria-checked={kind === x.k} className={s.kind} onClick={() => setKind(x.k)}>
            <Icon name={x.icon} size="md" />
            <b>{x.title}</b>
            <small>{x.body}</small>
            <span className={s.kindFolders}>{FOLDERS[x.k].slice(0, 4).join(" · ")}</span>
          </button>
        ))}
      </div>
      <div className={s.newRow}>
        <input className="input" value={name} onChange={(e) => setName(e.target.value)} maxLength={80}
          placeholder={kind === "property" ? "Villa 14, Palm Jumeirah" : kind === "sale" ? "Acme Bank evaluation" : "Seed round 2027"} aria-label="Room name" />
        <button className="btn btn-signal" disabled={busy}>{busy ? <Icon name="loader" size="sm" className="spin" /> : <Icon name="plus" size="sm" />}Create room</button>
      </div>
      {err && <p className={s.err}><Icon name="alert" size="sm" />{err}</p>}
    </form>
  );
}

function RoomTab({ room, act, reload }: { room: RoomFull; act: (body: object) => Promise<boolean>; reload: () => void }) {
  const toast = useToast();
  const folders = useMemo(() => Array.from(new Set([...FOLDERS[room.kind], ...room.items.map((i) => i.folder)])), [room]);
  const [folder, setFolder] = useState(folders[0]);
  const [uploads, setUploads] = useState<{ name: string; pct: number }[]>([]);
  const [drag, setDrag] = useState(false);
  const [menu, setMenu] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const items = room.items.filter((i) => i.folder === folder);
  const count = (f: string) => room.items.filter((i) => i.folder === f).length;

  useEffect(() => {
    if (!menu) return;
    const close = () => setMenu(null);
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, [menu]);

  const sample = room.id === SAMPLE_ROOM;
  const [viewing, setViewing] = useState<RoomItem | null>(null);
  const upload = useCallback(async (files: FileList | File[]) => {
    if (sample) { toast({ tone: "info", title: "This is the sample room", body: "Make your own room to upload files." }); return; }
    const list = Array.from(files);
    for (const f of list) {
      if (f.size > 50 * 1024 * 1024) { toast({ tone: "danger", title: `${f.name} is over 50 MB` }); continue; }
      setUploads((u) => [...u, { name: f.name, pct: 0 }]);
      const r = await fetch(`/api/rooms/${room.id}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ op: "add-file", name: f.name, size: f.size, mime: f.type, folder }) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) { toast({ tone: "danger", title: j.error ?? `Couldn't upload ${f.name}` }); setUploads((u) => u.filter((x) => x.name !== f.name)); continue; }
      // Straight to storage, with progress.
      const ok = await new Promise<boolean>((done) => {
        const x = new XMLHttpRequest();
        x.open("PUT", j.data.upload);
        x.setRequestHeader("Content-Type", f.type || "application/octet-stream");
        if (SUPABASE_ANON_KEY) x.setRequestHeader("apikey", SUPABASE_ANON_KEY);
        x.upload.onprogress = (e) => setUploads((u) => u.map((y) => y.name === f.name ? { ...y, pct: Math.round((e.loaded / e.total) * 100) } : y));
        x.onload = () => done(x.status >= 200 && x.status < 300);
        x.onerror = () => done(false);
        x.send(f);
      });
      if (ok) await act({ op: "confirm-file", itemId: j.data.id });
      else toast({ tone: "danger", title: `Couldn't upload ${f.name}` });
      setUploads((u) => u.filter((x) => x.name !== f.name));
    }
    reload();
  }, [sample, room.id, folder, toast, act, reload]);

  async function open(it: RoomItem) {
    if (sample) {
      if (it.deck) setViewing(it);
      else toast({ tone: "info", title: `${it.name} is a sample`, body: "There’s no file behind it." });
      return;
    }
    if (it.kind === "deck") { window.location.href = `/app/room/deck?room=${room.id}&item=${it.id}`; return; }
    const r = await fetch(`/api/rooms/${room.id}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ op: "open-item", itemId: it.id }) });
    const j = await r.json().catch(() => ({}));
    if (j.data?.url) window.open(j.data.url, "_blank", "noopener");
  }

  return (
    <div className={s.contents}
      onDragOver={(e) => { e.preventDefault(); setDrag(true); }} onDragLeave={() => setDrag(false)}
      onDrop={(e) => { e.preventDefault(); setDrag(false); if (e.dataTransfer.files.length) void upload(e.dataTransfer.files); }}
      data-drag={drag || undefined}>
      {viewing && <DeckViewer item={viewing} onClose={() => setViewing(null)} />}
      <div className={s.sectionHead}>
        <div><h2>Room contents</h2><p>Put files in folders. Pick what people can see.</p></div>
      </div>
      <div className={s.panes}>
        <nav className={s.folders} aria-label="Folders">
          <div className={s.foldersHead}><h3>Folders</h3><span>{folders.length}</span></div>
          <div className={s.folderList}>
          {folders.map((f) => (
            <button key={f} className={s.folder} aria-current={f === folder || undefined} onClick={() => setFolder(f)}>
              <Icon name="folder" size="sm" /><span>{f}</span>{count(f) > 0 && <em>{count(f)}</em>}
            </button>
          ))}
          </div>
        </nav>

        <div className={s.filePane}>
          <div className={s.fileHead}>
            <div>
              <p className={s.crumb}><Icon name="folder" size="xs" />{room.name} <span>/</span> {folder}</p>
              <h3>{folder}</h3>
            </div>
            <div className={s.fileActions}>
              <Link href={sample ? "/app/room/deck" : `/app/room/deck?room=${room.id}&folder=${encodeURIComponent(folder)}`} className="btn btn-outline btn-sm"><Icon name="slides" size="sm" />Build a deck</Link>
              <button className="btn btn-signal btn-sm" onClick={() => input.current?.click()}><Icon name="upload" size="sm" />Add files</button>
              <input ref={input} type="file" multiple hidden onChange={(e) => { if (e.target.files?.length) void upload(e.target.files); e.target.value = ""; }} />
            </div>
          </div>

          {items.length === 0 && uploads.length === 0 ? (
            <button className={s.drop} onClick={() => input.current?.click()}>
              <Icon name="file-up" size="lg" />
              <b>Drop files here, or click to upload</b>
              <small>{room.kind === "property" ? "Brochure, floor plans, photos, title deed, service charges." : room.kind === "sale" ? "Case studies, pricing, security questionnaire, MSA." : "Deck, one-pager, financial model, cap table, product demo."} Up to 50 MB each.</small>
            </button>
          ) : (
            <table className={s.table}>
              <thead><tr><th>Name</th><th className={s.hideSm}>Type</th><th className={s.hideSm}>Last updated</th><th>Visible</th><th aria-label="Actions" /></tr></thead>
              <tbody>
                {uploads.map((u) => (
                  <tr key={`up-${u.name}`}>
                    <td><span className={s.fileName}><span className={s.fileIcon}><Icon name="loader" size="sm" className="spin" /></span>{u.name}</span></td>
                    <td className={s.hideSm} colSpan={2}><span className={s.progress}><i style={{ width: `${u.pct}%` }} /></span></td>
                    <td colSpan={2} className={s.muted}>{u.pct}%</td>
                  </tr>
                ))}
                {items.map((it) => (
                  <tr key={it.id} data-hidden={!it.visible || undefined}>
                    <td>
                      <button className={s.fileName} onClick={() => open(it)}>
                        <FileIcon item={it} /><span><b>{it.name}</b>{it.kind === "file" && <small>{fmtBytes(it.size)}</small>}{it.kind === "deck" && <small>{it.deck?.slides.length ?? 0} slides · built in FreshLien</small>}</span>
                      </button>
                    </td>
                    <td className={s.hideSm}>{it.kind === "deck" ? "Deck" : fileType(it.name, it.mime).label}</td>
                    <td className={s.hideSm}>{date(it.updated_at)}</td>
                    <td><Toggle on={it.visible} label={`Visible to viewers: ${it.name}`} onChange={(v) => void act({ op: "update-item", itemId: it.id, visible: v })} /></td>
                    <td className={s.rowMenu}>
                      <button className={s.iconBtn} aria-label={`More for ${it.name}`} aria-expanded={menu === it.id} onPointerDown={(e) => e.stopPropagation()} onClick={() => setMenu(menu === it.id ? null : it.id)}><Icon name="more" size="sm" /></button>
                      {menu === it.id && (
                        <div className={s.menu} role="menu" onPointerDown={(e) => e.stopPropagation()}>
                          <button role="menuitem" onClick={() => { setMenu(null); void open(it); }}><Icon name={it.kind === "deck" && !sample ? "pen" : "eye"} size="sm" />{it.kind === "deck" && !sample ? "Edit deck" : "Open"}</button>
                          <p className={s.menuLabel}>Move to</p>
                          {folders.filter((f) => f !== it.folder).map((f) => (
                            <button key={f} role="menuitem" onClick={() => { setMenu(null); void act({ op: "update-item", itemId: it.id, folder: f }); }}><Icon name="folder" size="sm" />{f}</button>
                          ))}
                          <div className={s.menuSep} />
                          <button role="menuitem" className={s.danger} onClick={() => { setMenu(null); if (confirm(`Delete ${it.name}? Viewers lose access to it.`)) void act({ op: "delete-item", itemId: it.id }); }}><Icon name="trash" size="sm" />Delete</button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          {items.length > 0 && <p className={s.hint}><Icon name="info" size="xs" />Viewers can&rsquo;t see hidden files. Drag files anywhere here to upload.</p>}
        </div>
      </div>
    </div>
  );
}

function ShareTab({ room, act, forWho, reply }: { room: RoomFull; act: (body: object) => Promise<boolean>; /** From the pipeline: who the link is for and the conversation to add it to. */ forWho: string; reply: string }) {
  const router = useRouter();
  const toast = useToast();
  const [label, setLabel] = useState(forWho);
  const [missing, setMissing] = useState(false);
  const [made, setMade] = useState("");
  const [editing, setEditing] = useState<{ id: string; label: string } | null>(null);
  const [requireEmail, setRequireEmail] = useState(true);
  const [allowDownload, setAllowDownload] = useState(false);
  const [busy, setBusy] = useState(false);
  const origin = typeof window === "undefined" ? "" : window.location.origin;
  const visitsFor = (id: string) => room.visits.filter((v) => v.link_id === id);

  const empty = !room.items.some((i) => i.visible);

  async function create(name: string) {
    setMissing(!name);
    if (!name) { document.getElementById("link-for")?.focus(); return; }
    setBusy(true);
    if (await act({ op: "create-link", label: name, requireEmail, allowDownload })) { setMade(name); setLabel(""); toast({ tone: "ok", title: `Link created for ${name}` }); }
    setBusy(false);
  }
  const fresh = made ? room.links.filter((l) => l.label === made).sort((x, y) => y.created_at.localeCompare(x.created_at))[0] : undefined;
  async function rename(e: React.FormEvent) {
    e.preventDefault();
    if (!editing?.label.trim()) return;
    if (await act({ op: "update-link", linkId: editing.id, label: editing.label })) setEditing(null);
  }
  function copy(token: string) {
    if (room.id === SAMPLE_ROOM) { toast({ tone: "info", title: "This is a sample link", body: "Links from your own rooms can be copied and sent." }); return; }
    void navigator.clipboard?.writeText(`${origin}/d/${token}`);
    toast({ tone: "ok", title: "Link copied" });
  }

  return (
    <div className={s.share}>
      <form className={s.linkForm} onSubmit={(e) => { e.preventDefault(); void create(label.trim()); }} noValidate>
        <div className={s.sectionHead}><div><h2>Create a link</h2><p>One link per person, so you know who opened what.</p></div></div>
        <div className={s.linkRow}>
          <label className="field" style={{ flex: 1 }}>
            <span className="label">Who is this link for?</span>
            <input id="link-for" className="input" value={label} onChange={(e) => { setLabel(e.target.value); setMissing(false); }} aria-invalid={missing || undefined} maxLength={80} placeholder={room.kind === "property" ? "e.g. Al Noor Family Office" : "e.g. Fieldline Ventures"} />
            {missing && <span className="field-error" role="alert"><Icon name="alert" size="sm" />Add a name, or create a general link.</span>}
          </label>
          <button className="btn btn-signal" disabled={busy}><Icon name="link" size="sm" />Create link</button>
          <button type="button" className="btn btn-ghost" disabled={busy} onClick={() => void create("General link")} title="One link for anyone, with no name on it.">General link</button>
        </div>
        {empty && <p className={s.hint}><Icon name="alert" size="xs" />No visible files yet. Anyone who opens a link sees an empty room.</p>}
        {fresh && <div className={s.made} role="status">
          <code>{origin.replace(/^https?:\/\//, "")}/d/{fresh.token}</code>
          <button type="button" className="btn btn-outline btn-sm" onClick={() => copy(fresh.token)}><Icon name="copy" size="sm" />Copy</button>
          {reply && <button type="button" className="btn btn-signal btn-sm" onClick={() => {
            handToReply(reply, `Here is the data room: ${origin}/d/${fresh.token}`);
            router.push(`/app/inbox?id=${encodeURIComponent(reply)}`);
          }}><Icon name="reply" size="sm" />Add to reply</button>}
        </div>}
        <div className={s.opts}>
          <label className={s.opt}><Toggle on={requireEmail} onChange={setRequireEmail} label="Ask for email" /><span><b>Ask for their email</b><small>Know who’s reading, even if it gets forwarded.</small></span></label>
          <label className={s.opt}><Toggle on={allowDownload} onChange={setAllowDownload} label="Allow downloads" /><span><b>Allow downloads</b><small>Off means they can only view it.</small></span></label>
        </div>
      </form>

      <div className={s.card}>
        <div className={s.cardHead}><h3>All links</h3><span className={s.muted}>{room.links.length} link{room.links.length === 1 ? "" : "s"}</span></div>
        {room.links.length === 0 ? <p className={s.emptyLine}>No links yet. Create one above for the first prospect you&rsquo;re talking to.</p> : (
          <table className={s.table}>
            <thead><tr><th>Link</th><th className={s.hideSm}>Created</th><th>Activity</th><th>Active</th><th aria-label="Actions" /></tr></thead>
            <tbody>
              {room.links.map((l) => {
                const vs = visitsFor(l.id);
                const viewers = new Set(vs.map((v) => v.email || v.id)).size;
                const secs = vs.reduce((n, v) => n + v.seconds, 0);
                return (
                  <tr key={l.id} data-hidden={!l.active || undefined}>
                    <td>{editing?.id === l.id ? <form className={s.rename} onSubmit={rename}><input className="input" autoFocus aria-label="Link name" maxLength={80} value={editing.label} onChange={(e) => setEditing({ id: l.id, label: e.target.value })} onKeyDown={(e) => { if (e.key === "Escape") setEditing(null); }} /><button className="btn btn-signal btn-xs" disabled={!editing.label.trim()}>Save</button></form> : <span className={s.linkCell}><b>{l.label}</b><small>{origin.replace(/^https?:\/\//, "")}/d/{l.token.slice(0, 8)}…{l.require_email ? " · email required" : ""}{l.allow_download ? " · downloads on" : ""}</small></span>}</td>
                    <td className={s.hideSm}>{date(l.created_at)}</td>
                    <td><span className={s.activity}><span><b>{vs.length}</b>views</span><span><b>{viewers}</b>unique</span><span><b>{vs.length ? fmtDuration(Math.round(secs / vs.length)) : "–"}</b>avg. time</span></span></td>
                    <td><Toggle on={l.active} label={`Link active: ${l.label}`} onChange={(v) => void act({ op: "update-link", linkId: l.id, active: v })} /></td>
                    <td><button className={s.iconBtn} onClick={() => copy(l.token)} aria-label={`Copy link for ${l.label}`} title="Copy link"><Icon name="copy" size="sm" /></button>
                      <button className={s.iconBtn} onClick={() => setEditing({ id: l.id, label: l.label })} aria-label={`Rename ${l.label}`} title="Rename"><Icon name="pen" size="sm" /></button>
                      <button className={s.iconBtn} onClick={() => { if (confirm(`Delete the link for ${l.label}? It stops working and its visits are removed.`)) void act({ op: "delete-link", linkId: l.id }); }} aria-label={`Delete ${l.label}`} title="Delete"><Icon name="trash" size="sm" /></button></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

function AnalyticsTab({ room }: { room: RoomFull }) {
  const [open, setOpen] = useState<string | null>(room.visits[0]?.id ?? null);
  const itemName = (id: string) => room.items.find((i) => i.id === id);
  const linkLabel = (id: string) => room.links.find((l) => l.id === id)?.label ?? "Link";
  const visible = room.items.filter((i) => i.visible).length || 1;
  const totalSecs = room.visits.reduce((n, v) => n + v.seconds, 0);
  const people = new Set(room.visits.map((v) => v.email || v.id)).size;

  if (room.visits.length === 0) {
    return (
      <div className={s.card}>
        <div className={s.emptyBig}>
          <Icon name="eye" size="lg" />
          <b>No one has opened this room yet</b>
          <p>Create a link in Share and send it. You&rsquo;ll see who came, what they opened and how long they stayed.</p>
        </div>
      </div>
    );
  }

  return (
    <div className={s.analytics}>
      <Overview label="Room activity" items={[
        { label: "Visits", icon: "eye", value: room.visits.length.toLocaleString() },
        { label: "Viewer IDs", icon: "people", tone: "violet", value: people.toLocaleString(), hint: "Anonymous visits counted separately" },
        { label: "Total time", icon: "calendar", tone: "green", value: fmtDuration(totalSecs) },
        { label: "Last viewed", icon: "file", value: ago(room.visits[0].last_seen_at) },
      ]} />

      <div className={s.card}>
        <div className={s.cardHead}><h3>All visits</h3><span className={s.muted}>Click a row for the file-by-file breakdown</span></div>
        <table className={s.table}>
          <thead><tr><th>Viewer</th><th className={s.hideSm}>Link</th><th className={s.hideSm}>Device</th><th>Time spent</th><th className={s.hideSm}>Opened</th><th>Last viewed</th></tr></thead>
          <tbody>
            {room.visits.map((v) => {
              const opened = new Set(v.views.map((x) => x.item_id)).size;
              const pct = Math.min(100, Math.round((opened / visible) * 100));
              const isOpen = open === v.id;
              return (
                <Fragment key={v.id}>
                  <tr className={s.clickRow} onClick={() => setOpen(isOpen ? null : v.id)} aria-expanded={isOpen}>
                    <td><span className={s.viewer}><Icon name={isOpen ? "chevron-down" : "chevron-right"} size="xs" /><i>{(v.name || v.email || "?").slice(0, 2).toUpperCase()}</i><span><b>{v.name || v.email || "Anonymous"}</b>{v.name && v.email && <small>{v.email}</small>}</span></span></td>
                    <td className={s.hideSm}><span className={s.pill}>{linkLabel(v.link_id)}</span></td>
                    <td className={s.hideSm}>{v.device}</td>
                    <td className="num">{fmtDuration(v.seconds)}</td>
                    <td className={s.hideSm}><span className={s.ring} style={{ "--p": pct } as React.CSSProperties}>{pct}%</span></td>
                    <td>{ago(v.last_seen_at)}</td>
                  </tr>
                  {isOpen && (
                    <tr className={s.detailRow}>
                      <td colSpan={6}>
                        {v.views.length === 0 ? <p className={s.emptyLine}>Opened the room but no files yet.</p> : (
                          <div className={s.detail}>
                            {Object.values(v.views.reduce<Record<string, { item_id: string; seconds: number; pages: Record<string, number> }>>((acc, x) => {
                              const cur = acc[x.item_id] ?? { item_id: x.item_id, seconds: 0, pages: {} };
                              cur.seconds += x.seconds;
                              for (const [k, n] of Object.entries(x.pages)) cur.pages[k] = (cur.pages[k] ?? 0) + n;
                              acc[x.item_id] = cur;
                              return acc;
                            }, {})).map((x) => {
                              const it = itemName(x.item_id);
                              const slides = it?.deck?.slides.length ?? 0;
                              const max = Math.max(1, ...Object.values(x.pages));
                              return (
                                <div key={x.item_id} className={s.detailItem}>
                                  <p className={s.detailHead}>{it ? <FileIcon item={it} /> : null}<b>{it?.name ?? "Deleted file"}</b><span>{fmtDuration(x.seconds)}</span></p>
                                  {slides > 0 && (
                                    <div className={s.bars} aria-label="Time per slide">
                                      {Array.from({ length: slides }, (_, n) => {
                                        const t = x.pages[String(n)] ?? 0;
                                        return <span key={n} title={`Slide ${n + 1} · ${OUTLINES[it!.deck!.template].find((o) => o.kind === it!.deck!.slides[n]?.kind)?.title ?? ""} · ${fmtDuration(t)}`} data-top={t === max && t > 0 || undefined}><i style={{ height: `${Math.max(4, (t / max) * 100)}%` }} /><small>{n + 1}</small></span>;
                                      })}
                                    </div>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </td>
                    </tr>
                  )}
                </Fragment>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function DataRoom() {
  const router = useRouter();
  const params = useSearchParams();
  const toast = useToast();
  const [rooms, setRooms] = useState<RoomCard[] | null>(null);
  const [room, setRoom] = useState<RoomFull | null>(null);
  const [error, setError] = useState("");
  const [signedIn, setSignedIn] = useState(true);
  const [creating, setCreating] = useState(false);
  const tab = (params.get("tab") as Tab) || "room";
  const wanted = params.get("room");
  // A link to the sample room means nothing once the sample is hidden.
  const id = (wanted && !(wanted === SAMPLE_ROOM && rooms && !rooms.some((r) => r.id === SAMPLE_ROOM)) ? wanted : rooms?.[0]?.id) || "";

  const loadRooms = useCallback(async () => {
    const j = await fetch("/api/rooms", { cache: "no-store" }).then((r) => r.json()).catch(() => ({ data: [] }));
    const sample = !sampleHidden() && await accountIsEmpty();
    setRooms([...(sample ? [sampleRoomCard()] : []), ...(j.data ?? [])]); setSignedIn(sample || j.connected !== false); setError(sample ? "" : j.error ?? "");
  }, []);
  const loadRoom = useCallback(async () => {
    if (!id) { setRoom(null); return; }
    if (id === SAMPLE_ROOM) { setRoom((r) => r?.id === SAMPLE_ROOM ? r : sampleRoom()); return; }
    const r = await fetch(`/api/rooms/${id}`, { cache: "no-store" });
    const j = await r.json().catch(() => ({}));
    if (r.ok) setRoom(j.data); else setRoom(null);
  }, [id]);
  useEffect(() => {
    void loadRooms();
    const again = () => void loadRooms();
    window.addEventListener(SAMPLE_EVENT, again);
    return () => window.removeEventListener(SAMPLE_EVENT, again);
  }, [loadRooms]);
  useEffect(() => { void loadRoom(); }, [loadRoom]);

  const act = useCallback(async (body: object) => {
    if (id === SAMPLE_ROOM) {
      const next = changeSampleRoom(room ?? sampleRoom(), body as Record<string, unknown>);
      if (next) setRoom(next);
      return Boolean(next);
    }
    const r = await fetch(`/api/rooms/${id}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) { toast({ tone: "danger", title: j.error ?? "Something went wrong" }); return false; }
    if (j.data?.items) setRoom(j.data);
    return true;
  }, [id, room, toast]);

  const go = (next: { room?: string; tab?: Tab }) => {
    const q = new URLSearchParams(params.toString());
    if (next.room) q.set("room", next.room);
    if (next.tab) q.set("tab", next.tab);
    router.replace(`/app/room?${q.toString()}`, { scroll: false });
  };

  async function preview() {
    if (!room) return;
    let link = room.links.find((l) => l.active && l.label === PREVIEW_LABEL);
    if (!link) {
      await act({ op: "create-link", label: PREVIEW_LABEL, requireEmail: false });
      const j = await fetch(`/api/rooms/${room.id}`, { cache: "no-store" }).then((r) => r.json());
      setRoom(j.data); link = (j.data as RoomFull).links.find((l) => l.label === PREVIEW_LABEL);
    }
    if (link) window.open(`/d/${link.token}`, "_blank", "noopener");
  }

  const header = (
    <div className={a.pageHead}>
      <div>
        <PageTitle>Data Room</PageTitle>
        <p className={a.pageSub}>Send one link. See who read what.</p>
      </div>
    </div>
  );

  if (!signedIn) return <div className={a.page}>{header}<Panel>
    <Blank icon="deal-room" title="Sign in to create a data room" actions={<Link href="/login?next=/app/room" className="btn btn-primary">Sign in</Link>}>
      Your files, and who can open them.
    </Blank>
  </Panel></div>;
  if (rooms === null) return <div className={a.page}>{header}<div className={s.skeleton} /></div>;
  if (error) return <div className={a.page}>{header}<div className={s.card}><p className={s.emptyLine}>{error}</p></div><div style={{ marginTop: 24 }}><VerifiedNumbers /></div></div>;
  if (rooms.length === 0) return <div className={a.page}>{header}<NewRoom onCreated={(rid) => { void loadRooms(); go({ room: rid }); }} /></div>;

  // Your own previews don't count as visits.
  const PREVIEW = PREVIEW_LABEL;
  const previewIds = new Set(room?.links.filter((l) => l.label === PREVIEW).map((l) => l.id) ?? []);
  const shown: RoomFull | null = room && { ...room, links: room.links.filter((l) => l.label !== PREVIEW), visits: room.visits.filter((v) => !previewIds.has(v.link_id)) };

  const TABS: { k: Tab; label: string; n?: number }[] = [
    { k: "room", label: "Room" },
    { k: "share", label: "Share", n: shown?.links.length },
    { k: "analytics", label: "Analytics", n: shown?.visits.length },
    { k: "verified", label: "Verified numbers" },
  ];

  return (
    <div className={a.page}>
      <div className={s.top}>
        <div className={s.roomPick}>
          <select className={s.select} value={id} onChange={(e) => e.target.value === "__new" ? setCreating(true) : go({ room: e.target.value })} aria-label="Switch room">
            {rooms.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
            <option value="__new">+ New room…</option>
          </select>
        </div>
        {room && <span className={s.updated}>{KIND_LABEL[room.kind]} · Updated {date(room.updated_at)}</span>}
      </div>

      {creating && (
        <div className={s.card} style={{ marginBottom: 16 }}>
          <div className={s.cardHead}><h3>New room</h3><button className={s.iconBtn} onClick={() => setCreating(false)} aria-label="Close"><Icon name="x" size="sm" /></button></div>
          <NewRoom compact onCreated={(rid) => { setCreating(false); void loadRooms(); go({ room: rid }); }} />
        </div>
      )}

      {!room || !shown ? <div className={s.skeleton} /> : (
        <>
          <div className={s.roomHead}>
            <span className={s.roomMark} data-kind={room.kind} aria-hidden="true">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                <rect x="3.5" y="4" width="17" height="16" rx="3" />
                <path d="M3.5 9h17" />
                <circle cx="12" cy="14.5" r="2.2" />
                <path d="M12 16.7V18" />
              </svg>
            </span>
            <div><h1>{room.name}{room.id === SAMPLE_ROOM && <span className={s.sampleTag}>Sample</span>}</h1>{room.summary && <p>{room.summary}</p>}</div>
            <div className={s.headActions}>
              {room.id !== SAMPLE_ROOM && <button className="btn btn-outline btn-sm" onClick={preview}><Icon name="eye" size="sm" />Preview</button>}
              <button className="btn btn-signal btn-sm" onClick={() => go({ tab: "share" })}><Icon name="plus" size="sm" />Create link</button>
            </div>
          </div>

          <TabStrip className={s.tabs} label="Data Room">
            {TABS.map((t) => (
              <button key={t.k} role="tab" tabIndex={tab === t.k ? 0 : -1} aria-selected={tab === t.k} className={s.tab} onClick={() => go({ tab: t.k })}>
                {t.label}{t.n ? <em>{t.n}</em> : null}
              </button>
            ))}
          </TabStrip>

          {tab === "room" && <div style={{ marginBottom: 18 }}>
            <Overview label="Room overview" items={[
              { label: "Files", icon: "folder", value: room.items.length.toLocaleString() },
              { label: "Share links", icon: "link", tone: "violet", value: shown.links.length.toLocaleString(), select: () => go({ tab: "share" }) },
              { label: "Visits", icon: "eye", tone: "green", value: shown.visits.length.toLocaleString(), select: () => go({ tab: "analytics" }) },
            ]} />
          </div>}
          {tab === "room" && <RoomTab key={room.id} room={room} act={act} reload={loadRoom} />}
          {tab === "share" && <ShareTab key={room.id} room={shown} act={act} forWho={(params.get("for") ?? "").slice(0, 80)} reply={params.get("reply") ?? ""} />}
          {tab === "analytics" && <AnalyticsTab room={shown} />}
          {tab === "verified" && <VerifiedNumbers />}
        </>
      )}
    </div>
  );
}

export default function DataRoomPage() {
  return <Suspense fallback={null}><DataRoom /></Suspense>;
}
