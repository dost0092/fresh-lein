"use client";

import { PageTitle } from "@/components/app/Sheet";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { Icon } from "@/components/Icon";
import { useToast } from "@/components/ui/kit";
import { useAccount } from "@/components/app/useAccount";
import { Slide } from "@/components/room/Slide";
import { OUTLINES, type Deck, type RoomFull, type Slide as SlideT } from "@/lib/rooms";
import s from "@/components/room/deck.module.css";

const DRAFT_KEY = "fl-deck-answers";

/** Step 1: a short interview, one question per slide. */
function Interview({ template, setTemplate, company, setCompany, tagline, setTagline, answers, setAnswers, busy, onDraft }: {
  template: Deck["template"]; setTemplate: (t: Deck["template"]) => void;
  company: string; setCompany: (v: string) => void; tagline: string; setTagline: (v: string) => void;
  answers: Record<string, string>; setAnswers: (a: Record<string, string>) => void; busy: boolean; onDraft: () => void;
}) {
  const outline = OUTLINES[template].filter((o) => o.kind !== "cover");
  const filled = outline.filter((o) => (answers[o.kind] ?? "").trim().length > 8).length;
  return (
    <div className={s.interview}>
      <div className={s.intHead}>
        <p className={s.step}>Step 1 of 2</p>
        <PageTitle icon="slides">Deck builder</PageTitle>
        <p>Choose a format and answer one question per slide. You can fill in missing details when you review your draft.</p>
      </div>

      <div className={s.templates} role="radiogroup" aria-label="Deck type">
        <button type="button" role="radio" aria-checked={template === "voice"} onClick={() => setTemplate("voice")}>
          <Icon name="target" size="md" /><b>Virtual receptionist</b><small>6 slides · sample call to demo</small>
        </button>
        <button type="button" role="radio" aria-checked={template === "investor"} onClick={() => setTemplate("investor")}>
          <Icon name="raise" size="md" /><b>Investor pitch deck</b><small>10 slides · problem to the ask</small>
        </button>
        <button type="button" role="radio" aria-checked={template === "property"} onClick={() => setTemplate("property")}>
          <Icon name="home" size="md" /><b>Property offering</b><small>6 slides · for buyers and investors</small>
        </button>
      </div>

      <div className={s.qGrid}>
        <label className="field">
          <span className="label">{template === "property" ? "Property name" : "Company name"}</span>
          <input className="input" value={company} onChange={(e) => setCompany(e.target.value)} maxLength={60} placeholder={template === "property" ? "Villa 14, Palm Jumeirah" : "Ledgerly"} />
        </label>
        <label className="field">
          <span className="label">One line</span>
          <input className="input" value={tagline} onChange={(e) => setTagline(e.target.value)} maxLength={120} placeholder={OUTLINES[template][0].example.split(" — ")[1] ?? ""} />
        </label>
      </div>

      <ol className={s.questions}>
        {outline.map((o, i) => (
          <li key={o.kind}>
            <span className={s.qNum} data-done={(answers[o.kind] ?? "").trim().length > 8 || undefined}>{(answers[o.kind] ?? "").trim().length > 8 ? <Icon name="check" size="xs" /> : i + 1}</span>
            <label className={s.q}>
              <span><b>{o.title}</b><small>{o.ask}</small></span>
              <textarea className="textarea" rows={2} value={answers[o.kind] ?? ""} onChange={(e) => setAnswers({ ...answers, [o.kind]: e.target.value })} placeholder={`e.g. ${o.example}`} />
            </label>
          </li>
        ))}
      </ol>

      <div className={s.intFoot}>
        <span className={s.meter}><i style={{ width: `${(filled / outline.length) * 100}%` }} /></span>
        <span className={s.muted}>{filled} of {outline.length} answered</span>
        <button className="btn btn-signal" onClick={onDraft} disabled={busy || !company.trim()}>
          {busy ? <><Icon name="loader" size="sm" className="spin" />Writing your slides…</> : <>Draft my deck <Icon name="arrow-right" size="sm" /></>}
        </button>
      </div>
    </div>
  );
}

