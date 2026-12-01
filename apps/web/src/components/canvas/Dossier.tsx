"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { AnimatePresence, motion } from "motion/react";
import { Fragment, useEffect, useMemo, useState } from "react";
import { Icon } from "@/components/Icon";
import type { Deal, ReceiptCheck } from "@/lib/types";
import { Receipt } from "./Receipt";
import { STATE, draftWords, fmtDate, initials } from "./state";
import s from "./deal.module.css";

const STOP = new Set("about after again also because before being could every first from have just like make more most much only other over really should some still than that their them then there these they this those through very want were what when where which while with would your you're".split(" "));
const keyTerms = (t: string) => new Set((t.toLowerCase().match(/[a-z][a-z'-]{3,}/g) ?? []).filter((w) => !STOP.has(w)));

/** Marks the words of the source that the draft actually uses: the "human diff". */
function Highlighted({ quote, draft }: { quote: string; draft: string }) {
  const used = useMemo(() => keyTerms(draft), [draft]);
  return (
    <>
      {quote.split(/(\s+)/).map((tok, i) => {
        const w = tok.toLowerCase().replace(/[^a-z'-]/g, "");
        return used.has(w) ? <mark key={i} className={s.mark}>{tok}</mark> : <Fragment key={i}>{tok}</Fragment>;
      })}
    </>
  );
}

type Props = {
  deal: Deal | null;
  onClose: () => void;
  onGenerate: (d: Deal) => Promise<void>;
  onEdit: (d: Deal, draft: { subject: string; body: string }) => void;
  onState: (d: Deal, state: Deal["state"]) => void;
};

export function DossierPanel({ deal, onClose, onGenerate, onEdit, onState }: Props) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [mail, setMail] = useState<ReceiptCheck | null>(null);

  const d = deal;
  const dossier = d?.dossier;

  useEffect(() => {
    setErr(""); setMail(null);
    if (!d) return;
    let live = true;
    fetch("/api/verify", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ emails: [d.person.email ?? null] }) })
      .then((r) => r.json()).then((j) => { if (live) setMail(j.results?.[0] ?? null); }).catch(() => {});
    return () => { live = false; };
  }, [d?.id, d?.person.email]); // eslint-disable-line react-hooks/exhaustive-deps

  async function generate() {
    if (!d) return;
    setBusy(true); setErr("");
    try { await onGenerate(d); } catch (e) { setErr((e as Error).message); } finally { setBusy(false); }
  }

  const n = dossier ? draftWords(dossier.draft.body) : 0;
  const editable = d && (d.state === "found" || d.state === "approval");

  return (
    <Dialog.Root open={Boolean(d)} onOpenChange={(o) => { if (!o) onClose(); }}>
      <AnimatePresence>
        {d && (
          <Dialog.Portal forceMount>
            <Dialog.Overlay asChild forceMount>
              <motion.div className={s.scrim} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.15 }} />
            </Dialog.Overlay>
            <Dialog.Content asChild forceMount aria-describedby={undefined}>
              <motion.aside className={s.sheet} initial={{ x: 40, opacity: 0 }} animate={{ x: 0, opacity: 1 }} exit={{ x: 40, opacity: 0 }} transition={{ type: "spring", stiffness: 520, damping: 42 }}>
                <header className={s.sheetHead}>
                  <span className={s.bigAvatar}>{initials(d.person.name)}</span>
                  <div style={{ minWidth: 0 }}>
                    <Dialog.Title className={s.sheetTitle}>{d.person.name}</Dialog.Title>
                    <div className={s.sheetSub}>{[d.person.title, d.person.company, d.person.location].filter(Boolean).join(" · ")}</div>
                  </div>
                  <span className={`${s.pill} ${s[`tone_${STATE[d.state].tone}`]}`}><i />{STATE[d.state].label}</span>
                  <Dialog.Close className="btn btn-quiet btn-sm btn-icon" aria-label="Close"><Icon name="x" size="md" /></Dialog.Close>
                </header>

                <div className={s.facts}>
                  <span className={`${s.fact} ${mail?.state === "pass" ? s.factOk : mail?.state === "fail" ? s.factBad : ""}`}>
                    {mail?.state === "pass" ? <Icon name="check" size="xs" /> : mail?.state === "fail" ? <Icon name="alert" size="xs" /> : null}
                    {d.person.email ? <span className="num">{d.person.email}</span> : "Email found at send"}
                    {mail && <span className={s.factDetail}>{mail.detail}</span>}
                  </span>
                  {d.person.linkedin && <a className={s.fact} href={d.person.linkedin} target="_blank" rel="noreferrer">LinkedIn <Icon name="arrow-up-right" size="xs" /></a>}
                  {dossier?.demo && <span className="badge">Sample dossier</span>}
                </div>

                {!dossier ? (
                  <div className={s.emptyDossier}>
                    <p>No dossier yet. The agent looks for one recent public statement by {d.person.name.split(" ")[0]} and writes a 50-word email that cites it.</p>
                    <button className="btn btn-primary" onClick={generate} disabled={busy}>{busy ? <><Icon name="loader" size="sm" className="spin" /> Researching…</> : "Build dossier"}</button>
                    {err && <p className={s.err}>{err}</p>}
                  </div>
                ) : (
                  <>
                    {dossier.whyFit && <p className={s.why}><span className="label-mono">Why them</span>{dossier.whyFit}</p>}
                    <div className={s.diff}>
                      <section className={s.source}>
                        <div className={s.colHead}><span className="label-mono">Source</span>{dossier.signal.found && <span className="num">{dossier.signal.kind} · {fmtDate(dossier.signal.date) || "undated"}</span>}</div>
                        {dossier.signal.found ? (
                          <>
                            <blockquote className={s.quote}><Highlighted quote={dossier.signal.quote} draft={dossier.draft.body} /></blockquote>
                            <div className={s.cite}>
                              <span>{dossier.signal.source}</span>
                              {dossier.signal.url && <a href={dossier.signal.url} target="_blank" rel="noreferrer">Open <Icon name="arrow-up-right" size="xs" /></a>}
                            </div>
                            <p className={s.hint}>Highlighted words are the ones the draft uses. Check them against the source before you stamp.</p>
                          </>
                        ) : (
                          <div className={s.noSource}><Icon name="alert" size="sm" /><span>No public statement found. This draft cites nothing specific — read it twice before approving.</span></div>
                        )}
                      </section>
                      <section className={s.draft}>
                        <div className={s.colHead}><span className="label-mono">Draft</span><span className={`num ${n > 50 ? s.over : ""}`}>{n}/50 words</span></div>
                        <input className={s.subject} value={dossier.draft.subject} disabled={!editable} aria-label="Subject"
                          onChange={(e) => onEdit(d, { ...dossier.draft, subject: e.target.value })} />
                        <textarea className={s.body} value={dossier.draft.body} disabled={!editable} aria-label="Email body"
                          onChange={(e) => onEdit(d, { ...dossier.draft, body: e.target.value })} />
                      </section>
                    </div>
                    {err && <p className={s.err}>{err}</p>}
                  </>
                )}

                {d.receipt && <Receipt r={d.receipt} />}

                {editable && dossier && (
                  <footer className={s.sheetFoot}>
                    <button className="btn btn-quiet btn-sm" onClick={generate} disabled={busy}>{busy ? <Icon name="loader" size="sm" className="spin" /> : <Icon name="retry" size="sm" />} Research again</button>
                    {d.state === "approval" ? (
                      <button className="btn btn-ghost btn-sm" onClick={() => onState(d, "found")}>Take out of batch</button>
                    ) : (
                      <button className="btn btn-primary btn-sm" onClick={() => { onState(d, "approval"); onClose(); }}>Add to batch</button>
                    )}
                  </footer>
                )}
              </motion.aside>
            </Dialog.Content>
          </Dialog.Portal>
        )}
      </AnimatePresence>
    </Dialog.Root>
  );
}
