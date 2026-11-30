"use client";

import Link from "next/link";
import { Download, Loader2, Users } from "lucide-react";
import { useEffect } from "react";
import { DemoBanner, downloadFile, timeAgo, toCsv, useSourced } from "@/components/app/ui";
import type { Lead } from "@/lib/types";
import s from "@/components/app/app.module.css";

export default function LeadsPage() {
  const { data, demo, error, loading } = useSourced<Lead[]>("/api/leads");

  function exportCsv() {
    if (!data) return;
    downloadFile("freshlien-hot-leads.csv", toCsv(["Name", "Title", "Company", "Email", "Campaign", "Status", "Last activity"],
      data.map((r) => [r.name, r.title, r.company, r.email, r.campaignName, r.status, r.lastActivity])));
  }

  // ⌘K → "Export leads as CSV" lands here with ?export=csv.
  useEffect(() => {
    if (!data?.length || new URLSearchParams(window.location.search).get("export") !== "csv") return;
    exportCsv();
    window.history.replaceState(null, "", "/app/leads");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data]);

  return (
    <div className={s.page}>
      <div className={s.pageHead}>
        <div>
          <h1 className={s.pageTitle}>Hot <em>leads</em></h1>
          <p className={s.pageSub}>People who said yes or asked a question. Call these first.</p>
        </div>
        <button className="btn btn-ghost btn-sm" onClick={exportCsv} disabled={!data?.length}><Download size={14} /> Export CSV</button>
      </div>
      <DemoBanner show={demo} />

      <div className="card table-wrap">
        {loading ? <div className={s.empty}><Loader2 size={18} className="spin" /></div>
          : error ? <div className={s.empty}><h3>Couldn’t load leads</h3><p>{error}</p></div>
          : !data?.length ? (
            <div className={s.empty}><Users size={22} /><h3>No hot leads yet</h3><p>Interested replies will show up here automatically.</p></div>
          ) : (
            <table className="table">
              <thead><tr><th>Person</th><th>Company</th><th>Campaign</th><th>Status</th><th>Last activity</th><th /></tr></thead>
              <tbody>
                {data.map((l) => (
                  <tr key={l.id}>
                    <td><div className={s.cellMain}>{l.name}</div><div className={s.cellSub}>{l.title}</div></td>
                    <td>{l.company ?? "—"}</td>
                    <td className={s.cellSub}>{l.campaignName}</td>
                    <td><span className={`badge ${l.status === "interested" ? "badge-green" : l.status === "meeting" ? "badge-blue" : ""}`}>{l.status === "interested" ? "Interested" : l.status === "meeting" ? "Meeting" : "Replied"}</span></td>
                    <td className={s.cellSub}>{timeAgo(l.lastActivity)} ago</td>
                    <td><div className={s.rowActions}><Link href="/app/inbox" className="btn btn-ghost btn-sm">Open</Link></div></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
      </div>
    </div>
  );
}
