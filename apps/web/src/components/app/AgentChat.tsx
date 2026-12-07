"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Fragment, useEffect, useRef, useState } from "react";
import { Icon } from "@/components/Icon";
import { Tooltip } from "@/components/ui/Tooltip";
import { PLANS, maxVolume, split } from "@/lib/plans";
import { useWorkspace } from "@/lib/workspace";
import type { AgentEvent, AgentResult, Person, Proposal } from "@/lib/types";
import { useUpgrade } from "./Upgrade";
import { profileText, useProfile } from "./useProfile";
import { ScopePicker, type Group, type Option } from "./ScopePicker";
import { MORE_INDUSTRIES, REGIONS, TOP_INDUSTRIES, allCountries, topMarkets } from "@/lib/markets";
import s from "./agent.module.css";

type ProposalState = "pending" | "launching" | "launched" | "error";
type Item =
  | { kind: "user"; text: string; scope?: string }
  | { kind: "text"; text: string }
  | { kind: "tool"; id: string; name: string; label: string; done?: boolean; ok?: boolean; summary?: string; t0?: number; t1?: number }
  | { kind: "people"; people: Person[]; demo: boolean }
  | { kind: "result"; result: AgentResult }
  | { kind: "proposal"; proposal: Proposal; state: ProposalState; note?: string; campaignId?: string }
  | { kind: "error"; text: string }
  | { kind: "stopped" };
type ToolItem = Extract<Item, { kind: "tool" }>;

const STORE = "freshlien.agent.v2";
const SCOPE_STORE = "freshlien.agent.scope.v1";

// Every market and industry the agent can search; the important ones first.
const MARKET_GROUPS: Group[] = [
  { label: "Top markets", options: topMarkets().map((m) => ({ id: m.id, label: m.label })) },
  { label: "Regions", options: REGIONS.filter((r) => r.id !== "worldwide").map((r) => ({ id: r.id, label: r.label, hint: `${r.countries.length} countries` })) },
  { label: "All countries", options: allCountries().map((m) => ({ id: m.id, label: m.label })) },
];
const INDUSTRY_GROUPS: Group[] = [
  { label: "Most requested", options: TOP_INDUSTRIES.map((i) => ({ id: i.id, label: i.label })) },
  { label: "All industries", options: MORE_INDUSTRIES.map((i) => ({ id: i.id, label: i.label })) },
];

const suggestions = [
  { icon: "raise" as const, title: "Raise a round", text: "We're raising a $1.5M pre-seed for a proptech data platform. Find US angels and seed funds that back real-estate software." },
  { icon: "home" as const, title: "Sell a deal", text: "3-bed single-family in Tampa, 30% under ARV, closing in 21 days. Find cash buyers and small funds buying in Florida." },
  { icon: "company" as const, title: "Book meetings", text: "We sell compliance software to mid-size US banks. Find heads of risk and compliance at banks with 200–2,000 staff." },
  { icon: "partners" as const, title: "Find partners", text: "We're a Lisbon design studio. Find marketing directors at European boutique hotel groups who might hire us." },
];

const toolIcons: Record<string, React.ReactNode> = {
  web_search: <Icon name="research" size="xs" />,
  search_people: <Icon name="search" size="xs" />,
  propose_campaign: <Icon name="check" size="xs" />,
  list_campaigns: <Icon name="campaign" size="xs" />,
  get_inbox: <Icon name="inbox" size="xs" />,
  understand_brief: <Icon name="research" size="xs" />,
  search_companies: <Icon name="company" size="xs" />,
  find_email: <Icon name="at-sign" size="xs" />,
  find_phone: <Icon name="phone" size="xs" />,
  suppress: <Icon name="block" size="xs" />,
  pause_campaign: <Icon name="pause" size="xs" />,
  resume_campaign: <Icon name="play" size="xs" />,
  get_hot_leads: <Icon name="leads" size="xs" />,
  get_balance: <Icon name="billing" size="xs" />,
};

