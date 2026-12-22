"use client";

import { PageTitle } from "@/components/app/Sheet";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Icon } from "@/components/Icon";
import { integrations, type Integration } from "@/lib/site";
import { Brand, brandColor, brandFor } from "@/components/ui/Brand";
import { useAccount } from "@/components/app/useAccount";
import { useToast } from "@/components/ui/kit";
import a from "@/components/app/app.module.css";
import { CompanyLogo } from "@/components/ui/Identity";
import s from "@/components/app/integrations.module.css";

const NOTIFY = "fl-notify.v1";
const mcpTools = ["list_campaigns", "get_replies", "get_hot_leads", "get_analytics", "search_people"];
const CATS = ["All", "Connected", "Messaging", "Calendar", "CRM", "Data", "Developers", "Built in"] as const;
type Cat = (typeof CATS)[number];
type Row = { kind: "slack" | "webhook" | "booking"; config: { url?: string }; enabled: boolean; last_ok_at: string | null; last_error: string | null };

const HELP: Record<Row["kind"], { label: string; placeholder: string; steps: string[]; test: boolean }> = {
  slack: {
    label: "Slack incoming-webhook URL", placeholder: "https://hooks.slack.com/services/…", test: true,
    steps: ["In Slack, open Apps → Incoming Webhooks → Add to Slack.", "Pick the channel for replies, then copy the webhook URL.", "Paste it here and send a test."],
  },
  webhook: {
    label: "Endpoint URL", placeholder: "https://your-server.com/freshlien", test: true,
    steps: ["Any https endpoint that accepts a JSON POST (Zapier, Make, n8n or your own).", "Events: reply.received and lead.interested.", "Free accounts get locked replies without names, as in the inbox."],
  },
  booking: {
    label: "Your booking link", placeholder: "https://calendly.com/you/intro", test: false,
    steps: ["Copy your Calendly, Cal.com or Google Calendar booking link.", "Paste it here.", "Every drafted reply offers it instead of suggesting days."],
  },
};

const ago = (iso: string) => {
  const m = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  return m < 1 ? "just now" : m < 60 ? `${m} min ago` : m < 1440 ? `${Math.round(m / 60)} h ago` : `${Math.round(m / 1440)} d ago`;
};

// Brands Simple Icons can't carry: their real logo from their own site.
const SITE: Record<string, string> = { slack: "slack.com", outlook: "outlook.com", salesforce: "salesforce.com", pipedrive: "pipedrive.com" };

function Mark({ name, size = 40 }: { name: string; size?: number }) {
  const id = brandFor(name);
  if (SITE[id]) return <CompanyLogo domain={SITE[id]} name={name} size={size} />;
  const color = brandColor(id);
  return (
    <span className={s.mark} style={{ width: size, height: size, color: color ?? "var(--fg)", background: color ? `color-mix(in srgb, ${color} 12%, var(--bg))` : "var(--bg-3)" }}>
      <Brand id={id} size={Math.round(size * 0.5)} title="" />
    </span>
  );
}

