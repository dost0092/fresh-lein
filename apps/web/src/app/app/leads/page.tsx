"use client";

import Link from "next/link";
import { Icon } from "@/components/Icon";
import { Tooltip } from "@/components/ui/Tooltip";
import { useEffect, useState } from "react";
import { DemoBanner, downloadFile, timeAgo, toCsv, useSourced } from "@/components/app/ui";
import { InlineError, Skeleton, useToast } from "@/components/ui/kit";
import { Blank, Find, Lead as Mark, Panel, Row, Section, Sheet, sheet } from "@/components/app/Sheet";
import { Person, workDomain } from "@/components/ui/Identity";
import type { Lead } from "@/lib/types";
import h from "@/components/app/leads.module.css";

export default function LeadsPage() {
  const { data, demo, error, loading } = useSourced<Lead[]>("/api/leads");
  const [q, setQ] = useState("");
  const toast = useToast();

  function exportCsv() {
    if (!shown.length) return;
    downloadFile("freshlien-hot-leads.csv", toCsv(["Name", "Title", "Company", "Email", "Campaign", "Status", "Last activity"],
      shown.map((r) => [r.name, r.title, r.company, r.email, r.campaignName, r.status, r.lastActivity])));
    toast({ tone: "ok", title: `Exported ${shown.length} ${shown.length === 1 ? "lead" : "leads"}`, body: "freshlien-hot-leads.csv" });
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

  const word = (l: Lead) => (l.status === "meeting" ? "Meeting" : l.status === "interested" ? "Interested" : "Replied");

  return (
    <Sheet title="Hot leads" sub="Start with people who showed interest or asked a question. Open a conversation to follow up."
      actions={<button className="btn btn-ghost btn-sm" onClick={exportCsv} title="Export visible leads" disabled={!shown.length}><Icon name="export" size="sm" />Export CSV</button>}>
      <DemoBanner show={demo} />
      <Section title={!loading && !data?.length ? "Nothing here yet" : "Call these first"} note={loading || !data?.length ? undefined : `${data.length} ${data.length === 1 ? "person" : "people"}`}>
        <Panel>
          {(data?.length ?? 0) > 3 && (
            <div className={sheet.toolbar}>
              <span className={sheet.rowAside}>{shown.length} of {data?.length} shown</span>
              <Find value={q} onChange={setQ} placeholder="Search people or companies" />
            </div>
          )}
          {error ? <div style={{ padding: 16 }}><InlineError title="Couldn’t load leads">{error}</InlineError></div>
            : loading ? <div style={{ display: "grid", gap: 8, padding: "16px 20px" }}><Skeleton h={40} /><Skeleton h={40} /><Skeleton h={40} /></div>
            : !data?.length ? (
              <Blank icon="leads" title="No hot leads yet" actions={<Link href="/app/new" className="btn btn-signal btn-sm">Start a campaign</Link>}>
                Everyone who replies with interest or a real question lands here, with their email ready to copy.
              </Blank>
            ) : !shown.length ? (
              <Blank icon="search" title="Nothing matches" actions={<button className="btn btn-ghost btn-sm" onClick={() => setQ("")}>Clear search</button>}>Try another name or company.</Blank>
            ) : (
              <ul className={sheet.rows}>
                {shown.map((l) => (
                  <li key={l.id} className={h.lead}>
                    <Person name={l.name} company={workDomain(l.email)} size={34} />
                    <span className={sheet.rowText}>
                      <b>{l.name}</b>
                      <small>{[l.title, l.company].filter(Boolean).join(" · ") || l.email}</small>
                    </span>
                    <span className={h.camp}>{l.campaignName}</span>
                    <span className={sheet.status} data-tone={l.status === "interested" || l.status === "meeting" ? "ok" : undefined}><i />{word(l)}</span>
                    <time className={h.when}>{timeAgo(l.lastActivity)} ago</time>
                    <span className={h.actions}>
                      {l.email && <Tooltip label="Copy email" align="end"><button className="btn btn-quiet btn-sm btn-icon" onClick={() => copy(l.email!)} aria-label={`Copy ${l.name}'s email`}><Icon name="copy" size="sm" /></button></Tooltip>}
                      <Link href={`/app/inbox?id=${encodeURIComponent(l.id)}`} className="btn btn-ghost btn-xs" aria-label={`Open conversation with ${l.name}`}>Open</Link>
                    </span>
                  </li>
                ))}
              </ul>
            )}
          {!!data?.length && <div className={sheet.cardFoot}><span>Stages and notes live in the pipeline.</span><Link href="/app/pipeline">Open pipeline →</Link></div>}
        </Panel>
      </Section>
      {!loading && !error && !data?.length && (
        <Section title="Who shows up here">
          <Panel>
            <Row lead={<Mark icon="calendar" tone="ok" />} title="Asked for a call" detail="They want a time. These go to the top." wrap />
            <Row lead={<Mark icon="success" tone="signal" />} title="Said yes" detail="Interested, asked for the deck, the numbers or the brochure." wrap />
            <Row lead={<Mark icon="info" />} title="Asked a real question" detail="Fees, terms, timing. One good answer often turns into a call." wrap />
            <div className={sheet.cardFoot}><span>Everyone else who replies stays in the inbox and the pipeline.</span><Link href="/app/pipeline">Pipeline →</Link></div>
          </Panel>
        </Section>
      )}
    </Sheet>
  );
}
