"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Icon } from "@/components/Icon";
import { LogoMark } from "@/components/Logo";
import { pct, useSourced } from "@/components/app/ui";
import { useWorkspace } from "@/lib/workspace";
import type { Analytics, Campaign, Lead } from "@/lib/types";
import r from "@/components/app/report.module.css";
import { PageTitle, sheet } from "@/components/app/Sheet";

export default function Report() {
  const ws = useWorkspace();
  const an = useSourced<Analytics>("/api/analytics");
  const camps = useSourced<Campaign[]>("/api/campaigns");
  const leads = useSourced<Lead[]>("/api/leads");
  const [format, setFormat] = useState<"full" | "summary">("full");
  const summary = format === "summary";
  const demo = an.demo || camps.demo || (!summary && leads.demo) || ws.campaigns.some((c) => c.demo);
  const d = an.data;
  const ids = new Set((camps.data ?? []).map((c) => c.id));
  const list: Campaign[] = [...ws.campaigns.filter((c) => !ids.has(c.id)), ...(camps.data ?? [])];
  const [today, setToday] = useState("");
  useEffect(() => { setToday(new Date().toLocaleDateString(undefined, { year: "numeric", month: "long", day: "numeric" })); }, []);

  const busy = an.loading || camps.loading || (!summary && leads.loading) || !ws.ready;
  const incomplete = an.error || camps.error || (!summary && leads.error) || list.some((c) => c.metricsUnavailable);
  const rows = [
    { label: "Emails sent", value: (d?.contacted ?? 0).toLocaleString() },
    { label: "Replies", value: (d?.replied ?? 0).toLocaleString() },
    { label: "Reply rate", value: pct(d?.replied ?? 0, d?.contacted ?? 0) },
    { label: "Interested", value: String(d?.interested ?? 0) },
  ];
  const word = (st: string) => st.charAt(0).toUpperCase() + st.slice(1).replace(/_/g, " ");

  return (
    <div className={r.wrap}>
      <div className="no-print">
        <header className={sheet.head}>
          <div>
            <p className={sheet.eyebrow}><Link href="/app/analytics" className={r.back}><Icon name="arrow-left" size="xs" />Analytics</Link></p>
            <PageTitle>PDF report</PageTitle>
            <p className={sheet.sub}>Preview campaign results and interested people. Choose Save as PDF in the print dialog to download your report.</p>
          </div>
          <div className={sheet.headActions}>
            <button className="btn btn-primary btn-sm" disabled={busy || !!incomplete} onClick={() => window.print()}><Icon name="print" size="sm" />Save as PDF</button>
          </div>
        </header>
        <div className={r.options} role="group" aria-label="Report format">
          <button type="button" aria-pressed={!summary} onClick={() => setFormat("full")}>
            <Icon name="report" size="md" /><b>Full report</b>
            <span>Includes contacts, campaign names and spend.</span>
          </button>
          <button type="button" aria-pressed={summary} onClick={() => setFormat("summary")}>
            <Icon name="shield" size="md" /><b>Client summary</b>
            <span>Hides contact details, campaign names and spend.</span>
          </button>
        </div>
      </div>

      {busy ? <p role="status">Preparing your report…</p> : incomplete ? (
        <div role="alert" className={r.paper}>
          <h2>Report incomplete</h2>
          <p>Some campaign data is unavailable. Reload the report before sharing it.</p>
          <button className="btn btn-outline" onClick={() => { an.reload(); camps.reload(); leads.reload(); }}>Reload report</button>
        </div>
      ) : <article className={r.paper} aria-label="Report preview">
        <header className={r.top}>
          <span className={r.brand}><LogoMark size={18} />FreshLien</span>
          <span className={r.date}>{today}</span>
        </header>
        {demo && <p className={r.sample}><b>Sample</b> Fictional people and results. Your own report replaces this when a campaign runs.</p>}
        <h2 className={r.title}>{summary ? "Client summary" : "Outreach report"}</h2>
        <p className={r.lede}>All-time account performance and campaign results</p>

        <dl className={r.stats}>
          {rows.map((x) => <div key={x.label}><dt>{x.label}</dt><dd>{x.value}</dd></div>)}
        </dl>

        <section className={r.section}>
          <h3>Campaigns</h3>
          <table className={r.table}>
            <thead><tr><th>Campaign</th><th>Status</th><th className={r.n}>Sent</th><th className={r.n}>Replies</th><th className={r.n}>Interested</th></tr></thead>
            <tbody>
              {list.map((c, index) => (
                <tr key={c.id}><td><b>{summary ? `Campaign ${String(index + 1).padStart(2, "0")}` : c.name}</b></td><td data-label="Status">{word(c.status)}</td><td data-label="Emails sent" className={r.n}>{c.contacted.toLocaleString()}</td><td data-label="Replies" className={r.n}><div>{c.replies} <span>({pct(c.replies, c.contacted)})</span></div></td><td data-label="Interested" className={r.n}>{c.interested}</td></tr>
              ))}
              {!list.length && <tr><td colSpan={5} className={r.none}>No campaigns yet.</td></tr>}
            </tbody>
          </table>
        </section>

        {!summary && <section className={r.section}>
          <h3>Interested people</h3>
          <table className={r.table}>
            <thead><tr><th>Name</th><th>Company</th><th>Campaign</th><th>Status</th></tr></thead>
            <tbody>
              {(leads.data ?? []).map((l) => (
                <tr key={l.id}><td><b>{l.name}</b>{l.title && <span className={r.sub}>{l.title}</span>}</td><td data-label="Company">{l.company}</td><td data-label="Campaign">{l.campaignName}</td><td data-label="Status">{word(l.status)}</td></tr>
              ))}
              {!leads.data?.length && <tr><td colSpan={4} className={r.none}>Nobody interested yet.</td></tr>}
            </tbody>
          </table>
        </section>}

        <footer className={r.foot}><span>Generated by FreshLien</span>{summary ? <span>All campaigns · {list.length}</span> : <span>Spend ${(d?.spendUsd ?? 0).toLocaleString()}</span>}</footer>
      </article>}
    </div>
  );
}