/** Step 2: edit slide by slide, then save to the room, present, or download. */
function Editor({ deck, setDeck, name, setName, saving, saved, onSave, onBack }: {
  deck: Deck; setDeck: (d: Deck) => void; name: string; setName: (v: string) => void;
  saving: boolean; saved: boolean; onSave: () => void; onBack: () => void;
}) {
  const [i, setI] = useState(0);
  const [presenting, setPresenting] = useState(false);
  const stage = useRef<HTMLDivElement>(null);
  const slide = deck.slides[i] ?? deck.slides[0];
  const update = (patch: Partial<SlideT>) => setDeck({ ...deck, slides: deck.slides.map((x, n) => (n === i ? { ...x, ...patch } : x)) });
  const move = (d: -1 | 1) => {
    const j = i + d;
    if (j < 1 || j >= deck.slides.length || i === 0) return;
    const next = [...deck.slides];
    [next[i], next[j]] = [next[j], next[i]];
    setDeck({ ...deck, slides: next }); setI(j);
  };

  useEffect(() => {
    if (!presenting) return;
    const key = (e: KeyboardEvent) => {
      if (["ArrowRight", " ", "PageDown"].includes(e.key)) setI((n) => Math.min(deck.slides.length - 1, n + 1));
      if (["ArrowLeft", "PageUp"].includes(e.key)) setI((n) => Math.max(0, n - 1));
      if (e.key === "Escape") setPresenting(false);
    };
    const exit = () => { if (!document.fullscreenElement) setPresenting(false); };
    window.addEventListener("keydown", key);
    document.addEventListener("fullscreenchange", exit);
    return () => { window.removeEventListener("keydown", key); document.removeEventListener("fullscreenchange", exit); };
  }, [presenting, deck.slides.length]);

  function present() {
    setPresenting(true);
    void stage.current?.requestFullscreen?.().catch(() => {});
  }
  function pdf() {
    sessionStorage.setItem("fl-print-deck", JSON.stringify(deck));
    window.open("/print/deck", "_blank");
  }

  return (
    <div className={s.editor}>
      <div className={s.bar}>
        <button className={s.back} onClick={onBack}><Icon name="arrow-left" size="sm" />Answers</button>
        <input className={s.nameInput} value={name} onChange={(e) => setName(e.target.value)} aria-label="Deck name" />
        <span className={s.saveState}>{saving ? "Saving…" : saved ? "Saved to room" : "Not saved yet"}</span>
        <div className={s.barActions}>
          <button className="btn btn-ghost btn-sm" onClick={present}><Icon name="play" size="sm" />Present</button>
          <button className="btn btn-outline btn-sm" onClick={pdf}><Icon name="print" size="sm" />Download PDF</button>
          <button className="btn btn-signal btn-sm" onClick={onSave} disabled={saving}><Icon name="check" size="sm" />Save to room</button>
        </div>
      </div>

      <div className={s.workspace}>
        <ol className={s.thumbs} aria-label="Slides">
          {deck.slides.map((x, n) => (
            <li key={n}>
              <button aria-current={n === i || undefined} onClick={() => setI(n)}>
                <span className={s.thumbNum}>{n + 1}</span>
                <span className={s.thumb}><Slide deck={deck} slide={x} index={n} /></span>
              </button>
            </li>
          ))}
        </ol>

        <div className={s.stage} ref={stage} data-present={presenting || undefined} onClick={() => presenting && setI((n) => Math.min(deck.slides.length - 1, n + 1))}>
          <div className={s.frame}><Slide deck={deck} slide={slide} index={i} /></div>
          {presenting ? <span className={s.presentHint}>{i + 1} / {deck.slides.length} · arrows to move · Esc to exit</span> : (
            <div className={s.nav}>
              <button className={s.navBtn} onClick={() => setI(Math.max(0, i - 1))} disabled={i === 0} aria-label="Previous slide"><Icon name="chevron-left" size="sm" /></button>
              <span className="num">{i + 1} / {deck.slides.length}</span>
              <button className={s.navBtn} onClick={() => setI(Math.min(deck.slides.length - 1, i + 1))} disabled={i === deck.slides.length - 1} aria-label="Next slide"><Icon name="chevron-right" size="sm" /></button>
            </div>
          )}
        </div>

        <aside className={s.panel} aria-label="Edit slide">
          <p className={s.panelLabel}>Slide {i + 1} · {OUTLINES[deck.template].find((o) => o.kind === slide.kind)?.title}</p>
          <label className="field"><span className="label">{slide.kind === "cover" ? "Name" : "Headline"}</span>
            <textarea className="textarea" rows={2} value={slide.title} onChange={(e) => update({ title: e.target.value })} />
          </label>
          <label className="field"><span className="label">{slide.kind === "cover" ? "One line" : "Points, one per line"}</span>
            <textarea className="textarea" rows={6} value={slide.lines.join("\n")} onChange={(e) => update({ lines: e.target.value.split("\n").slice(0, slide.kind === "cover" ? 1 : 5) })} />
          </label>
          {slide.kind !== "cover" && (
            <div className="field">
              <span className="label">Big numbers <span className={s.muted}>(up to 3)</span></span>
              {(slide.stats ?? []).map((st, n) => (
                <div key={n} className={s.statRow}>
                  <input className="input" value={st.value} placeholder="$42k" onChange={(e) => update({ stats: (slide.stats ?? []).map((x, m) => (m === n ? { ...x, value: e.target.value } : x)) })} aria-label="Value" />
                  <input className="input" value={st.label} placeholder="MRR" onChange={(e) => update({ stats: (slide.stats ?? []).map((x, m) => (m === n ? { ...x, label: e.target.value } : x)) })} aria-label="Label" />
                  <button className={s.iconBtn} onClick={() => update({ stats: (slide.stats ?? []).filter((_, m) => m !== n) })} aria-label="Remove number"><Icon name="x" size="sm" /></button>
                </div>
              ))}
              {(slide.stats ?? []).length < 3 && <button className="btn btn-ghost btn-xs" onClick={() => update({ stats: [...(slide.stats ?? []), { value: "", label: "" }] })}><Icon name="plus" size="sm" />Add a number</button>}
            </div>
          )}
          {slide.kind !== "cover" && (
            <div className={s.panelFoot}>
              <button className="btn btn-ghost btn-xs" onClick={() => move(-1)} disabled={i <= 1}><Icon name="arrow-up" size="sm" />Move up</button>
              <button className="btn btn-ghost btn-xs" onClick={() => move(1)} disabled={i >= deck.slides.length - 1}>Move down</button>
              <button className="btn btn-ghost btn-xs" onClick={() => { setDeck({ ...deck, slides: deck.slides.filter((_, n) => n !== i) }); setI(Math.max(0, i - 1)); }}><Icon name="trash" size="sm" />Remove</button>
            </div>
          )}
          <p className={s.tip}><Icon name="info" size="xs" />Use a concrete example and make the next step easy to find.</p>
        </aside>
      </div>
    </div>
  );
}

