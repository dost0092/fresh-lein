"use client";

import { ViewSelect, RecordGuide } from "@/components/app/RecordTools";
import { Overview } from "@/components/app/Overview";

import Link from "next/link";
import { Glide } from "@/components/ui/Glide";
import { Icon } from "@/components/Icon";
import { Tooltip } from "@/components/ui/Tooltip";
import { useEffect, useState } from "react";
import { DemoBanner, downloadFile, timeAgo, toCsv, useSourced } from "@/components/app/ui";
import { InlineError, Skeleton, useToast } from "@/components/ui/kit";
import { Blank, Find, Panel, Section, Sheet, sheet } from "@/components/app/Sheet";
import { Person, workDomain } from "@/components/ui/Identity";
import type { Lead } from "@/lib/types";
import h from "@/components/app/leads.module.css";

export default function LeadsPage() {
  const { data, demo, error, loading } = useSourced<Lead[]>("/api/leads");
  const [company, setCompany] = useState("");
  const [campaign, setCampaign] = useState("");
  const [status, setStatus] = useState("");
  const [order, setOrder] = useState("recent");
  const [q, setQ] = useState("");
  const toast = useToast();

  function exportCsv() {
    if (!shown.length) return;
    downloadFile(demo ? "sample-freshlien-hot-leads.csv" : "freshlien-hot-leads.csv", toCsv(["Name", "Title", "Company", "Email", "Campaign", "Status", "Last activity"],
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

  const normalize = (name?: string) => name?.trim().replace(/\s+/g, " ").toLowerCase() ?? "";
  const companies = new Map<string, string>();
  const campaigns = new Map<string, string>();
  for (const lead of data ?? []) {
    if (lead.company?.trim()) companies.set(normalize(lead.company), lead.company.trim());
    campaigns.set(lead.campaignId || lead.campaignName, lead.campaignName);
  }
  const needle = normalize(q);
  const shown = (data ?? []).filter(l =>
    (!status || l.status === status) &&
    (!company || normalize(l.company) === company) &&
    (!campaign || (l.campaignId || l.campaignName) === campaign) &&
    (!needle || [l.name, l.company, l.title, l.email, l.campaignName].some(v => normalize(v).includes(needle))));
  shown.sort((a, b) => {
    if (order === "name") return a.name.localeCompare(b.name);
    if (order === "company") return (a.company || "").localeCompare(b.company || "") || a.name.localeCompare(b.name);
    const age = Date.parse(b.lastActivity) - Date.parse(a.lastActivity);
    return order === "recent" ? age : -age;
  });
  function clear() { setStatus(""); setQ(""); setCompany(""); setCampaign(""); }

  const word = (l: Lead) => (l.status === "meeting" ? "Meeting" : l.status === "interested" ? "Interested" : "Replied");

  return (
    <Sheet title="Interested" sub="Review interest by company and campaign, then open the conversation."
      actions={<button className="btn btn-ghost btn-sm" onClick={exportCsv} title="Export visible people" disabled={!shown.length}><Icon name="export" size="sm" />Export CSV</button>}>
      <DemoBanner show={demo} />
      {!loading && !error && !!data?.length && <Overview label="Coverage" items={[
        { label: "People", icon: "people", value: data.length.toLocaleString() },
        { label: "Companies", tone: "violet", icon: "company", value: companies.size.toLocaleString() },
        { label: "Campaigns", tone: "green", icon: "campaign", value: campaigns.size.toLocaleString() },
      ]} />}
      <Section note={data?.length ? `${shown.length} of ${data.length}` : undefined} title={error || loading || data?.length ? "Contacts" : undefined}>
        <Panel>
          {(data?.length ?? 0) > 0 && (
            <div className={sheet.toolbar}>
              <div className={h.filters}>
                <ViewSelect label="Filter by status" value={status} onChange={setStatus}
                  options={[["", "All statuses"], ["meeting", "Meeting"], ["interested", "Interested"], ["replied", "Replied"]]} />
                <ViewSelect label="Filter by company" value={company} onChange={setCompany}
                  options={[["", "All companies"], ...[...companies].sort((a,b) => a[1].localeCompare(b[1]))]} />
                <ViewSelect label="Filter by campaign" value={campaign} onChange={setCampaign}
                  options={[["", "All campaigns"], ...[...campaigns].sort((a,b) => a[1].localeCompare(b[1]))]} />
                <ViewSelect sort label="Sort people" value={order} onChange={setOrder}
                  options={[["recent", "Newest first"], ["old", "Oldest first"], ["name", "Name A–Z"], ["company", "Company A–Z"]]} />
                {(q || company || campaign || status) && <button className="btn btn-quiet btn-xs" onClick={clear}>Clear ({shown.length} shown)</button>}
              </div>
              <Find value={q} onChange={setQ} placeholder="Search people or companies" />
            </div>
          )}
          {error ? <div style={{ padding: 16 }}><InlineError title="Couldn’t load leads">{error}</InlineError></div>
            : loading ? <div style={{ display: "grid", gap: 8, padding: "16px 20px" }}><Skeleton h={40} /><Skeleton h={40} /><Skeleton h={40} /></div>
            : !data?.length ? (
              <Blank photo="yes-customers" icon="leads" title="No interested contacts yet" actions={<Link href="/app/new" className="btn btn-signal btn-sm">Start a campaign</Link>}>
                People who ask for a meeting, show interest or ask a question will appear here.
              </Blank>
            ) : !shown.length ? (
              <Blank icon="search" title="Nothing matches" actions={<button className="btn btn-ghost btn-sm" onClick={clear}>Clear filters</button>}>Try another name, company or campaign.</Blank>
            ) : (
              <Glide as="ul" className={sheet.rows}>
                {shown.map((l) => (
                  <li key={l.id} className={h.lead}>
                    <Person name={l.name} company={workDomain(l.email)} size={34} />
                    <span className={sheet.rowText}>
                      <b>{l.name}</b>
                      <small>{[l.title, l.company].filter(Boolean).join(" · ") || l.email}</small>
                    </span>
                    <span className={h.camp} title={l.campaignName}>{l.campaignName}</span>
                    <span className={sheet.status} data-tone={l.status === "interested" || l.status === "meeting" ? "ok" : undefined}><i />{word(l)}</span>
                    <time className={h.when} dateTime={l.lastActivity} title={new Date(l.lastActivity).toLocaleString()}>{timeAgo(l.lastActivity)}</time>
                    <span className={h.actions}>
                      {l.email && <Tooltip label="Copy email" align="end"><button className="btn btn-quiet btn-sm btn-icon" onClick={() => copy(l.email!)} aria-label={`Copy ${l.name}'s email`}><Icon name="copy" size="sm" /></button></Tooltip>}
                      <Link href={`/app/inbox?id=${encodeURIComponent(l.id)}`} className="btn btn-ghost btn-xs" aria-label={`Open conversation with ${l.name}`}>Open</Link>
                    </span>
                  </li>
                ))}
              </Glide>
            )}
          {!!data?.length && <div className={sheet.cardFoot}><span>Stages are in Pipeline. Notes are in Inbox.</span><Link href="/app/pipeline">Open pipeline <Icon name="arrow-right" size="xs" /></Link></div>}
        </Panel>
      </Section>
      {!loading && !error && !data?.length && (
        <Section title="How to prioritize replies">
          <RecordGuide items={[
            { icon: "calendar", tone: "ok", tag: "First", title: "Asked for a call", text: "Send a booking link or suggest a time." },
            { icon: "success", tone: "signal", title: "Said yes", text: "Follow up with the material they requested." },
            { icon: "info", title: "Asked a question", text: "Answer their question before proposing a call." },
            { icon: "kanban", tone: "quiet", title: "Everyone else", text: "They’re in the inbox and the pipeline.", href: "/app/pipeline", foot: <>Open pipeline<Icon name="arrow-right" size="xs" /></> },
          ]} />
        </Section>
      )}
    </Sheet>
  );
}
