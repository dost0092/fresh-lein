"use client";

import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/Icon";
import { useToast } from "@/components/ui/kit";
import { workspaceFetch } from "@/lib/sampleClient";
import { STAGES, STATUS_OF, stageLabel, stageOf, type Kind, type Stage } from "@/lib/stages";
import type { Reply } from "@/lib/types";
import s from "./leadTools.module.css";

/** Work a lead from the thread: pipeline stage, a private note, and "answered elsewhere". */
export function LeadTools({ reply, kind, onChange }: { reply: Reply; kind: Kind; onChange: (patch: Partial<Reply>) => void }) {
  const [stage, setStage] = useState<Stage>(stageOf(reply));
  const [note, setNote] = useState("");
  const [saved, setSaved] = useState("");
  const [openNote, setOpenNote] = useState(false);
  const [busy, setBusy] = useState("");
  const loaded = useRef("");
  const toast = useToast();
  const key = `${reply.campaignId}:${reply.personId}`;

  useEffect(() => {
    setNote(""); setSaved(""); setOpenNote(false);
    loaded.current = key;
    workspaceFetch(`/api/inbox/lead?campaignId=${encodeURIComponent(reply.campaignId)}&personId=${encodeURIComponent(reply.personId)}`)
      .then((r) => r.json()).then((j: { note?: string }) => {
        if (loaded.current !== key || !j.note) return;
        setNote(j.note); setSaved(j.note); setOpenNote(true);
      }).catch(() => {});
  }, [key, reply.campaignId, reply.personId]);

  async function post(body: Record<string, unknown>, what: string) {
    setBusy(what);
    try {
      const r = await workspaceFetch("/api/inbox/lead", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ campaignId: reply.campaignId, personId: reply.personId, ...body }) });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error ?? "Couldn't save.");
      return j as { demo?: boolean };
    } catch (e) {
      toast({ tone: "danger", title: "Couldn’t save", body: (e as Error).message });
      return null;
    } finally { setBusy(""); }
  }

  async function pickStage(next: Stage) {
    const prev = stage;
    setStage(next);
    const r = await post({ status: STATUS_OF[next] }, "stage");
    if (r) onChange({ leadStatus: STATUS_OF[next] });
    if (!r) setStage(prev);
    else toast({ tone: "ok", title: `${reply.name}: ${stageLabel(next, kind)}`, body: r.demo ? "Sample: this isn’t saved." : undefined });
  }

  async function saveNote() {
    if (note === saved) return;
    const r = await post({ note }, "note");
    if (r) setSaved(note);
  }

  async function markReplied() {
    const r = await post({ replied: true }, "replied");
    if (r) onChange({ needsReply: false });
    if (r) toast({ tone: "ok", title: "Marked as answered", body: "Follow-ups to this person stop." });
  }

  return (
    <div className={s.tools}>
      <div className={s.bar}>
        <label className={s.stage}>
          <Icon name="tag" size="sm" />
          <select value={stage} onChange={(e) => pickStage(e.target.value as Stage)} disabled={busy === "stage"} aria-label="Pipeline stage">
            {STAGES.map((x) => <option key={x} value={x}>{stageLabel(x, kind)}</option>)}
          </select>
        </label>
        <button type="button" className="btn btn-quiet btn-sm" onClick={() => setOpenNote((v) => !v)} aria-expanded={openNote}>
          <Icon name="note" size="sm" />{saved ? "Note" : "Add note"}
        </button>
        <button type="button" className="btn btn-quiet btn-sm" onClick={markReplied} disabled={busy === "replied"} title="You answered outside FreshLien: stop the follow-ups">
          {busy === "replied" ? <Icon name="loader" size="sm" className="spin" /> : <Icon name="mail-check" size="sm" />}Answered elsewhere
        </button>
      </div>
      {openNote && (
        <div className={s.noteWrap}>
          <textarea className="input" rows={2} value={note} onChange={(e) => setNote(e.target.value)} onBlur={saveNote} maxLength={4000}
            placeholder="Only your team sees this. Saved when you click away." aria-label={`Note about ${reply.name}`} />
          <span className={s.noteState}>{busy === "note" ? "Saving…" : note !== saved ? "Unsaved" : saved ? "Saved" : ""}</span>
        </div>
      )}
    </div>
  );
}
