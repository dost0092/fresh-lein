"use client";

import Link from "next/link";
import { useState } from "react";
import { Download, Loader2, Lock, Megaphone, Pause, Play, Plus } from "lucide-react";
import { DemoBanner, StatusBadge, downloadFile, pct, toCsv, useSourced } from "@/components/app/ui";
import { useWorkspace } from "@/lib/workspace";
import type { Campaign } from "@/lib/types";
import s from "@/components/app/app.module.css";

const goalLabel: Record<string, string> = { investors: "Investors", buyers: "Buyers", customers: "Customers", partners: "Partners", hiring: "Hiring" };

export default function CampaignsPage() {
  const { data: remote, demo, error, loading, setData } = useSourced<Campaign[]>("/api/campaigns");
  const ws = useWorkspace();
  const localIds = new Set(ws.campaigns.map((c) => c.id));
  const data: (Campaign & { volume?: number; sending?: number; locked?: number })[] | null = remote
    ? [...ws.campaigns.map((l) => ({ ...l, ...(remote.find((r) => r.id === l.id) ?? {}) })), ...remote.filter((r) => !localIds.has(r.id))]
    : null;
  const [pending, setPending] = useState<string | null>(null);
  const [note, setNote] = useState("");

  async function toggle(c: Campaign) {
    const action = c.status === "paused" ? "resume" : "pause";
    setPending(c.id); setNote("");
    try {
      const res = await fetch(`/api/campaigns/${c.id}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action }) });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Couldn't update.");
      setData((list) => list?.map((x) => (x.id === c.id ? { ...x, status: action === "pause" ? "paused" : "active" } : x)) ?? null);
      ws.patchCampaign(c.id, { status: action === "pause" ? "paused" : "active" });
      if (json.demo) setNote("Demo mode: the change is only shown here.");
    } catch (e) {
      setNote((e as Error).message);
    } finally {
      setPending(null);
    }
  }

  const totals = (data ?? []).reduce((a, c) => ({ contacted: a.contacted + c.contacted, replies: a.replies + c.replies, interested: a.interested + c.interested }), { contacted: 0, replies: 0, interested: 0 });
  const active = (data ?? []).filter((c) => c.status === "active").length;

  return (
    <div className={s.page}>
      <div className={s.pageHead}>
        <div>
          <h1 className={s.pageTitle}>Your <em>campaigns</em></h1>
          <p className={s.pageSub}>Everything the agent is running for you. Click one to open its canvas.</p>
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          {!!data?.length && (
            <button className="btn btn-ghost btn-sm" onClick={() => downloadFile("freshlien-campaigns.csv", toCsv(["Campaign", "Status", "People", "Emailed", "Contacted", "Replies", "Interested"], data.map((c) => [c.name, c.status, c.volume ?? "", c.sending ?? "", c.contacted, c.replies, c.interested])))}>
              <Download size={14} /> CSV
            </button>
          )}
          <Link href="/app?new=1" className="btn btn-signal btn-sm"><Plus size={14} /> New campaign</Link>
        </div>
      </div>
      <DemoBanner show={demo} />

      <div className={s.stats}>
        <div className={`card ${s.stat}`}><span className={s.statLabel}>Active</span><span className={s.statValue}>{active}</span></div>
        <div className={`card ${s.stat}`}><span className={s.statLabel}>Contacted</span><span className={s.statValue}>{totals.contacted.toLocaleString()}</span></div>
        <div className={`card ${s.stat}`}><span className={s.statLabel}>Reply rate</span><span className={s.statValue}>{pct(totals.replies, totals.contacted)}</span></div>
        <div className={`card ${s.stat}`}><span className={s.statLabel}>Interested</span><span className={s.statValue}>{totals.interested}</span></div>
      </div>

      {note && <p className="muted" style={{ fontSize: 13 }}>{note}</p>}

      <div className="card table-wrap">
        {loading ? (
          <div className={s.empty}><Loader2 className="spin" size={18} /></div>
        ) : error ? (
          <div className={s.empty}><h3>Couldn’t load campaigns</h3><p>{error}</p></div>
        ) : !data?.length ? (
          <div className={s.empty}>
            <Megaphone size={22} />
            <h3>No campaigns yet</h3>
            <p>Tell the agent who you want to reach and approve its plan.</p>
            <Link href="/app?new=1" className="btn btn-signal btn-sm">Start with the agent</Link>
          </div>
        ) : (
          <table className="table">
            <thead>
              <tr><th>Campaign</th><th>Status</th><th>People</th><th>Budget</th><th>Contacted</th><th>Replies</th><th>Interested</th><th /></tr>
            </thead>
            <tbody>
              {data.map((c) => (
                <tr key={c.id}>
                  <td>
                    <Link href={`/app/campaigns/${c.id}`} className={s.rowLink}><div className={s.cellMain}>{c.name}</div></Link>
                    <div className={s.cellSub}>{c.goal ? goalLabel[c.goal] : "Outreach"}</div>
                  </td>
                  <td><StatusBadge status={c.status} /></td>
                  <td>
                    {c.volume ? <>{c.sending} <span className={s.cellSub}>of {c.volume}</span>{c.locked ? <span className="badge" style={{ marginLeft: 6 }}><Lock size={10} /> {c.locked}</span> : null}</> : "—"}
                  </td>
                  <td>{c.dailyBudgetUsd !== undefined ? `$${c.dailyBudgetUsd}/day` : "—"}</td>
                  <td>{c.contacted.toLocaleString()}</td>
                  <td>{c.replies} <span className={s.cellSub}>({pct(c.replies, c.contacted)})</span></td>
                  <td>{c.interested}</td>
                  <td>
                    <div className={s.rowActions}>
                      {(c.status === "active" || c.status === "paused") && (
                        <button className="btn btn-ghost btn-sm" disabled={pending === c.id} onClick={() => toggle(c)}>
                          {pending === c.id ? <Loader2 size={13} className="spin" /> : c.status === "paused" ? <Play size={13} /> : <Pause size={13} />}
                          {c.status === "paused" ? "Resume" : "Pause"}
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
