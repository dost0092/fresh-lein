"use client";

import { ViewSelect, RecordGuide } from "@/components/app/RecordTools";
import Link from "next/link";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Icon } from "@/components/Icon";
import { DemoBanner, fullDate, timeAgo, useSourced } from "@/components/app/ui";
import { profileText, useProfile } from "@/components/app/useProfile";
import { markAnswered } from "@/components/app/useReplies";
import { endsWithSignoff, inYourWords, readPrefs } from "@/lib/prefs";
import { holdSend, secondsLeft, sendAllHeld, sendNow, undoSend } from "@/lib/holdSend";
import { useTyped } from "@/components/app/motion";
import { LeadTools } from "@/components/app/LeadTools";
import { isSampleId } from "@/lib/sample";
import { workspaceFetch } from "@/lib/sampleClient";
import { kindOf } from "@/lib/stages";
import { takeForReply } from "@/lib/replyInsert";
import type { Campaign, Reply, ReplyMessage } from "@/lib/types";
import { Avatar, Empty, InlineError, Skeleton, Tag, useToast, type TagTone } from "@/components/ui/kit";
import { Person, workDomain } from "@/components/ui/Identity";
import { useAccount } from "@/components/app/useAccount";
import s from "@/components/app/inbox.module.css";
import { PageTitle, Blank, Panel, Section, sheet } from "@/components/app/Sheet";
import t from "@/components/ui/tabs.module.css";

type Filter = "all" | "waiting" | Reply["sentiment"];
const FILTERS: { key: Filter; label: string }[] = [
  { key: "all", label: "All" },
  { key: "waiting", label: "Needs reply" },
  { key: "interested", label: "Interested" },
  { key: "question", label: "Questions" },
  { key: "not_now", label: "Not now" },
];

const waiting = (r: Reply) => r.needsReply && !r.locked && r.sentiment !== "unsubscribe" && r.sentiment !== "not_now";

const SENTIMENT: Record<Reply["sentiment"], [TagTone, string]> = {
  interested: ["ok", "Interested"],
  question: ["warn", "Question"],
  not_now: ["neutral", "Not now"],
  unsubscribe: ["danger", "Unsubscribed"],
  other: ["neutral", "Reply"],
};

