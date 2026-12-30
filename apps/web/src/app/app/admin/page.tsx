"use client";

import { useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useState } from "react";
import { AdminCampaignCard } from "@/components/app/AdminCampaign";
import { AdminClientCard } from "@/components/app/AdminClient";
import { Overview } from "@/components/app/Overview";
import { ViewSelect } from "@/components/app/RecordTools";
import { Blank, Find, Notice, Panel, Row, Section, Seg, Sheet, WaitingRows } from "@/components/app/Sheet";
import { Person } from "@/components/ui/Identity";
import { InlineError, Skeleton, useToast } from "@/components/ui/kit";
import type { AdminOverview } from "@/lib/admin";
import { overdue } from "@/lib/setup";
import a from "@/components/app/admin.module.css";

type View = "campaigns" | "clients" | "calls";
type Stage = "todo" | "running" | "other" | "all";
export type Act = (body: Record<string, unknown>) => Promise<boolean>;

const TODO = ["proposed", "approved", "launching", "review", "failed"];
const stageOf = (status: string): Exclude<Stage, "all"> => (TODO.includes(status) ? "todo" : status === "active" ? "running" : "other");

function Admin() {
  const toast = useToast();
  const params = useSearchParams();
  const [data, setData] = useState<AdminOverview | null>(null);
  const [error, setError] = useState("");
  const [denied, setDenied] = useState(false);
  const [view, setView] = useState<View>(params.get("view") === "clients" ? "clients" : "campaigns");
  const [stage, setStage] = useState<Stage>("todo");
  const [q, setQ] = useState("");
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const r = await fetch("/api/admin", { cache: "no-store" }).catch(() => null);
    if (r?.status === 403) { setDenied(true); return; }
    const j = (await r?.json().catch(() => null)) as (AdminOverview & { error?: string }) | null;
    if (!r?.ok || !j?.clients) { setError(j?.error ?? "Couldn’t reach the server."); return; }
    setError(""); setData(j);
  }, []);
  useEffect(() => {
    void load();
    // New campaigns show up without a refresh while the tab is open.
    const t = setInterval(() => { if (!document.hidden) void load(); }, 60_000);
    return () => clearInterval(t);
  }, [load]);

  const act: Act = useCallback(async (body) => {
    const r = await fetch("/api/admin", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }).catch(() => null);
    const j = (await r?.json().catch(() => null)) as { error?: string; message?: string } | null;
    if (!r?.ok) { toast({ tone: "danger", title: "Not saved", body: j?.error ?? "Couldn’t reach the server." }); return false; }
    toast({ tone: "ok", title: j?.message ?? "Saved." });
    await load();
    return true;
  }, [load, toast]);

  if (denied) return <Sheet title="Admin"><Blank icon="lock" title="Only for the FreshLien team">This page is limited to the people who run FreshLien.</Blank></Sheet>;

  const campaigns = data?.campaigns ?? [], clients = data?.clients ?? [], bookings = data?.bookings ?? [];
  const find = q.trim().toLowerCase();
  const hit = (...v: (string | null | undefined)[]) => !find || v.some((x) => x?.toLowerCase().includes(find));
  const waiting = campaigns.filter((c) => stageOf(c.status) === "todo");
  const late = waiting.filter((c) => overdue(c.brief?.dueAt)).length;
  const asks = campaigns.filter((c) => c.brief?.ask);
  const requests = clients.filter((c) => c.request);
  const shown = campaigns.filter((c) => (stage === "all" || stageOf(c.status) === stage || Boolean(stage === "todo" && c.brief?.ask)) && hit(c.name, c.client.email, c.client.name, c.brief?.website));
  const people = clients.filter((c) => hit(c.email, c.name, c.company)).sort((x, y) => Number(Boolean(y.request)) - Number(Boolean(x.request)));
  const upcoming = bookings.filter((b) => Date.parse(b.starts_at) > Date.now() - 3_600_000).length;
  const n = (v: number) => (data ? v.toLocaleString() : <Skeleton w={40} h={22} />);

  return (
    <Sheet width="wide" title="Admin" sub="Every client and every campaign. Set each campaign up in Explee, then mark it live here: the client sees the change at once.">
      {error && <InlineError title="Couldn’t load the dashboard" onRetry={load}>{error}</InlineError>}

      <Overview label="At a glance" items={[
        { label: "To set up", icon: "campaign", tone: "amber", value: n(waiting.length), hint: late ? `${late} past the 1-hour promise` : data ? "None late" : "", selected: view === "campaigns" && stage === "todo", select: () => { setView("campaigns"); setStage("todo"); } },
        { label: "Running", icon: "send", tone: "green", value: n(campaigns.filter((c) => c.status === "active").length), hint: `${campaigns.reduce((t, c) => t + c.emails_sent, 0).toLocaleString()} emails sent in all`, selected: view === "campaigns" && stage === "running", select: () => { setView("campaigns"); setStage("running"); } },
        { label: "Clients", icon: "people", value: n(clients.filter((c) => !c.admin).length), hint: requests.length ? `${requests.length} asked for a plan or emails` : "No open requests", selected: view === "clients", select: () => setView("clients") },
        { label: "Calls booked", icon: "calendar", tone: "violet", value: n(upcoming), hint: "Coming up", selected: view === "calls", select: () => setView("calls") },
      ]} />

      {asks.length > 0 && <Notice tone="warn" icon="alert"><b>{asks.length === 1 ? "A client is" : `${asks.length} clients are`} waiting for a change:</b> {asks.map((c) => `${c.brief?.ask} “${c.name}”`).join(", ")}.</Notice>}
      {requests.length > 0 && view !== "clients" && <Notice tone="warn" icon="billing" action={<button className="btn btn-ghost btn-xs" onClick={() => setView("clients")}>Open clients</button>}><b>{requests.length} plan {requests.length === 1 ? "request" : "requests"}.</b> Take payment, then add the plan or emails.</Notice>}

      <div className={a.tools}>
        <Seg label="Show" value={view} onChange={setView} options={[{ id: "campaigns", label: "Campaigns", n: campaigns.length }, { id: "clients", label: "Clients", n: clients.length }, { id: "calls", label: "Calls", n: bookings.length }]} />
        {view === "campaigns" && <ViewSelect label="Stage" value={stage} onChange={(v) => setStage(v as Stage)} options={[["todo", "To set up"], ["running", "Running"], ["other", "Paused or stopped"], ["all", "All stages"]]} />}
        {view !== "calls" && <Find value={q} onChange={setQ} placeholder={view === "clients" ? "Find a client" : "Find a campaign or client"} />}
      </div>

      {!data ? !error && <WaitingRows /> : view === "campaigns" ? (
        shown.length ? <div className={a.stack}>{shown.map((c) => <AdminCampaignCard key={c.id} c={c} act={act} sending={data.connections.sending} />)}</div>
          : <Panel><Blank icon="campaign" title={find ? "Nothing matches" : stage === "todo" ? "Nothing to set up" : "No campaigns here"}>{stage === "todo" && !find ? "When a client submits a campaign it appears here." : undefined}</Blank></Panel>
      ) : view === "clients" ? <>
        <Section title="Give someone access" note="Optional. Anyone can sign up on their own; use this to let a removed account back in or to create one.">
          <Panel>
            <form className={a.inline} onSubmit={async (e) => { e.preventDefault(); if (!email.trim() || busy) return; setBusy(true); if (await act({ action: "access", email: email.trim().toLowerCase(), status: "approved" })) setEmail(""); setBusy(false); }}>
              <input className="input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="client@company.com" aria-label="Client email" />
              <button className="btn btn-ghost" type="submit" disabled={!email.trim() || busy}>Give access</button>
            </form>
          </Panel>
        </Section>
        {people.length ? <div className={a.stack}>{people.map((c) => <AdminClientCard key={c.id} c={c} act={act} />)}</div> : <Panel><Blank icon="people" title="Nobody matches" /></Panel>}
      </> : (
        <Panel>
          {bookings.length ? bookings.map((b) => (
            <Row key={b.id} wrap lead={<Person name={b.name || b.email} size={30} />} title={b.name || b.email} detail={[b.email, b.company, b.topic].filter(Boolean).join(" · ")}
              aside={<time dateTime={b.starts_at}>{new Date(b.starts_at).toLocaleString("en-US", { weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}</time>} />
          )) : <Blank icon="calendar" title="No calls booked yet" />}
        </Panel>
      )}

      {data && <Section title="Connections" note="Set these in Vercel, project “web”, Settings, Environment Variables. Then redeploy.">
        <Panel>
          <Row wrap title={data.connections.sending ? "Explee is connected" : "Explee is not connected: you update campaigns by hand"}
            detail={data.connections.sending ? "Linked campaigns sync status, numbers and replies on their own. “Launch in Explee” creates one for you." : "Add EXPLEE_API_KEY and linked campaigns sync their numbers and replies on their own. Until then, type the numbers on each campaign; replies stay in Explee."} />
          <Row wrap title={data.connections.billing ? "Card checkout is on" : "Card checkout is off: clients send you a request"}
            detail={data.connections.billing ? "Paid plans and packs are added to the account when Stripe confirms." : "Add STRIPE_SECRET_KEY and STRIPE_WEBHOOK_SECRET to take cards. Until then, take payment your own way and add the plan on the client."} />
        </Panel>
      </Section>}
    </Sheet>
  );
}

export default function AdminPage() {
  return <Suspense fallback={null}><Admin /></Suspense>;
}