function DeckBuilder() {
  const params = useSearchParams();
  const router = useRouter();
  const toast = useToast();
  const { project } = useAccount();
  const roomId = params.get("room") ?? "";
  const itemId = params.get("item") ?? "";
  const folder = params.get("folder") ?? undefined;
  const [template, setTemplate] = useState<Deck["template"]>("voice");
  const [company, setCompany] = useState("");
  const [tagline, setTagline] = useState("");
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [deck, setDeck] = useState<Deck | null>(null);
  const [name, setName] = useState("");
  const [savedId, setSavedId] = useState(itemId);
  const [busy, setBusy] = useState(false);
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [loading, setLoading] = useState(Boolean(itemId || roomId));

  // Editing an existing deck, or starting one in a room (the room's kind picks the template).
  // Opened straight from the sidebar: use the latest room, or make one for the deck.
  const [noRoom, setNoRoom] = useState(false);
  const finding = useRef(false);
  useEffect(() => {
    if (roomId || finding.current) return;
    finding.current = true;
    void (async () => {
      const list = await fetch("/api/rooms").then((r) => r.json()).catch(() => ({}));
      let id = (Array.isArray(list?.data) && list.data[0]?.id) as string | undefined;
      if (!id) {
        const made = await fetch("/api/rooms", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: project?.name ? `${project.name} · Data room` : "My data room", kind: project?.vertical === "real_estate" ? "property" : project?.vertical === "fundraising" ? "raise" : "sale" }) }).then((r) => r.json()).catch(() => ({}));
        id = made?.data?.id;
      }
      if (id) router.replace(`/app/room/deck?room=${id}`, { scroll: false });
      else setNoRoom(true);
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roomId]);

  useEffect(() => {
    if (!roomId) return;
    fetch(`/api/rooms/${roomId}`).then((r) => r.json()).then((j) => {
      const room = j.data as RoomFull | undefined;
      if (!room) return;
      setTemplate(room.kind === "property" ? "property" : room.kind === "raise" ? "investor" : "voice");
      const it = room.items.find((x) => x.id === itemId);
      if (it?.deck) { setDeck(it.deck); setName(it.name); setTemplate(it.deck.template); setCompany(it.deck.company); setTagline(it.deck.tagline); }
    }).finally(() => setLoading(false));
  }, [roomId, itemId]);

  // Prefill from the project, and keep unsaved answers across reloads.
  useEffect(() => {
    try {
      const d = JSON.parse(localStorage.getItem(DRAFT_KEY) ?? "null");
      if (d && !itemId) { setAnswers(d.answers ?? {}); setCompany((c) => c || d.company || ""); setTagline((t) => t || d.tagline || ""); }
    } catch { /* ignore */ }
  }, [itemId]);
  useEffect(() => { if (project && !itemId) { setCompany((c) => c || project.name); setTagline((t) => t || project.summary.slice(0, 120)); } }, [project, itemId]);
  useEffect(() => { if (!itemId) try { localStorage.setItem(DRAFT_KEY, JSON.stringify({ answers, company, tagline })); } catch { /* ignore */ } }, [answers, company, tagline, itemId]);

  const editDeck = useCallback((d: Deck) => { setDeck(d); setDirty(true); }, []);

  async function draft() {
    setBusy(true);
    const r = await fetch(`/api/rooms/${roomId}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ op: "draft-deck", template, company, tagline, answers }) });
    const j = await r.json().catch(() => ({}));
    setBusy(false);
    if (!r.ok) { toast({ tone: "danger", title: j.error ?? "Couldn't draft the deck" }); return; }
    setDeck(j.data); setDirty(true);
    setName((n) => n || `${company} ${template === "voice" ? "receptionist demo" : template === "property" ? "offering" : "pitch deck"}`);
    if (j.warning) toast({ tone: "info", title: "Drafted from your answers", body: j.warning });
  }

  async function save() {
    if (!deck) return;
    setSaving(true);
    const r = await fetch(`/api/rooms/${roomId}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ op: "save-deck", deck, name, itemId: savedId || undefined, folder }) });
    const j = await r.json().catch(() => ({}));
    setSaving(false);
    if (!r.ok) { toast({ tone: "danger", title: j.error ?? "Couldn't save" }); return; }
    setSavedId(j.data.id); setDirty(false);
    if (!itemId) { try { localStorage.removeItem(DRAFT_KEY); } catch { /* ignore */ } router.replace(`/app/room/deck?room=${roomId}&item=${j.data.id}`, { scroll: false }); }
    toast({ tone: "ok", title: "Saved to your data room", action: { label: "Open room", onClick: () => router.push(`/app/room?room=${roomId}`) } });
  }

  if (!roomId && !noRoom) return <div className={s.loading}><Icon name="loader" size="md" className="spin" /></div>;
  if (!roomId) {
    return (
      <div className={s.noRoom}>
        <Icon name="slides" size="lg" />
        <h1>Sign in to build a deck</h1>
        <p>Your deck is saved in your data room, so it's ready to share and you can see who reads it.</p>
        <Link href="/login?next=/app/room/deck" className="btn btn-signal">Sign in</Link>
      </div>
    );
  }
  if (loading) return <div className={s.loading}><Icon name="loader" size="md" className="spin" /></div>;

  return (
    <div className={s.page}>
      <Link href={`/app/room?room=${roomId}`} className={s.backLink}><Icon name="arrow-left" size="xs" />Back to the room</Link>
      {deck
        ? <Editor deck={deck} setDeck={editDeck} name={name} setName={(v) => { setName(v); setDirty(true); }} saving={saving} saved={!dirty && Boolean(savedId)} onSave={save} onBack={() => setDeck(null)} />
        : <Interview template={template} setTemplate={setTemplate} company={company} setCompany={setCompany} tagline={tagline} setTagline={setTagline} answers={answers} setAnswers={setAnswers} busy={busy} onDraft={draft} />}
    </div>
  );
}

export default function DeckPage() {
  return <Suspense fallback={null}><DeckBuilder /></Suspense>;
}