/** "Mon, Dec 7, 10:42 AM" — the way a mail client stamps a message. */
function stamp(iso: string) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleString("en-US", { weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
}

/** Adds the signature unless the text already ends with it. */
function withSignature(body: string, signature: string, on: boolean) {
  const text = body.trim();
  const sig = signature.trim();
  if (!text || !on || !sig) return text;
  const last = text.split(/\r?\n/).at(-1)?.trim().toLowerCase();
  if (last && sig.toLowerCase().split(/\r?\n/).some((l) => l.trim() === last)) return text;
  return `${text}${endsWithSignoff(text) ? "\n" : "\n\n"}${sig}`;
}

/** Older replies may arrive without the thread: show what we have as one received email. */
/** An interested reply that proposes a call or meeting, in English, French, Spanish, Portuguese or Arabic. */
function wantsCall(r: Reply): boolean {
  if (r.locked || (r.sentiment !== "interested" && r.sentiment !== "question")) return false;
  const t = r.body.toLowerCase();
  if (/\b(no|not|don't|do not)\b.{0,12}\b(call|meet)/.test(t)) return false;
  return /\b(call|zoom|meet(ing)?|chat|calendly|calendar|book a time|slot|available (on|next)|tuesday|wednesday|thursday|friday|monday)\b|appel|rendez-vous|llamada|reuni[oó]n|reuni[aã]o|liga[cç][aã]o|مكالمة|اجتماع/.test(t);
}

function threadOf(r: Reply): ReplyMessage[] {
  if (r.messages?.length) return r.messages;
  return [{ id: `${r.id}-only`, direction: "received", body: r.body, at: r.receivedAt, subject: r.subject ? `Re: ${r.subject}` : undefined }];
}

function Message({ m, r, me, open, onToggle }: {
  m: ReplyMessage; r: Reply; me: { name: string; email: string; avatar?: string }; open: boolean; onToggle: () => void;
}) {
  const [details, setDetails] = useState(false);
  const mine = m.direction === "sent";
  const fromName = mine ? me.name : r.name;
  const fromEmail = mine ? me.email : r.email;
  const toName = mine ? r.name : me.name;
  const toEmail = mine ? r.email : me.email;
  const body = m.body.replaceAll("{sender}", me.name);

  if (!open) {
    return (
      <button type="button" className={s.collapsed} onClick={onToggle} aria-expanded={false}>
        <Person name={fromName} photo={mine ? me.avatar : undefined} size={40} />
        <b>{mine ? "You" : fromName}</b>
        <time dateTime={m.at} title={fullDate(m.at)}>{stamp(m.at)}</time>
        <span className={s.collapsedText}>{body.replace(/\s+/g, " ").slice(0, 200)}</span>
      </button>
    );
  }

  return (
    <article className={s.mail} data-dir={m.direction}>
      <Person name={fromName} photo={mine ? me.avatar : undefined} size={40} />
      <header className={s.mailHead}>
        <b>{mine ? "You" : fromName}</b>
        <time dateTime={m.at} title={`${fullDate(m.at)} (${timeAgo(m.at)} ago)`}>{stamp(m.at)}</time>
        <button type="button" className={s.toLine} onClick={() => setDetails((v) => !v)} aria-expanded={details}>
          Details<Icon name="chevron-down" size="xs" />
        </button>
      </header>
      {details && (
        <dl className={s.details}>
          <dt>From</dt><dd>{fromName}{fromEmail ? ` <${fromEmail}>` : ""}</dd>
          <dt>To</dt><dd>{toName}{toEmail ? ` <${toEmail}>` : ""}</dd>
          <dt>Date</dt><dd>{fullDate(m.at)}</dd>
          {(m.subject || r.subject) && <><dt>Subject</dt><dd>{m.subject ?? r.subject}</dd></>}
          <dt>Campaign</dt><dd>{r.campaignName}</dd>
        </dl>
      )}
      <div className={s.body} data-dir={m.direction}>{body}</div>
    </article>
  );
}

/** A sent reply waits here for a few seconds, in case you spot something. */
function SendingNote({ id, name }: { id: string; name: string }) {
  const [left, setLeft] = useState(() => secondsLeft(id));
  useEffect(() => {
    const timer = setInterval(() => setLeft(secondsLeft(id)), 250);
    return () => clearInterval(timer);
  }, [id]);
  return (
    <div className={s.sendingNote}>
      <p role="status">Sending your reply to {name}</p>
      {left > 0 && <>
        <span aria-hidden="true">{left}</span>
        <button type="button" className="btn btn-ghost btn-sm" onClick={() => undoSend(id)}>Undo</button>
        <button type="button" className="btn btn-quiet btn-sm" onClick={() => sendNow(id)}>Send now</button>
      </>}
    </div>
  );
}

export default function InboxPage() {
  const { profile } = useProfile();
  const [filter, setFilter] = useState<Filter>("all");
  const [order, setOrder] = useState("priority");
  const [query, setQuery] = useState("");
  const [requested] = useState(() => typeof window === "undefined" ? null : new URLSearchParams(window.location.search).get("id"));
  const { data, demo, error, loading, reload, setData } = useSourced<Reply[]>(requested ? "/api/inbox?id=" + encodeURIComponent(requested) : "/api/inbox");
  const [selected, setSelected] = useState<string | null>(requested);
  const [deliveries, setDeliveries] = useState<Record<string, "sending" | "sent" | undefined>>({});
  const drafts = useRef(new Map<string, string>());
  const [mobileOpen, setMobileOpen] = useState(false);
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const reader = useRef<HTMLElement>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const openedRequest = useRef(false);
  const editor = useRef<HTMLTextAreaElement>(null);

  const { account, project } = useAccount();
  const camps = useSourced<Campaign[]>("/api/campaigns");
  const me = { name: profile.name || "You", email: profile.email, avatar: account.avatar };
  function updateReply(id: string, patch: Partial<Reply>) {
    if (patch.needsReply !== undefined) markAnswered(id, !patch.needsReply);
    setData(prev => prev?.map(r => r.id === id ? { ...r, ...patch } : r) ?? null);
  }
  const all = data ?? [];
  const counts = useMemo(() => {
    const c: Record<string, number> = { all: all.length, waiting: all.filter(waiting).length };
    for (const r of all) c[r.sentiment] = (c[r.sentiment] ?? 0) + 1;
    return c;
  }, [all]);
  // People asking for a call come first, then other interested replies, then questions; newest first in each.
  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    const rank = (r: Reply) => (wantsCall(r) ? 0 : r.sentiment === "interested" ? 1 : r.sentiment === "question" ? 2 : 3);
    return all.filter((r) => (filter === "all" || (filter === "waiting" ? waiting(r) : r.sentiment === filter))
      && (!q || [r.name, r.email, r.company, r.subject, r.body, r.campaignName].some((v) => v?.toLowerCase().includes(q))))
      .sort((a, b) => {
        const recent = Date.parse(b.receivedAt) - Date.parse(a.receivedAt);
        if (order === "priority") return rank(a) - rank(b) || recent;
        return order === "recent" ? recent : -recent;
      });
  }, [all, filter, query, order]);
  const index = Math.max(0, list.findIndex((r) => r.id === selected));
  const missing = selected && selected === requested && !all.some((r) => r.id === requested);
  const current = missing ? undefined : list[index];
  const thread = current ? threadOf(current) : [];

  function pick(id: string, openOnMobile = true) {
    setSelected(id); setExpanded(new Set());
    if (openOnMobile) setMobileOpen(true);
    reader.current?.scrollTo({ top: 0 });
  }

  useEffect(() => {
    if (!openedRequest.current && requested && selected === requested && data?.some(r => r.id === requested)) {
      openedRequest.current = true;
      setMobileOpen(true);
    }
  }, [requested, selected, data]);

  // Leaving the inbox or closing the tab sends what is still waiting.
  useEffect(() => {
    window.addEventListener("pagehide", sendAllHeld);
    return () => { window.removeEventListener("pagehide", sendAllHeld); sendAllHeld(); };
  }, []);

  // j / k move through the list, r jumps to the reply box — like a mail client.
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      if (e.defaultPrevented || el.isContentEditable || document.querySelector('[aria-modal="true"]:not([inert]),dialog[open]') || /input|textarea|select/i.test(el.tagName) || e.metaKey || e.ctrlKey || e.altKey || !list.length) return;
      if (e.key === "j" || e.key === "ArrowDown") { e.preventDefault(); pick(list[Math.min(list.length - 1, index + 1)].id, false); }
      if (e.key === "k" || e.key === "ArrowUp") { e.preventDefault(); pick(list[Math.max(0, index - 1)].id, false); }
      if (e.key === "r") { e.preventDefault(); editor.current?.focus(); }
    };
    window.addEventListener("keydown", on);
    return () => window.removeEventListener("keydown", on);
  });

  const empty = !loading && !error && !demo && (data?.length ?? 0) === 0;
  const subject = current?.subject ?? current?.messages?.find((m) => m.subject)?.subject?.replace(/^re:\s*/i, "");

  // The newest email is what you came for: keep it in view, also while the draft below grows, until you scroll yourself.
  const currentId = current?.id;
  useLayoutEffect(() => {
    const box = scroller.current;
    if (!box) return;
    const show = () => {
      const last = box.lastElementChild as HTMLElement | null;
      if (last) box.scrollTop = Math.min(last.offsetTop - 12, box.scrollHeight - box.clientHeight);
    };
    show();
    const size = new ResizeObserver(show);
    size.observe(box);
    const stop = () => size.disconnect();
    const events = ["wheel", "touchmove", "pointerdown", "keydown"] as const;
    events.forEach((e) => box.addEventListener(e, stop, { passive: true }));
    return () => { stop(); events.forEach((e) => box.removeEventListener(e, stop)); };
  }, [currentId]);

  return (
    <div className={s.page} data-narrow={empty || undefined}>
      {empty && <header className={sheet.head}><PageTitle>Inbox</PageTitle></header>}
      <DemoBanner show={demo} spaced />

      {empty ? (
        <div className={sheet.body}>
          <Section>
            <Panel>
              <Blank photo="mailboxes" icon="inbox" title="No replies yet"
                actions={<Link href="/app/new" className="btn btn-signal btn-sm"><Icon name="plus" size="sm" />Start a campaign</Link>}>
                When a reply arrives, open the thread to review your draft and update the lead’s stage.
              </Blank>
            </Panel>
          </Section>
          <Section title="How replies are sorted">
            <RecordGuide items={[
              { icon: "calendar", tone: "ok", tag: "Top of the list", title: "Wants a call", text: "Asked for a time. Your booking link is in the draft." },
              { icon: "success", tone: "signal", tag: "Answer first", title: "Interested", text: "Wants more: the deck, the numbers or a brochure." },
              { icon: "info", title: "Questions", tag: "Answer drafted", text: "Has a question first. We drafted the answer." },
              { icon: "pause", tone: "quiet", title: "Not now", tag: "Follow-ups stop", text: "A no, or a later. We leave them alone." },
            ]} />
          </Section>
        </div>
      ) : (
      <div className={s.mailbox} data-open={mobileOpen && Boolean(current)}>
        <aside className={s.list} aria-label="Conversations">
          <div className={s.listTop}>
            <div className={s.listHead}>
              <PageTitle>Inbox</PageTitle>
              <ViewSelect sort label="Sort conversations" value={order} onChange={setOrder}
                options={[["priority", "Priority"], ["recent", "Newest first"], ["old", "Oldest first"]]} />
            </div>
            <label className={s.search}>
              <Icon name="search" size="sm" />
              <input type="search" value={query} onChange={(e) => { setSelected(null); setQuery(e.target.value); }} placeholder="Search name, company or text" aria-label="Search conversations" />
            </label>
            <div className={`${t.strip} ${s.folders}`} role="group" aria-label="Filter conversations">
              {FILTERS.map((f) => (
                <button key={f.key} type="button" aria-pressed={filter === f.key} className={t.tab} onClick={() => { setFilter(f.key); setSelected(null); }}>
                  {f.label}<span className="tnum">{counts[f.key] ?? 0}</span>
                </button>
              ))}
            </div>
            <span className="sr-only" role="status">{loading ? "Loading your replies" : `${list.length} ${list.length === 1 ? "conversation" : "conversations"}`}</span>
          </div>

          {loading && !data ? [0, 1, 2, 3, 4].map((i) => (
            <div key={i} className={s.row} aria-hidden="true"><Skeleton w={44} h={44} r={22} /><div style={{ display: "grid", gap: 9, gridColumn: "2 / 4" }}><Skeleton w="46%" /><Skeleton w="64%" h={12} /><Skeleton w="88%" h={12} /></div></div>
          )) : error ? <div style={{ padding: 12 }}><InlineError title="Couldn’t load replies" onRetry={reload}>{error}</InlineError></div>
          : list.length === 0 ? (
            <Empty icon="inbox" title={query ? "No matches" : filter === "all" ? "No replies yet" : "Nothing in this folder"}
              action={filter === "all" && !query ? <Link href="/app/new" className="btn btn-signal btn-sm">Start a campaign</Link> : <button className="btn btn-ghost btn-sm" onClick={() => { setFilter("all"); setQuery(""); }}>Show everything</button>}>
              {filter === "all" && !query ? "New replies land here with an answer drafted." : "Try another search or folder."}
            </Empty>
          ) : list.map((r) => {
            const [tone, label] = SENTIMENT[r.sentiment];
            return (
              <button key={r.id} type="button" className={s.row} data-on={current?.id === r.id} onClick={() => pick(r.id)}>
                {r.locked ? <span className={s.lockAvatar}><Icon name="lock" size="md" /></span> : <Person name={r.name} company={workDomain(r.email)} size={44} />}
                <b className={s.rowName}>{r.locked && r.card ? r.card.who : r.name}</b>
                <time dateTime={r.receivedAt} title={fullDate(r.receivedAt)}>{timeAgo(r.receivedAt)}</time>
                <span className={s.rowState}>
                  {wantsCall(r) ? <Tag tone="ok">Wants a call</Tag> : <Tag tone={tone}>{label}</Tag>}
                  {!r.locked && r.company && <span>{r.company}</span>}
                </span>
                <span className={s.rowSnippet}>{r.locked ? (r.card?.facts[0] ?? r.teaser) : r.snippet}</span>
                {waiting(r) && <span className={s.waits}><span className="sr-only">Needs your reply</span></span>}
              </button>
            );
          })}
        </aside>

        <section className={s.reader} ref={reader} aria-label="Conversation">
          {current?.locked ? (
            <div className={s.locked}>
              <button type="button" className={s.back} onClick={() => setMobileOpen(false)} aria-label="Back to inbox"><Icon name="arrow-left" size="sm" /></button>
              <span className={s.lockMark}><Icon name="lock" size="lg" /></span>
              <p className="ledger-label">{current.campaignName} · {timeAgo(current.receivedAt)} ago</p>
              <h2>{current.card?.who ?? "Someone"} answered.</h2>
              {current.card?.facts.length ? (
                <ul className={s.lockFacts}>{current.card.facts.map((f) => <li key={f}><Icon name="check" size="xs" />{f}</li>)}</ul>
              ) : <p className={s.lockWhat}><b>{current.teaser}</b></p>}
              {current.card?.meta && <p className={s.lockMeta}>{current.card.meta}</p>}
              <p>Any plan or email pack opens this reply and every one after it, with an answer drafted.</p>
              <div className={s.lockActions}>
                <Link href="/app/billing#emails" className="btn btn-signal btn-sm"><Icon name="plus" size="sm" />Add emails</Link>
                <Link href="/app/billing#plans" className="btn btn-ghost btn-sm">See plans</Link>
              </div>
            </div>
          ) : current ? (
            <>
              <div className={s.readerHead}>
                <button type="button" className={s.back} onClick={() => setMobileOpen(false)} aria-label="Back to inbox"><Icon name="arrow-left" size="sm" /></button>
                <span className={s.who}><Person name={current.name} company={workDomain(current.email)} size={64} /></span>
                <div className={s.whoText}>
                  <h2>{current.name}</h2>
                  <p>
                    {(current.title || current.company) && <span>{[current.title, current.company].filter(Boolean).join(", ")}</span>}
                    <Link className={s.campaign} href={`/app/campaigns/${encodeURIComponent(current.campaignId)}`}><Icon name="campaign" size="sm" />{current.campaignName}</Link>
                  </p>
                </div>
                <div className={s.nav}>
                  <span className={s.position}>{index + 1} of {list.length}</span>
                  <button type="button" aria-label="Previous conversation" disabled={index <= 0} onClick={() => pick(list[index - 1].id, false)}><Icon name="chevron-left" size="sm" /></button>
                  <button type="button" aria-label="Next conversation" disabled={index >= list.length - 1} onClick={() => pick(list[index + 1].id, false)}><Icon name="chevron-right" size="sm" /></button>
                </div>
                <div className={s.labels}>
                  <LeadTools key={current.id} reply={current} kind={kindOf(camps.data?.find((c) => c.id === current.campaignId)?.goal, project?.vertical)} onChange={patch => updateReply(current.id, patch)} />
                </div>
              </div>

              <div className={s.thread} ref={scroller} tabIndex={0} role="group" aria-label={`Emails with ${current.name}`}>
                {subject && <p className={s.subject}><span>{subject}</span></p>}
                {thread.map((m, i) => (
                  <Message key={m.id} m={m} r={current} me={me}
                    open={i >= thread.length - 3 || expanded.has(m.id)}
                    onToggle={() => setExpanded((prev) => { const n = new Set(prev); if (n.has(m.id)) n.delete(m.id); else n.add(m.id); return n; })} />
                ))}
              </div>

              {current.sentiment === "unsubscribe"
                ? <p className={s.agentNote}>This contact unsubscribed. Replies are disabled.</p>
                : deliveries[current.id] === "sending" ? <SendingNote key={current.id} id={current.id} name={current.name} />
                : <ReplyComposer sent={deliveries[current.id] === "sent"}
                    onDelivery={(status) => {
                      setDeliveries(prev => ({ ...prev, [current.id]: status }));
                      if (status === "sent") updateReply(current.id, { needsReply: false });
                    }}
                    key={current.id} current={current} editor={editor} drafts={drafts.current} />}
            </>
          ) : loading && !data ? (
            <div className={s.readerWait} aria-hidden="true"><Skeleton w={64} h={64} r={32} /><div><Skeleton w="38%" h={26} /><Skeleton w="56%" h={14} /></div></div>
          ) : !loading && !error && list.length > 0 && <Empty icon="reply" title={missing ? "This conversation is unavailable" : "Select a conversation"}>Pick one on the left to read the thread.</Empty>}
        </section>
      </div>
      )}
    </div>
  );
}