// Jobs the agent does directly, besides planning a campaign.
const skills = [
  { icon: "company" as const, text: "Find fintech startups in Germany with 50–200 staff" },
  { icon: "at-sign" as const, text: "Find the email of Jane Doe at acme.com" },
  { icon: "campaign" as const, text: "How are my campaigns doing?" },
  { icon: "leads" as const, text: "Who replied and is interested?" },
  { icon: "block" as const, text: "Don't contact competitor.com" },
  { icon: "pause" as const, text: "Pause my investor campaign" },
];

// Minimal, safe markdown: paragraphs, bullet/numbered lists, **bold**.
function Markdown({ text }: { text: string }) {
  const inline = (line: string) =>
    line.split(/(\*\*[^*]+\*\*)/g).map((part, i) =>
      part.startsWith("**") && part.endsWith("**") ? <strong key={i}>{part.slice(2, -2)}</strong> : <Fragment key={i}>{part}</Fragment>,
    );
  return (
    <div className={s.prose}>
      {text.trim().split(/\n{2,}/).map((b, i) => {
        const lines = b.split("\n");
        if (lines.every((l) => /^\s*[-*•]\s+/.test(l))) return <ul key={i}>{lines.map((l, j) => <li key={j}>{inline(l.replace(/^\s*[-*•]\s+/, ""))}</li>)}</ul>;
        if (lines.every((l) => /^\s*\d+[.)]\s+/.test(l))) return <ol key={i}>{lines.map((l, j) => <li key={j}>{inline(l.replace(/^\s*\d+[.)]\s+/, ""))}</li>)}</ol>;
        return <p key={i}>{lines.map((l, j) => <Fragment key={j}>{j > 0 && <br />}{inline(l.replace(/^#+\s*/, ""))}</Fragment>)}</p>;
      })}
    </div>
  );
}

const initials = (name: string) => name.split(/\s+/).map((w) => w[0]).join("").slice(0, 2).toUpperCase();

function PeopleCard({ people, demo }: { people: Person[]; demo: boolean }) {
  return (
    <div className={`${s.people} fade-up`}>
      <div className={s.peopleHead}>
        <span className="label-mono">Sample of who we’d reach</span>
        {demo ? <span className="badge">Demo data</span> : <span className="badge badge-signal">Verified</span>}
      </div>
      {people.map((p, i) => (
        <div key={`${p.name}-${i}`} className={s.person}>
          <span className={s.personAvatar}>{initials(p.name)}</span>
          <div className={s.personMeta}>
            <div style={{ fontWeight: 500 }}>{p.name}</div>
            <div>{[p.title, p.company, p.location].filter(Boolean).join(" · ")}</div>
          </div>
        </div>
      ))}
    </div>
  );
}

function ResultCard({ r }: { r: AgentResult }) {
  return (
    <div className={`${s.result} fade-up`}>
      <div className={s.peopleHead}>
        <span className={s.resultTitle}>{r.icon && <Icon name={r.icon} size="sm" />}{r.title}</span>
        {r.demo && <span className="badge">Sample</span>}
      </div>
      {r.stats && r.stats.length > 0 && (
        <dl className={s.resultStats}>
          {r.stats.map((x) => <div key={x.label}><dt>{x.label}</dt><dd>{x.value}</dd></div>)}
        </dl>
      )}
      {r.rows?.map((row, i) => {
        const body = (
          <>
            {row.tone && <span className={s.resultDot} data-tone={row.tone} />}
            <span className={s.resultMain}><b>{row.title}</b>{row.sub && <span>{row.sub}</span>}</span>
            {row.meta && <span className={s.resultMeta}>{row.meta}</span>}
            {row.href && <Icon name={row.href.startsWith("/") ? "chevron-right" : "arrow-up-right"} size="sm" className={s.resultGo} />}
          </>
        );
        if (!row.href) return <div key={i} className={s.resultRow}>{body}</div>;
        return row.href.startsWith("/")
          ? <Link key={i} href={row.href} className={s.resultRow}>{body}</Link>
          : <a key={i} href={row.href} target="_blank" rel="noopener noreferrer" className={s.resultRow}>{body}</a>;
      })}
      {r.action && <Link href={r.action.href} className={s.resultAction}>{r.action.label}<Icon name="arrow-right" size="xs" /></Link>}
    </div>
  );
}

const secs = (ms: number) => (ms < 10_000 ? (ms / 1000).toFixed(1) : Math.round(ms / 1000).toString());

/** Consecutive tool calls as one work log: live while running, folds to a summary when done. */
function ToolGroup({ tools }: { tools: ToolItem[] }) {
  const running = tools.some((x) => !x.done);
  const [open, setOpen] = useState(running);
  useEffect(() => { setOpen(running); }, [running]);
  const failed = tools.filter((x) => x.done && !x.ok).length;
  const start = tools[0].t0, end = tools[tools.length - 1].t1;
  const took = start && end ? ` · ${secs(end - start)}s` : "";
  const current = tools.find((x) => !x.done);
  return (
    <div className={`${s.work} fade-up`} data-open={open}>
      <button type="button" className={s.workHead} onClick={() => setOpen((v) => !v)} aria-expanded={open} disabled={running}>
        <span className={`${s.toolIcon} ${running ? s.toolRun : failed ? s.toolErr : s.toolOk}`}>
          {running ? <Icon name="loader" size="xs" className="spin" /> : failed ? <Icon name="alert" size="xs" /> : <Icon name="check" size="xs" />}
        </span>
        {running
          ? <span className={s.shimmer}>{current?.label ?? "Working"}</span>
          : <span>Used {tools.length} {tools.length === 1 ? "tool" : "tools"}{took}{failed ? ` · ${failed} stopped` : ""}</span>}
        {!running && <Icon name="chevron-down" size="sm" className={s.workChev} />}
      </button>
      {open && (
        <ol className={s.workLog}>
          {tools.map((it) => (
            <li key={it.id} className={s.tool} data-state={!it.done ? "run" : it.ok ? "ok" : "err"}>
              <span className={s.toolDot} />
              <span className={s.toolLabel}>{toolIcons[it.name]}{it.label}</span>
              {it.summary && <span className={s.toolSum}>{it.summary}</span>}
              <code className={s.toolName}>{it.name}</code>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

function ProposalCard({ item, onLaunch }: { item: Extract<Item, { kind: "proposal" }>; onLaunch: (budget: number, volume: number) => void }) {
  const ws = useWorkspace();
  const { openUpgrade } = useUpgrade();
  const p = item.proposal;
  const cap = maxVolume(ws.plan);
  const est = Math.max(5, p.estimatedContacts || 100);
  const ceiling = Math.max(5, Math.min(cap, ws.plan === "free" ? cap : est));
  const [budget, setBudget] = useState(p.dailyBudgetUsd);
  const [volume, setVolume] = useState(Math.min(ceiling, ws.plan === "free" ? 100 : Math.min(est, 500)));
  const { send, locked } = split(ws.plan, volume);
  const done = item.state === "launching" || item.state === "launched";

  useEffect(() => { setVolume((v) => Math.min(v, ceiling)); }, [ceiling]);

  return (
    <div className={`${s.proposal} fade-up`}>
      <div className={s.proposalHead}>
        <div>
          <span className="label-mono">Flight plan</span>
          <h3>{p.name}</h3>
          <p>{p.audienceSummary}</p>
        </div>
        {item.state === "launched" ? <span className="badge badge-signal"><Icon name="check" size="xs" /> Launched</span>
          : item.state === "launching" ? <span className="badge badge-blue">Launching…</span>
          : <span className="badge badge-amber">Awaiting you</span>}
      </div>

      <div className={s.proposalGrid}>
        <div className={s.proposalCell}><span className={s.cellLabel}>Roles</span><div className={s.tags}>{p.targetTitles.map((t) => <span key={t} className={s.tag}>{t}</span>)}</div></div>
        <div className={s.proposalCell}><span className={s.cellLabel}>Industries</span><div className={s.tags}>{p.targetIndustries.map((t) => <span key={t} className={s.tag}>{t}</span>)}</div></div>
        <div className={s.proposalCell}><span className={s.cellLabel}>Where</span><div className={s.tags}>{p.locations.map((t) => <span key={t} className={s.tag}>{t}</span>)}</div></div>
        <div className={s.proposalCell}><span className={s.cellLabel}>Market size</span><span style={{ fontSize: 14 }}>~{est.toLocaleString()} people · {p.companySize}</span></div>
      </div>

      <div className={s.sequence}>
        <span className={s.cellLabel}>Sequence</span>
        {p.emailPlan.map((e, i) => (
          <div key={i} className={s.seqRow}><span className={s.seqDay}>Day {e.day}</span><span>{e.angle}</span></div>
        ))}
      </div>

      {p.sampleFirstEmail ? (
        <div className={s.email}>
          <div className={s.emailSubject}><span className="label-mono">Subject</span> {p.sampleFirstEmail.subject}</div>
          <div className={s.emailBody}>{p.sampleFirstEmail.body}</div>
        </div>
      ) : (
        <div className={s.emailNote}>
          <Icon name="draft" size="sm" />
          <span>Each first email is written for the person from their role and company. You'll read them, with the full lead list, before anything sends.</span>
        </div>
      )}

      {/* Volume dial */}
      <div className={s.dial}>
        <div className={s.dialTop}>
          <div>
            <span className={s.cellLabel}>How many people?</span>
            <div className={s.dialNum}>{volume.toLocaleString()}</div>
          </div>
          <label className={s.budget}>
            <span className={s.cellLabel}>Daily budget</span>
            <span className={s.budgetInput}>$<input type="number" min={1} max={100} value={budget} disabled={done}
              onChange={(e) => setBudget(Math.min(100, Math.max(1, Number(e.target.value) || 1)))} /></span>
          </label>
        </div>
        <input className="range" type="range" min={5} max={ceiling} step={ceiling > 500 ? 25 : 5} value={volume} disabled={done}
          onChange={(e) => setVolume(Number(e.target.value))} aria-label="Number of people to email" />
        <div className={s.splitBar} aria-hidden="true">
          <span className={s.splitSend} style={{ width: `${(send / volume) * 100}%` }} />
          <span className={s.splitLock} style={{ width: `${(locked / volume) * 100}%` }} />
        </div>
        <div className={s.splitLegend}>
          <span><i className={s.lgSend} /> <b>{send}</b> emailed{ws.plan === "free" ? " free" : ""}</span>
          {locked > 0 && <span><i className={s.lgLock} /> <b>{locked}</b> found, locked</span>}
          {locked > 0 && (
            <button className={s.unlock} onClick={() => openUpgrade(`Your plan emails ${send}. Unlock the other ${locked} people the agent found.`)}>
              <Icon name="lock" size="xs" /> Unlock {locked}
            </button>
          )}
        </div>
      </div>

      <div className={s.proposalFoot}>
        <span className="muted" style={{ fontSize: 13 }}>{PLANS[ws.plan].name} plan · nothing sends until you click</span>
        {item.state === "launched" && item.campaignId ? (
          <Link href={`/app/campaigns/${item.campaignId}`} className="btn btn-primary btn-sm">Open campaign <Icon name="arrow-right" size="sm" /></Link>
        ) : (
          <button className="btn btn-signal" disabled={done} onClick={() => onLaunch(budget, volume)}>
            {item.state === "launching" ? <Icon name="loader" size="sm" className="spin" /> : <Icon name="launch" size="sm" />} Approve plan
          </button>
        )}
      </div>
      {item.note && <div className={s.note}>{item.note}</div>}
    </div>
  );
}

export function AgentChat() {
  const router = useRouter();
  const { profile } = useProfile();
  const ws = useWorkspace();
  const [items, setItems] = useState<Item[]>([]);
  const [history, setHistory] = useState<unknown[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const bottom = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLTextAreaElement>(null);
  const started = useRef(false);
  const abort = useRef<AbortController | null>(null);
  const busySince = useRef(0);
  const [, tick] = useState(0);
  const [market, setMarket] = useState<Option | null>(null);
  const [industry, setIndustry] = useState<Option | null>(null);

  // Remember the last market and industry on this device.
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(SCOPE_STORE) ?? "null");
      if (saved?.market) setMarket(saved.market);
      if (saved?.industry) setIndustry(saved.industry);
    } catch { /* ignore */ }
  }, []);
  useEffect(() => {
    try { localStorage.setItem(SCOPE_STORE, JSON.stringify({ market, industry })); } catch { /* ignore */ }
  }, [market, industry]);

  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    if (q.get("new") === "1") {
      try { localStorage.removeItem(STORE); } catch { /* ignore */ }
    } else {
      try {
        const saved = JSON.parse(localStorage.getItem(STORE) ?? "null");
        if (saved?.items) { setItems(saved.items); setHistory(saved.history ?? []); }
      } catch { /* ignore */ }
    }
    const prompt = q.get("prompt");
    if (prompt && q.get("auto") === "1" && !started.current) {
      started.current = true;
      setTimeout(() => send(prompt), 50);
    } else if (prompt) setInput(prompt);
    if (q.toString()) router.replace("/app/agent");
    box.current?.focus();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    try { localStorage.setItem(STORE, JSON.stringify({ items, history })); } catch { /* ignore */ }
  }, [items, history]);

  useEffect(() => { bottom.current?.scrollIntoView({ behavior: "smooth", block: "end" }); }, [items.length, busy]);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 200)}px`;
  }, [input]);

  async function send(text: string) {
    const msg = text.trim();
    if (!msg || busy) return;
    setInput("");
    setBusy(true);
    const scopeLabel = [market?.label, industry?.label].filter(Boolean).join(" · ") || undefined;
    setItems((x) => [...x, { kind: "user", text: msg, scope: scopeLabel }]);
    const messages = [...history, { role: "user", content: msg }];
    const ctl = new AbortController();
    abort.current = ctl;
    busySince.current = Date.now();

    try {
      const res = await fetch("/api/agent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages, profile: profileText(profile), scope: { market: market?.id, industry: industry?.id } }),
        signal: ctl.signal,
      });
      if (!res.ok || !res.body) throw new Error((await res.json().catch(() => ({}))).error ?? "The agent is unavailable.");

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buf = "";
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        buf += decoder.decode(value, { stream: true });
        const lines = buf.split("\n");
        buf = lines.pop() ?? "";
        for (const line of lines) {
          if (!line.trim()) continue;
          const e = JSON.parse(line) as AgentEvent;
          setItems((x) => {
            switch (e.type) {
              case "text": return [...x, { kind: "text", text: e.text }];
              case "tool": return [...x, { kind: "tool", id: e.id, name: e.name, label: e.label, t0: Date.now() }];
              case "tool_done": return x.map((it) => (it.kind === "tool" && it.id === e.id ? { ...it, done: true, ok: e.ok, summary: e.summary, t1: Date.now() } : it));
              case "people": return [...x, { kind: "people", people: e.people, demo: e.demo }];
              case "result": return [...x, { kind: "result", result: e.result }];
              case "proposal": return [...x, { kind: "proposal", proposal: e.proposal, state: "pending" }];
              case "error": return [...x, { kind: "error", text: e.message }];
              default: return x;
            }
          });
          if (e.type === "done") setHistory(e.messages);
        }
      }
    } catch (err) {
      if (ctl.signal.aborted) setItems((x) => [...x, { kind: "stopped" }]);
      else setItems((x) => [...x, { kind: "error", text: (err as Error).message }]);
    } finally {
      setItems((x) => x.map((it) => (it.kind === "tool" && !it.done ? { ...it, done: true, ok: false, summary: "Stopped", t1: Date.now() } : it)));
      abort.current = null;
      setBusy(false);
    }
  }

  async function launch(index: number, budget: number, volume: number) {
    const it = items[index];
    if (it.kind !== "proposal") return;
    const proposal = { ...it.proposal, dailyBudgetUsd: budget };
    const update = (patch: Partial<Extract<Item, { kind: "proposal" }>>) =>
      setItems((x) => x.map((y, i) => (i === index && y.kind === "proposal" ? { ...y, ...patch } : y)));
    update({ state: "launching", note: undefined, proposal });
    try {
      const want = split(ws.plan, volume).send;
      const res = await fetch("/api/campaigns", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ proposal, approved: true, volume: want }),
      });
      const json = (await res.json()) as { campaignId?: string; sending?: number; demo?: boolean; error?: string };
      if (!res.ok || !json.campaignId) throw new Error(json.error ?? "Launch failed.");
      const sending = json.sending ?? want;
      const people = [...items].reverse().find((x): x is Extract<Item, { kind: "people" }> => x.kind === "people")?.people ?? [];
      ws.addCampaign({
        id: json.campaignId, name: proposal.name, goal: proposal.goal, status: "launching", dailyBudgetUsd: budget,
        contacted: 0, replies: 0, interested: 0, createdAt: new Date().toISOString(),
        proposal, volume, sending, locked: Math.max(0, volume - sending), demo: Boolean(json.demo), people,
      });
      update({
        state: "launched",
        campaignId: json.campaignId,
        note: json.demo
          ? `Demo mode: nothing was sent. With sending connected, ${sending} people would be emailed now.`
          : "Finding your leads now. You'll review them, with each first email, on the campaign page before anything sends.",
      });
    } catch (e) {
      update({ state: "error", note: (e as Error).message });
    }
  }

  const stop = () => abort.current?.abort();

  // While the agent works: tick the status clock, and Esc stops it.
  useEffect(() => {
    if (!busy) return;
    const id = window.setInterval(() => tick((n) => n + 1), 200);
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape" && !document.querySelector("[role=dialog]")) abort.current?.abort(); };
    document.addEventListener("keydown", onKey);
    return () => { clearInterval(id); document.removeEventListener("keydown", onKey); };
  }, [busy]);

  function reset() {
    setItems([]); setHistory([]); setInput("");
    box.current?.focus();
  }

  const runningTool = [...items].reverse().find((x): x is ToolItem => x.kind === "tool" && !x.done);
  const statusLabel = runningTool?.label ?? "Thinking";

  // Consecutive tool calls render as one work log.
  type Block = { key: number; item: Item } | { key: number; tools: ToolItem[] };
  const blocks: Block[] = [];
  items.forEach((it, i) => {
    const prev = blocks[blocks.length - 1];
    if (it.kind === "tool") {
      if (prev && "tools" in prev) prev.tools.push(it);
      else blocks.push({ key: i, tools: [it] });
    } else blocks.push({ key: i, item: it });
  });
  const first = profile.name ? profile.name.split(" ")[0] : "";

  return (
    <div className={s.wrap}>
      <div className={s.scroll}>
        {items.length === 0 ? (
          <div className={`${s.hello} dots`}>
            <div className={s.helloInner}>
              <span className="eyebrow-brand fade-up">{ws.campaigns.length === 0 ? "Your free campaign is ready" : `${ws.campaigns.length} campaign${ws.campaigns.length > 1 ? "s" : ""} flying`}</span>
              <h1 className={`${s.helloTitle} fade-up`}>{first ? <>{first}, who do you<br />need to <em>reach?</em></> : <>Who do you need<br />to <em>reach?</em></>}</h1>
              <p className="muted fade-up" style={{ margin: 0, maxWidth: 480 }}>Describe it in a sentence. The agent searches every country and industry, finds the people and brings you a plan to approve.</p>
              <div className={s.suggestions}>
                {suggestions.map(({ icon, title, text }, i) => (
                  <button key={title} className={`${s.suggestion} fade-up`} style={{ animationDelay: `${0.05 * i + 0.1}s` }} onClick={() => send(text)}>
                    <span className={s.sugIcon}><Icon name={icon} size="md" /></span>
                    <strong>{title}</strong>
                    <span>{text}</span>
                    <Icon name="arrow-right" size="sm" className={s.sugArrow} />
                  </button>
                ))}
              </div>
              <div className={`${s.skills} fade-up`} style={{ animationDelay: "0.35s" }}>
                <span className="label-mono">Or ask it to</span>
                <div className={s.skillRow}>
                  {skills.map((k) => (
                    <button key={k.text} type="button" className={s.skill} onClick={() => send(k.text)}>
                      <Icon name={k.icon} size="xs" />{k.text}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className={s.thread}>
            {blocks.map((b) => {
              if ("tools" in b) return <ToolGroup key={b.key} tools={b.tools} />;
              const it = b.item, i = b.key;
              switch (it.kind) {
                case "user": return (
                  <div key={i} className={`${s.userWrap} fade-up`}>
                    <div className={s.user}>{it.text}</div>
                    {it.scope && <span className={s.userScope}><Icon name="research" size="xs" />{it.scope}</span>}
                  </div>
                );
                case "text": return (
                  <div key={i} className={`${s.assistant} fade-up`}>
                    <span className={s.avatar}><Icon name="agent" size="sm" /></span>
                    <Markdown text={it.text} />
                  </div>
                );
                case "people": return <PeopleCard key={i} people={it.people} demo={it.demo} />;
                case "result": return <ResultCard key={i} r={it.result} />;
                case "proposal": return <ProposalCard key={i} item={it} onLaunch={(bud, v) => launch(i, bud, v)} />;
                case "error": return <div key={i} className={`${s.error} fade-up`}>{it.text}</div>;
                case "stopped": return <div key={i} className={`${s.stopped} fade-up`}><Icon name="stop" size="xs" />Stopped. Send a message to pick up where it left off.</div>;
                default: return null;
              }
            })}
            <div ref={bottom} />
          </div>
        )}
      </div>

      <div className={s.composerWrap}>
        {busy && (
          <div className={s.status} role="status">
            <span className={s.pulse} />
            <span className={s.shimmer}>{statusLabel}…</span>
            <span className={s.statusMeta}>{secs(Date.now() - busySince.current)}s · <kbd className="kbd">esc</kbd> to stop</span>
          </div>
        )}
        <form className={s.composer} onSubmit={(e) => { e.preventDefault(); send(input); }}>
          <textarea
            ref={box}
            rows={1}
            value={input}
            placeholder={items.length ? "Reply to the agent…" : "e.g. Find seed investors in Europe for our fintech startup"}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(input); } }}
            aria-label="Message the agent"
          />
          <div className={s.composerBar}>
            <ScopePicker icon="research" placeholder="Any market" anyLabel="Worldwide" groups={MARKET_GROUPS} value={market} onChange={setMarket} search="Search 240+ countries and regions" />
            <ScopePicker icon="company" placeholder="Any industry" anyLabel="Any industry" groups={INDUSTRY_GROUPS} value={industry} onChange={setIndustry} search="Search industries" />
            <span className={s.barSpacer} />
          {items.length > 0 && (
            <Tooltip label="New conversation">
              <button type="button" className="btn btn-quiet btn-sm btn-icon" onClick={reset} aria-label="New conversation" disabled={busy}>
                <Icon name="retry" size="sm" />
              </button>
            </Tooltip>
          )}
          {busy ? (
            <button className={s.send} type="button" onClick={() => abort.current?.abort()} aria-label="Stop the agent">
              <Icon name="stop" size="sm" />
            </button>
          ) : (
            <button className={s.send} type="submit" disabled={!input.trim()} aria-label="Send">
              <Icon name="arrow-up" size="md" />
            </button>
          )}
          </div>
        </form>
        <p className={s.composerNote}><span className="kbd">↵</span> send · <span className="kbd">⇧↵</span> new line · <span className="kbd">⌘K</span> anything else</p>
      </div>
    </div>
  );
}
