"use client";

import Link from "next/link";
import { FileText, Loader2 } from "lucide-react";
import { PitchLab } from "@/components/app/PitchLab";
import { DemoBanner, pct, useSourced } from "@/components/app/ui";
import type { Analytics } from "@/lib/types";
import s from "@/components/app/app.module.css";

export default function AnalyticsPage() {
  const { data, demo, error, loading } = useSourced<Analytics>("/api/analytics");

  if (loading) return <div className={s.page}><div className={s.empty}><Loader2 size={18} className="spin" /></div></div>;
  if (error || !data) return <div className={s.page}><div className={s.empty}><h3>Couldn’t load analytics</h3><p>{error}</p></div></div>;

  const max = Math.max(1, ...data.daily.map((d) => d.sent));
  const funnel = [
    { label: "Contacted", value: data.contacted },
    { label: "Delivered", value: data.delivered },
    { label: "Opened", value: data.opened },
    { label: "Replied", value: data.replied },
    { label: "Interested", value: data.interested },
  ];

  return (
    <div className={s.page}>
      <div className={s.pageHead}>
        <div>
          <h1 className={s.pageTitle}>Pitch lab</h1>
          <p className={s.pageSub}>Outreach as an experiment: what to change in your pitch this week, then how every campaign is doing.</p>
        </div>
        <Link href="/app/report" className="btn btn-ghost btn-sm"><FileText size={14} /> PDF report</Link>
      </div>
      <PitchLab />
      <DemoBanner show={demo} />

      <div className={s.stats}>
        <div className={`card ${s.stat}`}><span className={s.statLabel}>Contacted</span><span className={s.statValue}>{data.contacted.toLocaleString()}</span><span className={s.statHint}>{pct(data.delivered, data.contacted)} delivered</span></div>
        <div className={`card ${s.stat}`}><span className={s.statLabel}>Reply rate</span><span className={s.statValue}>{pct(data.replied, data.contacted)}</span><span className={s.statHint}>{data.replied} replies</span></div>
        <div className={`card ${s.stat}`}><span className={s.statLabel}>Interested</span><span className={s.statValue}>{data.interested}</span><span className={s.statHint}>{pct(data.interested, data.replied)} of replies</span></div>
        <div className={`card ${s.stat}`}><span className={s.statLabel}>Sending spend</span><span className={s.statValue}>${data.spendUsd.toLocaleString()}</span><span className={s.statHint}>{data.interested ? `$${(data.spendUsd / data.interested).toFixed(0)} per interested reply` : "—"}</span></div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 2fr) minmax(0, 1fr)", gap: 16 }} className="analytics-grid">
        <div className="card">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "18px 20px 0", flexWrap: "wrap", gap: 8 }}>
            <strong style={{ fontWeight: 500 }}>Last 14 days</strong>
            <div className={s.legend}>
              <span><i style={{ background: "color-mix(in srgb, var(--fg) 14%, transparent)" }} /> Emails sent</span>
              <span><i style={{ background: "var(--ok)" }} /> Replies</span>
            </div>
          </div>
          {data.daily.length ? (
            <>
              <div className={s.chart}>
                {data.daily.map((d) => (
                  <div key={d.date} className={s.chartCol} title={`${d.date}: ${d.sent} sent, ${d.replies} replies`}>
                    <div className={s.chartBar} style={{ height: `${(d.sent / max) * 100}%` }}>
                      <div className={s.chartReply} style={{ height: `${Math.max(4, (d.replies / d.sent) * 100)}%` }} />
                    </div>
                  </div>
                ))}
              </div>
              <div className={s.chartLabels}>
                {data.daily.map((d, i) => <span key={d.date}>{i % 2 === 0 ? d.date.slice(5).replace("-", "/") : ""}</span>)}
              </div>
            </>
          ) : <div className={s.empty}><p>Daily numbers appear after your first day of sending.</p></div>}
        </div>

        <div className="card">
          <div style={{ padding: "18px 20px 0" }}><strong style={{ fontWeight: 500 }}>Funnel</strong></div>
          <div className={s.funnel}>
            {funnel.map((f) => (
              <div key={f.label} className={s.funnelRow}>
                <span className="muted">{f.label}</span>
                <div className={s.funnelTrack}><span style={{ width: `${data.contacted ? (f.value / data.contacted) * 100 : 0}%` }} /></div>
                <b>{f.value.toLocaleString()}</b>
              </div>
            ))}
          </div>
        </div>
      </div>
      <style>{`@media (max-width: 860px) { .analytics-grid { grid-template-columns: 1fr !important; } }`}</style>
    </div>
  );
}