// Remount per recipient so delayed responses cannot overwrite a different conversation.
function ReplyComposer({ current, editor, drafts, sent, onDelivery }: {
  sent: boolean;
  onDelivery: (status?: "sending" | "sent") => void;
  current: Reply;
  editor: React.RefObject<HTMLTextAreaElement | null>;
  drafts: Map<string, string>;
}) {
  const { profile } = useProfile();
  const sending = useRef(false);
  const requested = useRef(false);
  const insert = useRef("");
  const [draft, setDraft] = useState(() => drafts.get(current.id) ?? "");
  const [agentDrafted, setAgentDrafted] = useState(false);
  const [useSig, setUseSig] = useState(() => readPrefs().signature);
  const [state, setState] = useState<"idle" | "drafting" | "sending" | "sent">(sent ? "sent" : "idle");
  const [note, setNote] = useState("");
  const [run, setRun] = useState(0);
  const typed = useTyped(draft, run);
  const toast = useToast();
  const signature = profile.signature || [profile.name, profile.company].filter(Boolean).join("\n");

  useEffect(() => {
    const extra = takeForReply(current.id);
    if (extra) insert.current = extra;
    if (extra && (sent || drafts.has(current.id))) {
      const text = [drafts.get(current.id)?.trim(), extra].filter(Boolean).join("\n\n");
      drafts.set(current.id, text); setDraft(text); setState("idle"); onDelivery();
      return;
    }
    if (sent || requested.current || drafts.has(current.id)) return;
    requested.current = true;
    if (!readPrefs().autoDraft) { if (extra) { drafts.set(current.id, extra); setDraft(extra); } return; }
    void makeDraft();
    // The parent keys this composer by reply ID.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function makeDraft() {
    if (current.locked || current.sentiment === "unsubscribe") return;
    if (sent) onDelivery();
    setState("drafting"); setNote("");
    try {
      const res = await workspaceFetch("/api/inbox/draft", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ reply: current, profile: profileText(profile) }) });
      const json = await res.json();
      if (!res.ok || typeof json?.draft !== "string" || !json.draft.trim()) {
        throw new Error(json?.error || "No draft available. Write a reply or try again.");
      }
      const words = inYourWords(json.draft, readPrefs(), profile.name, useSig && Boolean(signature));
      const text = insert.current ? `${words}\n\n${insert.current}` : words;
      if (insert.current) drafts.set(current.id, text);
      setDraft(text);
      setAgentDrafted(true);
      setRun((n) => n + 1);
    } catch (e) {
      if (insert.current) setDraft((d) => d || insert.current);
      setNote((e as Error).message);
    } finally {
      setState("idle");
    }
  }

  async function send() {
    if (!draft.trim() || state !== "idle" || sending.current) return;
    sending.current = true;
    drafts.set(current.id, draft);
    onDelivery("sending");
    setState("sending"); setNote("");
    try {
      const body = withSignature(draft, signature, useSig);
      if (!(await holdSend(current.id, readPrefs().undoSeconds))) { onDelivery(); return; }
      const res = await workspaceFetch("/api/inbox/send", { method: "POST", keepalive: true, headers: { "Content-Type": "application/json" }, body: JSON.stringify({ campaignId: current.campaignId, personId: current.personId, body }) });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Couldn't send.");
      drafts.delete(current.id);
      onDelivery("sent");
      toast({ tone: "ok", title: `Reply sent to ${current.name}`, body: json.demo ? "Sample: nothing was sent." : undefined });
    } catch (e) {
      onDelivery();
      toast({ tone: "danger", title: "Couldn't send to " + current.name, body: (e as Error).message });
    }
  }

  return (
    <div className={s.compose} data-busy={state === "drafting"} data-agent={agentDrafted || state === "drafting" || undefined}>
      <div className={s.composeHead}>
        <span className={s.composeLabel}>
          {state === "drafting" ? <><Icon name="loader" size="xs" className="spin" />Reading the thread and drafting…</>
            : agentDrafted ? <><Icon name="draft" size="xs" />Drafted in your voice</>
            : <><Icon name="reply" size="xs" />Your reply</>}
        </span>
        <span className={s.composeTo} title={current.email}>To {current.name}</span>
      </div>
      {state === "drafting" ? (
        <div className={s.drafting} aria-busy="true" aria-label="Your autopilot is drafting a reply">
          <Skeleton w="72%" h={12} /><Skeleton w="94%" h={12} /><Skeleton w="60%" h={12} />
        </div>
      ) : (
        <textarea ref={editor} className={s.editor} rows={Math.min(12, Math.max(4, draft.split("\n").length + 1))} value={typed.text} readOnly={typed.typing} aria-busy={typed.typing} placeholder={`Write to ${current.name.split(" ")[0]}…`} aria-label={`Reply to ${current.name}`}
          disabled={state === "sending"} onChange={(e) => { sending.current = false; drafts.set(current.id, e.target.value); setDraft(e.target.value); setAgentDrafted(false); if (state === "sent") { onDelivery(); setState("idle"); } }}
          onKeyDown={(e) => { if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) { e.preventDefault(); send(); } }} />
      )}
      {signature && useSig && state !== "drafting" && <pre className={s.signature} aria-label="Signature">{`-- \n${signature}`}</pre>}
      <div className={s.composeBar}>
        <div className={s.composeLeft}>
          <button className="btn btn-quiet btn-sm" onClick={makeDraft} disabled={state !== "idle" || typed.typing}>
            <Icon name="draft" size="sm" />{draft ? "Redraft" : "Draft a reply"}
          </button>
          {signature && (
            <label className={s.sigToggle}><input type="checkbox" checked={useSig} onChange={(e) => setUseSig(e.target.checked)} />Signature</label>
          )}
        </div>
        <div className={s.composeRight}>
          <span className={s.keys}><kbd className="kbd">⌘</kbd><kbd className="kbd">↵</kbd></span>
          <button className="btn btn-ask btn-sm" onClick={send} title={isSampleId(current.campaignId) ? "Sample: nothing is really sent" : undefined} disabled={!draft.trim() || state === "sending" || state === "sent" || state === "drafting"}>
            {state === "sending" ? <Icon name="loader" size="sm" className="spin" /> : state === "sent" ? <Icon name="check" size="sm" /> : <Icon name="send" size="sm" />}
            {state === "sent" ? "Sent" : state === "sending" ? "Sending…" : isSampleId(current.campaignId) ? "Send (sample)" : "Send"}
          </button>
        </div>
      </div>
      {note && <p className="field-error" role="alert" style={{ margin: 0 }}><Icon name="alert" size="sm" />{note}</p>}
    </div>
  );
}
