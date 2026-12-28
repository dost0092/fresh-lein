"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Icon } from "@/components/Icon";
import { DemoBanner, timeAgo } from "@/components/app/ui";
import { AreaChart } from "@/components/ui/charts";
import { InlineError, Skeleton, StatusDot, Tag, useToast, type Tone } from "@/components/ui/kit";
import { Blank, Find, Field, Figures, Panel, Section, Sheet, sheet } from "@/components/app/Sheet";
import { useSetup } from "@/components/app/useSetup";
import type { SendingOverview } from "@/lib/sending";
import type { Analytics } from "@/lib/types";
import { sampleFor } from "@/lib/sample";
import { SAMPLE_EVENT, accountIsEmpty, sampleHidden } from "@/lib/sampleClient";
import { inBatches, readBlockFile } from "@/lib/blockFile";
import { sampleSending } from "@/lib/sampleRoom";
import { Stamp } from "@/components/post/Post";
import s from "@/components/app/app.module.css";
import p from "@/components/app/sending.module.css";

type Overview = { operator: boolean; data?: SendingOverview; demo?: boolean; error?: string };
type Blocked = { kind: "email" | "domain"; value: string; created_at: string };

const money = (n: number) => `$${n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const BOX: Record<string, [Tone, string]> = {
  sending: ["ok", "Sending"], ramping_up: ["ok", "Ramping up"], warming: ["warn", "Warming up"], setting_up: ["neutral", "Setting up"],
  resting: ["neutral", "Resting"], not_sending: ["danger", "Not sending"], retired: ["neutral", "Retired"],
};

export default function SendingPage() {
  const [query, setQuery] = useState("");

  const [o, setO] = useState<Overview | null>(null);
  const [blocked, setBlocked] = useState<Blocked[] | null>(null);
  const [sender, setSender] = useState("");
  const [savingSender, setSavingSender] = useState(false);
  const [block, setBlock] = useState("");
  const [blocking, setBlocking] = useState(false);
  const [found, setFound] = useState<{ file: string; emails: string[]; domains: string[] } | null>(null);
  const picker = useRef<HTMLInputElement>(null);
  const [listError, setListError] = useState(false);
  const [blockErr, setBlockErr] = useState("");
  const [connecting, setConnecting] = useState(false);
  const toast = useToast();
  const setup = useSetup();

  const load = useCallback(async () => {
    const [a, b] = await Promise.all([
      fetch("/api/sending", { cache: "no-store" }).then((r) => r.json() as Promise<Overview>).catch((e: Error): Overview => ({ operator: true, error: e.message })),
      fetch("/api/sending/suppress", { cache: "no-store" }).then(async r => r.ok ? (await r.json()).data as Blocked[] : null).catch(() => null),
    ]);
    // An admin presenting the sample sees a working sending account, labelled like the rest.
    const sample = !a.data && a.operator !== false && !sampleHidden() && await accountIsEmpty();
    const shown: Overview = sample ? { operator: true, demo: true, data: sampleSending((sampleFor("/api/analytics") as Analytics).daily) } : a;
    setO(shown);
    setSender(shown.data?.senderName ?? "");
    setListError(!Array.isArray(b));
    setBlocked(Array.isArray(b) ? b : null);
  }, []);
  useEffect(() => {
    void load();
    const again = () => void load();
    window.addEventListener(SAMPLE_EVENT, again);
    return () => window.removeEventListener(SAMPLE_EVENT, again);
  }, [load]);

  async function saveSender(e: React.FormEvent) {
    e.preventDefault();
    if (o?.demo) { toast({ tone: "ok", title: "Sender name saved", body: "Sample: this isn’t saved." }); return; }
    setSavingSender(true);
    const r = await fetch("/api/sending", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ senderName: sender }) });
    const j = await r.json().catch(() => ({}));
    setSavingSender(false);
    if (!r.ok) toast({ tone: "danger", title: "Couldn’t save", body: j.error });
    else toast({ tone: "ok", title: j.demo ? "Saved (demo)" : "Sender name saved", body: `Emails now come from “${sender}”.` });
  }

  async function addBlock(e: React.FormEvent) {
    e.preventDefault();
    setBlockErr("");
    if (!block.trim()) return;
    const entries = block.split(/[,;\n]+/).map((x) => x.trim()).filter(Boolean);
    const wrong = entries.find((x) => !/^(?:[^\s@]+@)?(?:https?:\/\/)?(?:[a-z0-9-]+\.)+[a-z]{2,}\/?$/i.test(x));
    if (wrong) { setBlockErr(`“${wrong.slice(0, 60)}” isn’t an email address or a domain. Try jane@client.com or client.com, separated by commas.`); return; }
    setBlocking(true);
    try {
      const r = await fetch("/api/sending/suppress", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text: block }) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) { setBlockErr(j.error ?? "Couldn’t add."); return; }
      const added: Blocked[] = [...(j.domains ?? []).map((value: string) => ({ kind: "domain", value, created_at: new Date().toISOString() })), ...(j.emails ?? []).map((value: string) => ({ kind: "email", value, created_at: new Date().toISOString() }))];
      setBlocked((x) => [...added, ...(x ?? []).filter((b) => !added.some((a) => a.value === b.value))]);
      setBlock(""); setQuery("");
      toast({ tone: "ok", title: `${added.length} added to do-not-contact`, body: j.demo ? "Demo mode: saved here only." : "Never emailed by any campaign." });
    } catch {
      setBlockErr("Couldn’t confirm the change. Reload to check the list.");
    } finally {
      setBlocking(false);
    }
  }

  async function readFile(file: File | undefined) {
    if (!file) return;
    setBlockErr(""); setFound(null);
    if (file.size > 5_000_000) { setBlockErr("That file is over 5 MB. Keep only the email and website columns and try again."); return; }
    const list = readBlockFile(await file.text().catch(() => ""));
    if (!list.emails.length && !list.domains.length) { setBlockErr(`No email addresses or websites in ${file.name}. Save the sheet as CSV and try again.`); return; }
    setFound({ file: file.name, ...list });
  }

  async function blockFound() {
    if (!found) return;
    setBlocking(true); setBlockErr("");
    const total = found.emails.length + found.domains.length;
    try {
      for (const text of inBatches([...found.domains, ...found.emails])) {
        const r = await fetch("/api/sending/suppress", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text }) });
        if (!r.ok) throw new Error();
      }
      setFound(null); setQuery("");
      const at = new Date().toISOString();
      const added: Blocked[] = [...found.domains.map((value) => ({ kind: "domain" as const, value, created_at: at })), ...found.emails.map((value) => ({ kind: "email" as const, value, created_at: at }))];
      setBlocked((x) => { const have = new Set(added.map((a) => a.value)); return [...added, ...(x ?? []).filter((b) => !have.has(b.value))]; });
      toast({ tone: "ok", title: `${total.toLocaleString("en-US")} added to do-not-contact`, body: "Never emailed by any campaign." });
    } catch {
      setBlockErr("Only part of the file went through. Press “Block them all” again: nobody is added twice.");
    } finally {
      setBlocking(false);
    }
  }

  async function connect() {
    setConnecting(true);
    const r = await fetch("/api/sending/live", { method: "POST" }).catch(() => null);
    if (!r) { setConnecting(false); toast({ tone: "info", title: "Couldn’t reach the server. Try again." }); return; }
    const j = await r.json().catch(() => ({}));
    setConnecting(false);
    if (j.connected) { toast({ tone: "ok", title: "Live events connected", body: "Replies now arrive the moment they happen." }); void load(); }
    else toast({ tone: "info", title: "Not connected yet", body: j.reason ?? j.error ?? "Try again." });
  }

  const d = o?.data;
  // The sample shows working mailboxes, so the line at the top has to say the same.
  const state = o?.demo && d ? { tag: "Mailboxes ready", text: `${d.mailboxes.length} sample mailboxes, up to ${d.mailboxes.reduce((n, m) => n + (m.daily_limit ?? 0), 0)} emails a day.` } : setup;
  // Money and mailbox detail belong to whoever runs the account, never to a client.
  const operator = o !== null && o.operator !== false;
  const chart = (d?.usage ?? []).map((u) => ({ x: u.date, label: new Date(`${u.date}T00:00:00`).toLocaleDateString("en-US", { month: "short", day: "numeric" }), emails: u.emails_sent }));

  const matches = (blocked ?? []).filter(row => row.value.toLowerCase().includes(query.trim().toLowerCase()));
  const blockedPanel = (
    <Panel>
      <form onSubmit={addBlock} className={s.blockForm}>
        <input className="input" value={block} aria-invalid={blockErr ? true : undefined} onChange={(e) => { setBlock(e.target.value); setBlockErr(""); }} placeholder="competitor.com, jane@client.com" aria-label="Emails or domains to block" />
        <button className="btn btn-signal btn-sm" type="submit" disabled={blocking || !block.trim()}>{blocking ? <Icon name="loader" size="sm" className="spin" /> : <Icon name="block" size="sm" />}Block</button>
        <input ref={picker} type="file" accept=".csv,.txt,.tsv,text/csv,text/plain" hidden onChange={(e) => { void readFile(e.target.files?.[0]); e.target.value = ""; }} />
        <button className="btn btn-ghost btn-sm" type="button" disabled={blocking} onClick={() => picker.current?.click()}><Icon name="upload" size="sm" />Add from a file</button>
      </form>
      {found && (
        <div className={p.found} role="status">
          <p><b>{[found.emails.length && `${found.emails.length.toLocaleString("en-US")} ${found.emails.length === 1 ? "person" : "people"}`, found.domains.length && `${found.domains.length.toLocaleString("en-US")} ${found.domains.length === 1 ? "company" : "companies"}`].filter(Boolean).join(" and ")}</b> in {found.file}, like {[...found.domains, ...found.emails].slice(0, 2).join(" and ")}.</p>
          <button className="btn btn-quiet btn-sm" type="button" disabled={blocking} onClick={() => setFound(null)}>Cancel</button>
          <button className="btn btn-signal btn-sm" type="button" disabled={blocking} onClick={() => void blockFound()}>{blocking ? "Blocking…" : "Block them all"}</button>
        </div>
      )}
      {blockErr && <p className="field-error" role="alert" style={{ margin: "0 16px 12px" }}><Icon name="alert" size="sm" />{blockErr}</p>}
      {listError ? <div role="alert" style={{ padding: 16 }}>Couldn’t load blocked contacts. <button className="btn btn-ghost btn-xs" onClick={() => void load()}>Retry</button></div> : blocked === null ? <div style={{ padding: 16 }}><Skeleton h={60} /></div> : blocked.length === 0 ? (
        <Blank icon="block" title="Nobody blocked yet">Competitors, current clients, anyone who said no. Add a domain to block a whole company.</Blank>
      ) : (
        <>
        <div className={s.blockSearch}>
          <Find value={query} onChange={setQuery} placeholder="Find email or domain" />
          <span role="status">{matches.length} of {blocked.length} blocked</span>
        </div>
        <ul className={s.blockList}>
          {matches.map((b) => (
            <li key={`${b.kind}-${b.value}`}>
              <Icon name={b.kind === "domain" ? "company" : "user"} size="sm" />
              <span className={s.cellMain}>{b.value}</span>
              <span className={s.cellSub}>{b.kind === "domain" ? "Whole company" : "Person"} · {timeAgo(b.created_at)} ago</span>
            </li>
          ))}
        </ul>
        </>
      )}
    </Panel>
  );

  return (
    <Sheet title="Sending" sub="How your emails go out, and who never gets one.">
      <DemoBanner show={Boolean(o?.demo)} />

      <section className={p.status} aria-live="polite">
        <Stamp name="mailboxes" />
        <div>
          <h2>{setup.loading ? "Checking your mailboxes" : state.tag}</h2>
          <p>{setup.loading ? "One moment." : state.text}</p>
        </div>
      </section>

      <Section title="Never email these" id="do-not-contact" note={blocked?.length ? undefined : "Competitors, clients, anyone who said no"}>
        {blockedPanel}
      </Section>

      <Section title="What we do for you">
        <dl className={p.rules}>
          <div><dt>Not from your inbox</dt><dd>We send from separate addresses and warm them up first. Your own stays clean.</dd></div>
          <div><dt>A few a day</dt><dd>You pick how many. It stops when your emails run out.</dd></div>
          <div><dt>Two follow-ups, then quiet</dt><dd>A reply ends it sooner.</dd></div>
          <div><dt>No means no</dt><dd>Someone who unsubscribes never hears from you again.</dd></div>
        </dl>
      </Section>

      {operator && (o?.error && /isn.t connected/.test(o.error) ? (
        <Panel><Blank icon="mail" title="No sending account yet">You set campaigns up by hand for now. Once the sending key is on the server, your balance and mailboxes show up here.</Blank></Panel>
      ) : o?.error ? <InlineError title="Couldn’t load sending" onRetry={load}>{o.error}</InlineError> : (
        <>
          <Section title="Sending account" note="Only admins see this">
            <Panel>
              <Figures items={[
                { label: "Balance", value: d ? money(d.balanceUsd) : <Skeleton w={80} h={22} />, hint: d ? (d.sendStatus === "ok" ? "Sending normally" : d.sendStatus === "no_funds" ? "Top up to keep sending" : "Add a card to keep sending") : "" },
                { label: "Spent today", value: d ? money(d.spentTodayUsd) : <Skeleton w={60} h={22} />, hint: d ? `of ${money(d.dailyBudgetUsd)} daily budget` : "" },
                { label: "Emails, 30 days", value: d ? d.totals.emails.toLocaleString() : <Skeleton w={60} h={22} />, hint: d ? `${money(d.totals.spendUsd)} spent` : "" },
                { label: "Per email", value: d ? money(d.emailPriceUsd) : <Skeleton w={50} h={22} />, hint: "Writing, sending, follow-ups" },
              ]} />
              <div className={sheet.cardFoot} style={{ display: "block", background: "var(--bg-2)", padding: "16px 20px" }}>
                {!d ? <Skeleton h={200} /> : chart.some((c) => c.emails > 0)
                  ? <AreaChart data={chart} series={[{ key: "emails", label: "Emails", color: "var(--series-1)", area: true }]} height={200} ariaLabel="Emails sent per day, last 30 days" />
                  : <Blank icon="send" title="Nothing sent yet">Your first emails show up here.</Blank>}
              </div>
            </Panel>
          </Section>

          <Section title="Mailboxes" note={d?.warmup ? `new ones warm up for ${d.warmup.days} days` : undefined}>
            <Panel>
              {!d ? <div style={{ padding: 16 }}><Skeleton h={120} /></div> : d.mailboxes.length === 0 ? (
                <Blank icon="mail" title="No mailboxes yet">We set them up with your first campaign.</Blank>
              ) : (
                <div className="table-wrap">
                  <table className={sheet.table}>
                    <thead><tr><th>Address</th><th>Status</th><th className={sheet.r}>Per day</th></tr></thead>
                    <tbody>
                      {d.mailboxes.map((m) => {
                        const [tone, label] = BOX[m.status] ?? ["neutral", m.status];
                        return (
                          <tr key={m.email}>
                            <td><div className={s.cellMain}>{m.email}</div><div className={s.cellSub}>{m.kind === "own" ? "Your domain" : "Shared pool"}{m.ready_on ? ` · full volume ${new Date(m.ready_on).toLocaleDateString("en-US", { month: "short", day: "numeric" })}` : ""}</div></td>
                            <td><StatusDot tone={tone} label={label} /></td>
                            <td className={sheet.r}><div className={s.cellMain}>{m.daily_limit ?? "Not set"}</div>{m.emails_sent_14d != null && <div className={s.cellSub}>{m.emails_sent_14d.toLocaleString()} in 14d</div>}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </Panel>
          </Section>

          <Section title="Sender">
            <Panel>
              <Field label="Sender name" help="What people see in their inbox.">
                <form onSubmit={saveSender} style={{ display: "flex", alignItems: "center", gap: 8, width: "100%", maxWidth: 320 }}>
                  <input className="input" value={sender} onChange={(e) => setSender(e.target.value)} placeholder="Jane from Acme" maxLength={60} aria-label="Sender name" style={{ flex: 1, minWidth: 0 }} />
                  <button className="btn btn-signal btn-sm" type="submit" disabled={savingSender || sender.trim().length < 2}>{savingSender ? <Icon name="loader" size="sm" className="spin" /> : "Save"}</button>
                </form>
              </Field>
              <Field label="Live events" help={d?.live ? "Replies are saved as they land. Anyone who asks to be forgotten is erased." : "See replies and booked calls right away, no refresh."}>
                {d?.live ? <Tag tone="ok" live>Connected</Tag> : (
                  <button className="btn btn-ghost btn-sm" onClick={connect} disabled={connecting || !d}>{connecting ? <Icon name="loader" size="sm" className="spin" /> : <Icon name="webhook" size="sm" />}Connect</button>
                )}
              </Field>
            </Panel>
          </Section>
        </>
      ))}

    </Sheet>
  );
}
