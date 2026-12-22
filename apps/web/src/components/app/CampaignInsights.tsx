"use client";

import { useEffect, useState } from "react";
import { Icon } from "@/components/Icon";
import { Segmented, Skeleton, useToast } from "@/components/ui/kit";
import { workspaceFetch } from "@/lib/sampleClient";
import type { Copy, StepPerformance } from "@/lib/explee";
import s from "./insights.module.css";

type Insights = { steps: StepPerformance[]; copy: Copy | null };

const cache = new Map<string, Promise<{ data: Insights; demo: boolean }>>();
function useInsights(id: string) {
  const [state, setState] = useState<{ data?: Insights; demo?: boolean; error?: string }>({});
  useEffect(() => {
    if (!cache.has(id)) {
      cache.set(id, workspaceFetch(`/api/campaigns/${id}/insights`, { cache: "no-store" }).then(async (r) => {
        const j = await r.json();
        if (!r.ok) throw new Error(j.error ?? "Couldn't load.");
        return j;
      }));
    }
    let live = true;
    cache.get(id)!.then((j) => live && setState(j)).catch((e: Error) => { cache.delete(id); if (live) setState({ error: e.message }); });
    return () => { live = false; };
  }, [id]);
  return state;
}

/** Replies by email step: which email in the sequence actually gets answers. */
export function StepPerformanceTable({ id }: { id: string }) {
  const { data, demo, error } = useInsights(id);
  if (error) return <p className={s.muted}>{error}</p>;
  if (!data) return <Skeleton h={120} />;
  if (!data.steps.length) return <p className={s.muted}>Numbers per email appear once the first emails go out.</p>;
  const best = Math.max(...data.steps.map((x) => x.reply_rate_pct ?? (x.emails_sent ? (x.replies / x.emails_sent) * 100 : 0)), 0.0001);
  return (
    <div className={s.steps}>
      <div className={s.stepsHead}><span className="label-mono">By email{demo ? " · sample" : ""}</span><span className="label-mono">Reply rate</span></div>
      {data.steps.map((x) => {
        const rate = x.reply_rate_pct ?? (x.emails_sent ? (x.replies / x.emails_sent) * 100 : 0);
        return (
          <div key={x.step} className={s.step}>
            <span className={s.stepName}>{x.step === 1 ? "First email" : `Follow-up ${x.step - 1}`}</span>
            <span className={s.stepBar}><span style={{ width: `${(rate / best) * 100}%` }} /></span>
            <span className={s.stepRate}>{rate.toFixed(1)}%</span>
            <span className={s.stepMeta}>{x.replies} of {x.emails_sent.toLocaleString()} · {x.hot_replies} hot</span>
          </div>
        );
      })}
    </div>
  );
}

/** What the first email is written from: guidance for the agent, or your own words. */
export function CopyEditor({ id }: { id: string }) {
  const { data, demo, error } = useInsights(id);
  const [mode, setMode] = useState<"instructions" | "my_copy">("instructions");
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [saving, setSaving] = useState(false);
  const [warnings, setWarnings] = useState<string[]>([]);
  const toast = useToast();

  useEffect(() => {
    if (!data?.copy) return;
    setMode(data.copy.mode); setSubject(data.copy.subject ?? ""); setBody(data.copy.body ?? ""); setWarnings(data.copy.warnings ?? []);
  }, [data]);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    const r = await workspaceFetch(`/api/campaigns/${id}/insights`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ mode, subject, body }) });
    const j = await r.json().catch(() => ({}));
    setSaving(false);
    if (!r.ok) { toast({ tone: "danger", title: "Couldn’t save", body: j.error }); return; }
    setWarnings(j.data?.warnings ?? []);
    toast({ tone: "ok", title: j.demo ? "Saved (demo)" : "First email updated", body: mode === "my_copy" ? "New emails use your copy, filled in per person." : "Your autopilot writes each new email from your guidance." });
  }

  if (error) return <p className={s.muted}>{error}</p>;
  if (!data) return <Skeleton h={160} />;
  return (
    <form className={s.copy} onSubmit={save}>
      <div className={s.copyHead}>
        <span className="label-mono">First email{demo ? " · sample" : ""}</span>
        <Segmented label="How the first email is written" value={mode} onChange={setMode} options={[{ value: "instructions", label: "Autopilot writes it" }, { value: "my_copy", label: "My copy" }]} />
      </div>
      {mode === "my_copy" && (
        <input className="input" value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="Subject" aria-label="Subject" maxLength={200} />
      )}
      <textarea
        className="input" rows={mode === "my_copy" ? 8 : 5} value={body} onChange={(e) => setBody(e.target.value)} maxLength={5000}
        aria-label={mode === "my_copy" ? "Email body" : "Guidance for Autopilot"}
        placeholder={mode === "my_copy" ? "Hi {{first_name}}, …" : "What to stress, what to avoid, the one ask. Your autopilot writes each email from this and the person’s role and company."}
      />
      {warnings.length > 0 && <ul className={s.warn}>{warnings.map((w) => <li key={w}><Icon name="alert" size="xs" />{w}</li>)}</ul>}
      <div className={s.copyFoot}>
        <span className={s.muted}>{mode === "my_copy" ? "Personal details are filled in for each person." : "Applies to emails not yet written."}</span>
        <button className="btn btn-signal btn-sm" type="submit" disabled={saving || !body.trim() || (mode === "my_copy" && !subject.trim())}>
          {saving ? <Icon name="loader" size="sm" className="spin" /> : <Icon name="check" size="sm" />}Save
        </button>
      </div>
    </form>
  );
}