export default function Integrations() {
  const toast = useToast();
  const operator = Boolean(useAccount().account.operator);
  const [origin, setOrigin] = useState("https://your-domain.com");
  const [copied, setCopied] = useState(false);
  const [notify, setNotify] = useState<string[]>([]);
  const [rows, setRows] = useState<Row[]>([]);
  const [signedIn, setSignedIn] = useState(true);
  const [cat, setCat] = useState<Cat>("All");
  const [q, setQ] = useState("");
  const [open, setOpen] = useState<Integration | null>(null);
  const [url, setUrl] = useState("");
  const [busy, setBusy] = useState<"" | "save" | "test" | "remove">("");
  const [err, setErr] = useState("");

  useEffect(() => {
    setOrigin(window.location.origin);
    try { setNotify(JSON.parse(localStorage.getItem(NOTIFY) ?? "[]")); } catch { /* ignore */ }
    fetch("/api/integrations").then((r) => r.json()).then((j) => {
      const list: Row[] = j.data ?? [];
      setRows(list); setSignedIn(j.connected !== false);
      // Deep link from the setup checklist: /app/integrations?connect=slack opens that sheet.
      const want = new URLSearchParams(window.location.search).get("connect");
      const hit = want ? integrations.find((i) => i.connect === want) : undefined;
      if (hit) { setOpen(hit); setErr(""); setUrl(list.find((r) => r.kind === hit.connect)?.config.url ?? ""); }
    }).catch(() => {});
  }, []);

  const rowFor = (i: Integration) => (i.connect ? rows.find((r) => r.kind === i.connect) : undefined);
  const config = JSON.stringify({ mcpServers: { freshlien: { url: `${origin}/mcp`, headers: { Authorization: "Bearer YOUR_FRESHLIEN_MCP_TOKEN" } } } }, null, 2);

  const shown = useMemo(() => integrations.filter((i) => {
    if (i.name === "MCP server") return false;
    if (q && !`${i.name} ${i.body} ${i.category}`.toLowerCase().includes(q.toLowerCase())) return false;
    if (cat === "All") return true;
    if (cat === "Connected") return Boolean(i.connect && rows.some((r) => r.kind === i.connect));
    return i.category === cat;
  }), [q, cat, rows]);
  const live = shown.filter((i) => i.status === "live");
  const soon = shown.filter((i) => i.status === "soon");

  function toggleNotify(name: string) {
    const next = notify.includes(name) ? notify.filter((n) => n !== name) : [...notify, name];
    setNotify(next);
    try { localStorage.setItem(NOTIFY, JSON.stringify(next)); } catch { /* ignore */ }
    if (!notify.includes(name)) toast({ tone: "ok", title: `We'll tell you when ${name} is ready` });
  }

  function openSheet(i: Integration) {
    setOpen(i); setErr("");
    setUrl(rowFor(i)?.config.url ?? "");
  }

  async function save(test: boolean) {
    if (!open?.connect) return;
    setBusy(test ? "test" : "save"); setErr("");
    const r = await fetch("/api/integrations", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ kind: open.connect, url, test }) });
    const j = await r.json().catch(() => ({}));
    setBusy("");
    if (!r.ok) { setErr(j.error ?? "Couldn't connect."); return; }
    setRows(j.data ?? []);
    const row = (j.data as Row[]).find((x) => x.kind === open.connect);
    if (test && row?.last_error) { setErr(`Saved, but the test failed: ${row.last_error}`); return; }
    toast({ tone: "ok", title: test ? `Test sent to ${open.name}` : `${open.name} connected` });
    if (!test) setOpen(null);
  }

  async function remove() {
    if (!open?.connect) return;
    setBusy("remove");
    const r = await fetch(`/api/integrations?kind=${open.connect}`, { method: "DELETE" });
    const j = await r.json().catch(() => ({}));
    setBusy("");
    setRows(j.data ?? []);
    toast({ tone: "ok", title: `${open.name} disconnected` });
    setOpen(null);
  }

  return (
    <div className={a.page}>
      <div className={a.pageHead}>
        <div>
          <PageTitle>Integrations</PageTitle>
          <p className={a.pageSub}>Send replies where your team already works. Connect in under a minute.</p>
        </div>
      </div>

      <div className={s.toolbar}>
        <div className={s.tabs} role="tablist" aria-label="Category">
          {CATS.map((c) => (
            <button key={c} role="tab" aria-selected={cat === c} className={s.tab} onClick={() => setCat(c)}>
              {c}{c === "Connected" && rows.length ? <span className={s.count}>{rows.length}</span> : null}
            </button>
          ))}
        </div>
        <label className={s.search}>
          <Icon name="search" size="sm" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search integrations" aria-label="Search integrations" />
        </label>
      </div>

      {live.length > 0 && <h2 className={s.title}>Available</h2>}
      <div className={s.grid}>
        {live.map((i) => {
          const row = rowFor(i);
          return (
            <article key={i.name} className={s.card} data-on={Boolean(row) || undefined}>
              <div className={s.top}>
                <Mark name={i.name} />
                {row ? <span className={s.connected}><i />Connected</span> : <span className={s.cat}>{i.category}</span>}
              </div>
              <h3>{i.name}</h3>
              <p>{i.body}</p>
              {row?.last_error && <p className={s.warn}><Icon name="alert" size="xs" />Last delivery failed: {row.last_error}</p>}
              {row?.last_ok_at && !row.last_error && <p className={s.ok}>Last delivered {ago(row.last_ok_at)}</p>}
              <div className={s.foot}>
                {i.connect ? (
                  <button className={`btn btn-sm ${row ? "btn-ghost" : "btn-signal"}`} onClick={() => openSheet(i)} disabled={!signedIn} title={signedIn ? undefined : "Sign in to connect"}>
                    {row ? <><Icon name="settings" size="sm" />Manage</> : <><Icon name="plus" size="sm" />Connect</>}
                  </button>
                ) : (
                  <Link href={i.href ?? "#"} className="btn btn-ghost btn-sm">Open <Icon name="arrow-right" size="sm" /></Link>
                )}
              </div>
            </article>
          );
        })}
      </div>

      {(cat === "All" || cat === "Developers") && !q && (
        <section id="mcp" className={s.mcp}>
          <div className={s.mcpText}>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}><Mark name="MCP" size={36} /><span className={s.cat}>Developers</span></div>
            <h2>MCP server</h2>
            <p>Ask Claude, Cursor or any MCP client about your campaigns, replies and interested people. It can read; it can&apos;t send or spend.</p>
            {operator ? <ol>
              <li>Set <code>FRESHLIEN_MCP_TOKEN</code> in the deployment&apos;s environment.</li>
              <li>Paste this config into your MCP client, using that token.</li>
              <li>Ask: &ldquo;Who replied this week?&rdquo;</li>
            </ol> : <ol>
              <li>Ask us for access. We turn it on for your account and send you a private token.</li>
              <li>Paste this config into your MCP client, using that token.</li>
              <li>Ask: &ldquo;Who replied this week?&rdquo;</li>
            </ol>}
            {!operator && <a className="btn btn-outline btn-sm" style={{ justifySelf: "start" }} href="mailto:hello@freshlien.com?subject=MCP%20access%20for%20my%20FreshLien%20account"><Icon name="mail" size="sm" />Request access</a>}
            <div className={s.tools}>{mcpTools.map((t) => <code key={t}>{t}</code>)}</div>
          </div>
          <pre className={s.code}>
            <button className={`btn btn-ghost btn-sm ${s.copy}`} onClick={() => { navigator.clipboard?.writeText(config); setCopied(true); setTimeout(() => setCopied(false), 1500); }}>
              {copied ? <><Icon name="check" size="sm" /> Copied</> : <><Icon name="copy" size="sm" /> Copy</>}
            </button>
            {config}
          </pre>
        </section>
      )}

      {soon.length > 0 && <h2 className={s.title}>Coming soon</h2>}
      <div className={s.grid}>
        {soon.map((i) => {
          const on = notify.includes(i.name);
          return (
            <article key={i.name} className={`${s.card} ${s.soon}`}>
              <div className={s.top}><Mark name={i.name} /><span className={s.cat}>{i.category}</span></div>
              <h3>{i.name}</h3>
              <p>{i.body}</p>
              <div className={s.foot}>
                <button className={`btn btn-sm ${on ? "btn-ghost" : "btn-quiet"}`} onClick={() => toggleNotify(i.name)}>
                  {on ? <><Icon name="check" size="sm" />We&apos;ll tell you</> : <><Icon name="notify" size="sm" />Notify me</>}
                </button>
              </div>
            </article>
          );
        })}
      </div>
      {!live.length && !soon.length && (cat === "Connected" && !q
        ? <div className="muted" style={{ marginTop: 24, display: "grid", gap: 12, justifyItems: "start" }}><b style={{ color: "var(--fg)" }}>No apps connected yet</b><span>Connect Slack, a webhook or your booking link and it shows up here.</span><button type="button" className="btn btn-signal btn-sm" onClick={() => setCat("All")}>See all apps</button></div>
        : <p className="muted" style={{ marginTop: 24 }}>Nothing matches. Try another search or category.</p>)}

      {open && open.connect && (
        <div className={s.backdrop} onMouseDown={() => setOpen(null)}>
          <div className={s.sheet} role="dialog" aria-label={`Connect ${open.name}`} onMouseDown={(e) => e.stopPropagation()}>
            <button className={`btn btn-quiet btn-sm ${s.close}`} onClick={() => setOpen(null)} aria-label="Close"><Icon name="x" size="md" /></button>
            <div className={s.sheetHead}>
              <span className={s.pair}><span className={s.fl}>F</span><Icon name="arrow-right" size="sm" /><Mark name={open.name} size={44} /></span>
              <h2>{rowFor(open) ? `Manage ${open.name}` : `Connect ${open.name}`}</h2>
              <p>{open.body}</p>
            </div>
            <ol className={s.steps}>{HELP[open.connect].steps.map((x) => <li key={x}>{x}</li>)}</ol>
            <label className="field">
              <span className="label">{HELP[open.connect].label}</span>
              <input className="input" value={url} onChange={(e) => setUrl(e.target.value)} placeholder={HELP[open.connect].placeholder} autoFocus spellCheck={false} />
            </label>
            {err && <p className="field-error" role="alert" style={{ margin: 0 }}><Icon name="alert" size="sm" />{err}</p>}
            <div className={s.sheetActions}>
              {rowFor(open) && <button className="btn btn-quiet btn-sm" onClick={remove} disabled={Boolean(busy)} style={{ marginRight: "auto" }}>{busy === "remove" ? <Icon name="loader" size="sm" className="spin" /> : null}Disconnect</button>}
              {HELP[open.connect].test && <button className="btn btn-ghost btn-sm" onClick={() => save(true)} disabled={!url || Boolean(busy)}>{busy === "test" ? <Icon name="loader" size="sm" className="spin" /> : <Icon name="send" size="sm" />}Save & send test</button>}
              <button className="btn btn-signal btn-sm" onClick={() => save(false)} disabled={!url || Boolean(busy)}>{busy === "save" ? <Icon name="loader" size="sm" className="spin" /> : <Icon name="check" size="sm" />}{rowFor(open) ? "Save" : "Connect"}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
