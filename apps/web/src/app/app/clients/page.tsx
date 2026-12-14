"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Overview } from "@/components/app/Overview";
import { Blank, Find, Notice, Panel, Row, Section, Seg, Sheet } from "@/components/app/Sheet";
import { Person } from "@/components/ui/Identity";
import { InlineError, Skeleton, Tag, useToast } from "@/components/ui/kit";
import type { Client } from "@/lib/accessAdmin";

type View = "pending" | "approved" | "revoked";
const day = new Intl.DateTimeFormat(undefined, { day: "numeric", month: "short", year: "numeric" });
const when = (iso: string | null) => (iso ? day.format(new Date(iso)) : "never");

// Operators only: FreshLien is invite-only, so this is where people waiting for access are let in.
export default function ClientsPage() {
  const toast = useToast();
  const [clients, setClients] = useState<Client[] | null>(null);
  const [error, setError] = useState("");
  const [denied, setDenied] = useState(false);
  const [view, setView] = useState<View>("pending");
  const [q, setQ] = useState("");
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError("");
    const r = await fetch("/api/access", { cache: "no-store" }).catch(() => null);
    if (r?.status === 403) { setDenied(true); return; }
    const j = (await r?.json().catch(() => null)) as { clients?: Client[]; error?: string } | null;
    if (!r?.ok || !j?.clients) { setError(j?.error ?? "Couldn’t reach the server."); return; }
    setClients(j.clients);
  }, []);
  useEffect(() => { void load(); }, [load]);

  async function set(target: string, status: "approved" | "revoked") {
    setBusy(target);
    const r = await fetch("/api/access", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email: target, status }) });
    const j = (await r.json().catch(() => ({}))) as { error?: string; created?: boolean };
    setBusy(null);
    if (!r.ok) { toast({ tone: "danger", title: "Couldn’t change access", body: j.error }); return; }
    toast(status === "approved"
      ? { tone: "ok", title: `${target} can use FreshLien`, body: j.created ? "Account created. They log in with an email code or Google." : "They get in on their next page load." }
      : { tone: "ok", title: `${target} no longer has access`, body: "It takes effect within the hour." });
    if (target === email.trim().toLowerCase()) setEmail("");
    void load();
  }

  const counts = useMemo(() => {
    const c = { pending: 0, approved: 0, revoked: 0 };
    for (const x of clients ?? []) c[x.status]++;
    return c;
  }, [clients]);
  const shown = (clients ?? []).filter((c) => c.status === view && (!q || `${c.email} ${c.name}`.toLowerCase().includes(q.toLowerCase())));

  if (denied) {
    return (
      <Sheet title="Clients">
        <Blank icon="lock" title="Operators only">Who can use FreshLien is managed by the people who run it.</Blank>
      </Sheet>
    );
  }

  return (
    <Sheet title="Clients" sub="FreshLien is invite-only. New accounts wait here until you let them in, usually after the call.">
      <Overview label="Client access" items={[
        { label: "Waiting", icon: "people", value: clients ? counts.pending : <Skeleton w={40} h={22} />, selected: view === "pending", select: () => setView("pending") },
        { label: "With access", icon: "check", tone: "green", value: clients ? counts.approved : <Skeleton w={40} h={22} />, selected: view === "approved", select: () => setView("approved") },
        { label: "Revoked", icon: "lock", tone: "amber", value: clients ? counts.revoked : <Skeleton w={40} h={22} />, selected: view === "revoked", select: () => setView("revoked") },
      ]} />

      <Section title="Let someone in" note="Use the email they booked with. If they have no account yet, one is made for them.">
        <Panel>
          <form style={{ display: "flex", gap: 10, padding: 16, flexWrap: "wrap" }} onSubmit={(e) => { e.preventDefault(); if (email.trim()) void set(email.trim().toLowerCase(), "approved"); }}>
            <input className="input" type="email" inputMode="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="client@company.com" aria-label="Client email" style={{ flex: "1 1 240px" }} />
            <button className="btn btn-signal" type="submit" disabled={!email.trim() || busy !== null}>Give access</button>
          </form>
        </Panel>
      </Section>

      <Section
        title={view === "pending" ? "Waiting for access" : view === "approved" ? "With access" : "Revoked"}
        more={<div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <Seg label="Show" value={view} onChange={setView} options={[{ id: "pending", label: "Waiting", n: counts.pending }, { id: "approved", label: "With access", n: counts.approved }, { id: "revoked", label: "Revoked", n: counts.revoked }]} />
          <Find value={q} onChange={setQ} placeholder="Find by name or email" />
        </div>}
      >
        {error ? <InlineError title="Couldn’t load clients" onRetry={load}>{error}</InlineError> : (
          <Panel>
            {clients === null ? <div style={{ padding: 16 }}><Skeleton h={60} /></div> : shown.length === 0 ? (
              <Blank icon="people" title={view === "pending" ? "Nobody waiting" : "Nobody here"}>
                {view === "pending" ? "When someone without access tries to sign in with Google, they appear here. Demo requests arrive in your inbox." : q ? "No one matches that search." : undefined}
              </Blank>
            ) : shown.map((c) => (
              <Row
                key={c.id}
                wrap
                lead={<Person name={c.name || c.email} size={30} />}
                title={<>{c.name || c.email} {c.admin && <Tag tone="ok">Operator</Tag>}</>}
                detail={`${c.name ? `${c.email} · ` : ""}joined ${when(c.createdAt)} · last in ${when(c.lastSignIn)} · ${c.via === "google" ? "Google" : "email code"}`}
                aside={c.admin ? null : c.status === "approved"
                  ? <button className="btn btn-ghost btn-sm" disabled={busy !== null} onClick={() => void set(c.email, "revoked")}>Revoke</button>
                  : <button className="btn btn-signal btn-sm" disabled={busy !== null} onClick={() => void set(c.email, "approved")}>{busy === c.email ? "Letting in…" : "Give access"}</button>}
              />
            ))}
          </Panel>
        )}
      </Section>

      <Notice>Accounts made before invite-only started keep their access. Demo requests and bookings arrive in your inbox; give access to the same email here.</Notice>
    </Sheet>
  );
}
