"use client";

import { Overview as Cards } from "@/components/app/Overview";

import { useCallback, useEffect, useState } from "react";
import { Icon } from "@/components/Icon";
import { DemoBanner, timeAgo } from "@/components/app/ui";
import { AreaChart } from "@/components/ui/charts";
import { InlineError, Skeleton, StatusDot, Tag, useToast, type Tone } from "@/components/ui/kit";
import { Blank, Field, Figures, Panel, Section, Sheet, Tiles, sheet } from "@/components/app/Sheet";
import { useSetup } from "@/components/app/useSetup";
import type { SendingOverview } from "@/lib/sending";
import s from "@/components/app/app.module.css";

type Overview = { operator: boolean; data?: SendingOverview; demo?: boolean; error?: string };
type Blocked = { kind: "email" | "domain"; value: string; created_at: string };

const money = (n: number) => `$${n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const BOX: Record<string, [Tone, string]> = {
  sending: ["ok", "Sending"], ramping_up: ["ok", "Ramping up"], warming: ["warn", "Warming up"], setting_up: ["neutral", "Setting up"],
  resting: ["neutral", "Resting"], not_sending: ["danger", "Not sending"], retired: ["neutral", "Retired"],
};

export default function SendingPage() {
  const [o, setO] = useState<Overview | null>(null);
  const [blocked, setBlocked] = useState<Blocked[] | null>(null);
  const [sender, setSender] = useState("");
  const [savingSender, setSavingSender] = useState(false);
  const [block, setBlock] = useState("");
  const [blocking, setBlocking] = useState(false);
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
    setO(a);
    setSender(a.data?.senderName ?? "");
    setListError(!Array.isArray(b));
    setBlocked(Array.isArray(b) ? b : null);
  }, []);
  useEffect(() => { void load(); }, [load]);

  async function saveSender(e: React.FormEvent) {
    e.preventDefault();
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
      setBlock("");
      toast({ tone: "ok", title: `${added.length} added to do-not-contact`, body: j.demo ? "Demo mode: saved here only." : "Never emailed by any campaign." });
    } catch {
      setBlockErr("Couldn’t confirm the change. Reload to check the list.");
    } finally {
      setBlocking(false);
    }
  }

  async function connect() {
    setConnecting(true);
    const r = await fetch("/api/sending/live", { method: "POST" });
    const j = await r.json().catch(() => ({}));
    setConnecting(false);
    if (j.connected) { toast({ tone: "ok", title: "Live events connected", body: "Replies now arrive the moment they happen." }); void load(); }
    else toast({ tone: "info", title: "Not connected yet", body: j.reason ?? j.error ?? "Try again." });
  }

  const d = o?.data;
  const operator = o?.operator !== false;
  const chart = (d?.usage ?? []).map((u) => ({ x: u.date, label: new Date(`${u.date}T00:00:00`).toLocaleDateString(undefined, { month: "short", day: "numeric" }), emails: u.emails_sent }));

  const blockedPanel = (
    <Panel>
      <form onSubmit={addBlock} className={s.blockForm}>
        <input className="input" value={block} aria-invalid={blockErr ? true : undefined} onChange={(e) => { setBlock(e.target.value); setBlockErr(""); }} placeholder="competitor.com, jane@client.com" aria-label="Emails or domains to block" />
        <button className="btn btn-signal btn-sm" type="submit" disabled={blocking || !block.trim()}>{blocking ? <Icon name="loader" size="sm" className="spin" /> : <Icon name="block" size="sm" />}Block</button>
      </form>
      {blockErr && <p className="field-error" role="alert" style={{ margin: "0 16px 12px" }}><Icon name="alert" size="sm" />{blockErr}</p>}
      {listError ? <div role="alert" style={{ padding: 16 }}>Couldn’t load blocked contacts. <button className="btn btn-ghost btn-xs" onClick={() => void load()}>Retry</button></div> : blocked === null ? <div style={{ padding: 16 }}><Skeleton h={60} /></div> : blocked.length === 0 ? (
        <Blank icon="block" title="Nobody blocked yet">Add competitors, current clients or anyone who asked not to hear from you. Use a domain to block everyone at a company.</Blank>
      ) : (
        <ul className={s.blockList}>
          {blocked.map((b) => (
            <li key={`${b.kind}-${b.value}`}>
              <Icon name={b.kind === "domain" ? "company" : "user"} size="sm" />
              <span className={s.cellMain}>{b.value}</span>
              <span className={s.cellSub}>{b.kind === "domain" ? "Whole company" : "Person"} · {timeAgo(b.created_at)} ago</span>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );

  return (
    <Sheet title="Sending" sub={operator ? "Balance, mailboxes and the rules every campaign follows." : "How your emails go out, and the people and companies they never reach."}>
      <DemoBanner show={Boolean(o?.demo)} />

      {operator && (o?.error ? <InlineError title="Couldn’t load sending" onRetry={load}>{o.error}</InlineError> : (
        <>
          <Section title="Account" note="sending provider">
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
                  : <Blank icon="send" title="Nothing sent yet">Your first campaign’s emails show up here day by day.</Blank>}
              </div>
            </Panel>
          </Section>

          <Section title="Mailboxes" note={d?.warmup ? `new ones warm up for ${d.warmup.days} days` : undefined}>
            <Panel>
              {!d ? <div style={{ padding: 16 }}><Skeleton h={120} /></div> : d.mailboxes.length === 0 ? (
                <Blank icon="mail" title="No mailboxes yet">They’re set up and warmed automatically with your first campaign.</Blank>
              ) : (
                <div className="table-wrap">
                  <table className={sheet.table}>
                    <thead><tr><th>Address</th><th>Status</th><th className={sheet.r}>Per day</th></tr></thead>
                    <tbody>
                      {d.mailboxes.map((m) => {
                        const [tone, label] = BOX[m.status] ?? ["neutral", m.status];
                        return (
                          <tr key={m.email}>
                            <td><div className={s.cellMain}>{m.email}</div><div className={s.cellSub}>{m.kind === "own" ? "Your domain" : "Shared pool"}{m.ready_on ? ` · full volume ${new Date(m.ready_on).toLocaleDateString(undefined, { month: "short", day: "numeric" })}` : ""}</div></td>
                            <td><StatusDot tone={tone} label={label} pulse={m.status === "sending"} /></td>
                            <td className={sheet.r}><div className={s.cellMain}>{m.daily_limit ?? "—"}</div>{m.emails_sent_14d != null && <div className={s.cellSub}>{m.emails_sent_14d.toLocaleString()} in 14d</div>}</td>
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
              <Field label="Sender name" help="How your name appears in the recipient’s inbox.">
                <form onSubmit={saveSender} style={{ display: "flex", gap: 8, width: "100%", maxWidth: 320 }}>
                  <input className="input" value={sender} onChange={(e) => setSender(e.target.value)} placeholder="Jane from Acme" maxLength={60} aria-label="Sender name" style={{ flex: 1, minWidth: 0 }} />
                  <button className="btn btn-signal btn-sm" type="submit" disabled={savingSender || sender.trim().length < 2}>{savingSender ? <Icon name="loader" size="sm" className="spin" /> : "Save"}</button>
                </form>
              </Field>
              <Field label="Live events" help={d?.live ? "Every reply is saved as it lands. People who ask to be forgotten are erased automatically." : "Replies and booked calls arrive the moment they happen, instead of on refresh."}>
                {d?.live ? <Tag tone="ok" live>Connected</Tag> : (
                  <button className="btn btn-ghost btn-sm" onClick={connect} disabled={connecting || !d}>{connecting ? <Icon name="loader" size="sm" className="spin" /> : <Icon name="webhook" size="sm" />}Connect</button>
                )}
              </Field>
            </Panel>
          </Section>
        </>
      ))}

      {!operator && <Section title="Mailboxes">
        <Panel><Field label="Your sending mailboxes" help={setup.text}>{setup.loading ? <Skeleton w={84} h={20} /> : <Tag tone={setup.tone}>{setup.tag}</Tag>}</Field></Panel>
      </Section>}

      <Section title="How your emails go out">
        <Tiles min={230} items={[
          { icon: "mail-check", tone: "ok", tag: "Deliverability", title: "Warmed-up mailboxes", text: "Sent from dedicated addresses that warm up before full volume, so your own inbox stays clean." },
          { icon: "budget", title: "A daily cap", text: "A few at a time, inside the budget you set. It stops on its own when your emails run out." },
          { icon: "followup", title: "Two follow-ups, then quiet", text: "A reply or an opt-out ends that person’s sequence at once." },
          { icon: "shield", tone: "signal", title: "Opt-outs honoured", text: "Anyone who unsubscribes is added to the list below automatically, for every campaign." },
        ]} />
      </Section>

      <Section title="Do-not-contact" id="do-not-contact" note={blocked?.length ? `${blocked.length} blocked` : "no campaign ever emails these"}>
        {blocked && !listError && blocked.length > 0 && (
          <Cards label="Do-not-contact overview" items={[
            { label: "Blocked", icon: "block", value: blocked.length.toLocaleString() },
            { label: "Domains", icon: "company", tone: "violet", value: blocked.filter((b) => b.kind === "domain").length.toLocaleString() },
            { label: "Addresses", icon: "mail", tone: "green", value: blocked.filter((b) => b.kind === "email").length.toLocaleString() },
          ]} />
        )}
        {blockedPanel}
      </Section>
    </Sheet>
  );
}
