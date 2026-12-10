"use client";

import Link from "next/link";
import { Icon } from "@/components/Icon";
import { Tooltip } from "@/components/ui/Tooltip";
import { useEffect, useState } from "react";
import { DemoBanner, downloadFile, timeAgo, toCsv, useSourced } from "@/components/app/ui";
import { Avatar, Card, Empty, InlineError, Search, Skeleton, StatusDot, ui, useToast } from "@/components/ui/kit";
import { CompanyLogo, Person, workDomain } from "@/components/ui/Identity";
import type { Lead } from "@/lib/types";
import s from "@/components/app/app.module.css";

export default function LeadsPage() {
  const { data, demo, error, loading } = useSourced<Lead[]>("/api/leads");
  const [q, setQ] = useState("");
  const toast = useToast();

  function exportCsv() {
    if (!data) return;
    downloadFile("freshlien-hot-leads.csv", toCsv(["Name", "Title", "Company", "Email", "Campaign", "Status", "Last activity"],
      data.map((r) => [r.name, r.title, r.company, r.email, r.campaignName, r.status, r.lastActivity])));
    toast({ tone: "ok", title: `Exported ${data.length} leads`, body: "freshlien-hot-leads.csv" });
  }

  async function copy(email: string) {
    try { await navigator.clipboard.writeText(email); toast({ tone: "ok", title: "Email copied", body: email }); }
    catch { toast({ tone: "danger", title: "Couldn’t copy", body: email }); }
  }

  // ⌘K → "Export leads as CSV" lands here with ?export=csv.
  useEffect(() => {
    if (!data?.length || new URLSearchParams(window.location.search).get("export") !== "csv") return;
    exportCsv();
    window.history.replaceState(null, "", "/app/leads");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data]);

  const needle = q.toLowerCase();
  const shown = (data ?? []).filter((l) => !needle || [l.name, l.company, l.title, l.campaignName].some((v) => v?.toLowerCase().includes(needle)));

  return (
    <div className={s.page}>
      <div className={s.pageHead}>
        <div>
          <h1 className={s.pageTitle}>Hot leads</h1>
          <p className={s.pageSub}>People who said yes or asked a question. Call these first.</p>
        </div>
        <button className="btn btn-ghost btn-sm" onClick={exportCsv} disabled={!data?.length}><Icon name="export" size="sm" /> Export CSV</button>
      </div>
      <DemoBanner show={demo} />

      <Card pad={false} footer={data?.length ? <><span>{shown.length} of {data.length} people</span><Link href="/app/inbox">Open inbox</Link></> : undefined}>
        <div className={ui.toolbar}>
          <span style={{ fontSize: 13, color: "var(--muted)" }}>{loading ? "Loading…" : `${data?.length ?? 0} hot leads`}</span>
          <Search value={q} onChange={setQ} placeholder="Search people, companies" />
        </div>
        <div className="table-wrap">
          {error ? <div style={{ padding: 16 }}><InlineError title="Couldn’t load leads">{error}</InlineError></div>
            : !loading && !data?.length ? (
              <Empty icon="leads" title="No hot leads yet" action={<Link href="/app/new" className="btn btn-signal btn-sm">Start a campaign</Link>}>Everyone who replies “interested” lands here, ready to export.</Empty>
            ) : (
              <table className="table">
                <thead><tr><th>Person</th><th>Company</th><th>Campaign</th><th>Status</th><th className="r">Last activity</th><th /></tr></thead>
                <tbody>
                  {loading ? [0, 1, 2, 3].map((i) => (
                    <tr key={i}><td><div style={{ display: "flex", gap: 10, alignItems: "center" }}><Skeleton w={30} h={30} r={7} /><Skeleton w={140} /></div></td><td><Skeleton w={90} /></td><td><Skeleton w={120} /></td><td><Skeleton w={70} /></td><td><Skeleton w={40} /></td><td /></tr>
                  )) : !shown.length ? (
                    <tr><td colSpan={6}><Empty icon="search" title="Nothing matches">Try another search.</Empty></td></tr>
                  ) : shown.map((l) => (
                    <tr key={l.id}>
                      <td>
                        <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
                          <Person name={l.name} company={workDomain(l.email)} size={30} />
                          <div><div className={s.cellMain}>{l.name}</div><div className={s.cellSub}>{l.title}</div></div>
                        </div>
                      </td>
                      <td>{l.company ? <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}><CompanyLogo domain={workDomain(l.email)} name={l.company} size={20} />{l.company}</span> : <span className="muted">—</span>}</td>
                      <td className={s.cellSub}>{l.campaignName}</td>
                      <td><StatusDot tone={l.status === "interested" ? "ok" : l.status === "meeting" ? "ok" : "neutral"} label={l.status === "interested" ? "Interested" : l.status === "meeting" ? "Meeting" : "Replied"} /></td>
                      <td className={`r ${s.cellSub}`}>{timeAgo(l.lastActivity)} ago</td>
                      <td>
                        <div className={s.rowActions}>
                          {l.email && <Tooltip label="Copy email" align="end"><button className="btn btn-quiet btn-sm btn-icon" onClick={() => copy(l.email!)} aria-label={`Copy ${l.name}'s email`}><Icon name="copy" size="sm" /></button></Tooltip>}
                          <Link href="/app/inbox" className="btn btn-ghost btn-sm">Open</Link>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
        </div>
      </Card>
    </div>
  );
}
