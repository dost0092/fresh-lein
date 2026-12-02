"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Icon } from "@/components/Icon";
import { DemoBanner, fullDate, timeAgo, useSourced } from "@/components/app/ui";
import { profileText, useProfile } from "@/components/app/useProfile";
import { LeadTools } from "@/components/app/LeadTools";
import type { Reply } from "@/lib/types";
import { Avatar, Empty, InlineError, Skeleton, Tag, useToast, type TagTone } from "@/components/ui/kit";
import s from "@/components/app/app.module.css";

const filters: { key: "all" | Reply["sentiment"]; label: string }[] = [
  { key: "all", label: "All" },
  { key: "interested", label: "Interested" },
  { key: "question", label: "Questions" },
  { key: "not_now", label: "Not now" },
];

const sentimentTag: Record<Reply["sentiment"], [TagTone, string]> = {
  interested: ["ok", "Interested"],
  question: ["warn", "Question"],
  not_now: ["neutral", "Not now"],
  unsubscribe: ["danger", "Unsubscribed"],
  other: ["neutral", "Reply"],
};

export default function InboxPage() {
  const { profile } = useProfile();
  const { data, demo, error, loading, reload } = useSourced<Reply[]>("/api/inbox");
  const [filter, setFilter] = useState<(typeof filters)[number]["key"]>("all");
  const [selected, setSelected] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [state, setState] = useState<"idle" | "drafting" | "sending" | "sent">("idle");
  const [note, setNote] = useState("");
  const toast = useToast();

  const list = useMemo(() => (data ?? []).filter((r) => filter === "all" || r.sentiment === filter), [data, filter]);
  const current = list.find((r) => r.id === selected) ?? list[0];

  function pick(id: string) {
    setSelected(id); setDraft(""); setState("idle"); setNote("");
  }

  // j / k move through the list, like a mail client.
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      if (/input|textarea|select/i.test(el.tagName) || e.metaKey || e.ctrlKey || !list.length) return;
      const i = Math.max(0, list.findIndex((r) => r.id === current?.id));
      if (e.key === "j" || e.key === "ArrowDown") { e.preventDefault(); pick(list[Math.min(list.length - 1, i + 1)].id); }
      if (e.key === "k" || e.key === "ArrowUp") { e.preventDefault(); pick(list[Math.max(0, i - 1)].id); }
    };
    window.addEventListener("keydown", on);
    return () => window.removeEventListener("keydown", on);
  });

  async function makeDraft() {
    if (!current) return;
    setState("drafting"); setNote("");
    try {
      const res = await fetch("/api/inbox/draft", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ reply: current, profile: profileText(profile) }) });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Couldn't draft.");
      setDraft(json.draft);
    } catch (e) {
      setNote((e as Error).message);
    } finally {
      setState("idle");
    }
  }

  async function send() {
    if (!current || !draft.trim()) return;
    setState("sending"); setNote("");
    try {
      const res = await fetch("/api/inbox/send", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ campaignId: current.campaignId, personId: current.personId, body: draft }) });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Couldn't send.");
      setState("sent");
      toast({ tone: "ok", title: `Reply sent to ${current.name}`, body: json.demo ? "Demo mode: nothing was actually sent." : undefined });
    } catch (e) {
      setState("idle");
      setNote((e as Error).message);
    }
  }

  return (
    <div className={s.page}>
      <div className={s.pageHead}>
        <div>
          <h1 className={s.pageTitle}>Inbox</h1>
          <p className={s.pageSub}>Replies from every campaign. The agent drafts; you send.</p>
        </div>
        <span className="muted" style={{ fontSize: 12, display: "inline-flex", gap: 4, alignItems: "center" }}><kbd className="kbd">j</kbd><kbd className="kbd">k</kbd> to move</span>
      </div>
      <DemoBanner show={demo} />

      <div className={`card ${s.inbox}`}>
        <div className={s.inboxList}>
          <div className={s.inboxFilters}>
            {filters.map((f) => (
              <button key={f.key} className={`${s.chip} ${filter === f.key ? s.chipActive : ""}`} onClick={() => setFilter(f.key)}>{f.label}</button>
            ))}
          </div>
          {loading ? [0, 1, 2, 3, 4].map((i) => (
              <div key={i} className={s.inboxItem} style={{ cursor: "default" }}><div style={{ display: "flex", gap: 10 }}><Skeleton w={32} h={32} r={16} /><div style={{ flex: 1, display: "grid", gap: 8 }}><Skeleton w="50%" /><Skeleton h={12} /></div></div></div>
            ))
            : error ? <div style={{ padding: 12 }}><InlineError title="Couldn’t load replies" onRetry={reload}>{error}</InlineError></div>
            : list.length === 0 ? (
              <Empty icon="inbox" title={filter === "all" ? "No replies yet" : "Nothing in this filter"}
                action={filter === "all" ? <Link href="/app?new=1" className="btn btn-signal btn-sm">Start a campaign</Link> : <button className="btn btn-ghost btn-sm" onClick={() => setFilter("all")}>Show all replies</button>}>
                {filter === "all" ? "Replies land here the moment people answer, with a draft ready." : "Try another filter."}
              </Empty>
            )
            : list.map((r) => {
              const [tone, label] = sentimentTag[r.sentiment];
              return (
                <button key={r.id} className={`${s.inboxItem} ${current?.id === r.id ? s.inboxActive : ""}`} onClick={() => pick(r.id)}>
                  <div style={{ display: "grid", gridTemplateColumns: "32px minmax(0, 1fr)", gap: 12 }}>
                    <Avatar name={r.name} size={32} />
                    <div style={{ display: "grid", gap: 5, minWidth: 0 }}>
                      <div className={s.inboxTop}><b>{r.name}</b><time className="muted num" style={{ fontSize: 11.5 }} dateTime={r.receivedAt} title={fullDate(r.receivedAt)}>{timeAgo(r.receivedAt)}</time></div>
                      <div style={{ display: "flex", gap: 6, alignItems: "center", minWidth: 0 }}>
                        <Tag tone={tone}>{label}</Tag>
                        <span className="muted" style={{ fontSize: 12, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{r.campaignName}</span>
                      </div>
                      <div className={s.inboxSnippet}>{r.snippet}</div>
                    </div>
                  </div>
                </button>
              );
            })}
        </div>

        <div className={s.thread}>
          {current ? (
            <>
              <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
                <Avatar name={current.name} size={38} />
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontWeight: 600, fontSize: 16, letterSpacing: "-0.01em" }}>{current.name}</div>
                  <div className="muted" style={{ fontSize: 13 }}>{[current.title, current.company, current.email].filter(Boolean).join(" · ")}</div>
                </div>
                <time className="muted num" style={{ marginLeft: "auto", fontSize: 12 }} dateTime={current.receivedAt} title={fullDate(current.receivedAt)}>{timeAgo(current.receivedAt)} ago</time>
              </div>
              <LeadTools reply={current} />
              <div className={s.message}>{current.body}</div>
              <div className={s.composer}>
                {state === "drafting" ? (
                  <div className={`${s.draftSkel} ${s.drafting}`} aria-busy="true" aria-label="The agent is drafting a reply">
                    <Skeleton w="72%" h={12} /><Skeleton w="94%" h={12} /><Skeleton w="88%" h={12} /><Skeleton w="40%" h={12} />
                  </div>
                ) : (
                  <textarea className="textarea prose-letter" style={{ fontSize: 16 }} rows={6} placeholder="Write a reply, or let the agent draft one…" value={draft} aria-label={`Reply to ${current.name}`}
                    onChange={(e) => { setDraft(e.target.value); if (state === "sent") setState("idle"); }}
                    onKeyDown={(e) => { if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) { e.preventDefault(); send(); } }} />
                )}
                <div className={s.composerBar}>
                  <button className="btn btn-ghost btn-sm" onClick={makeDraft} disabled={state === "drafting" || state === "sending"}>
                    {state === "drafting" ? <Icon name="loader" size="sm" className="spin" /> : <Icon name="draft" size="sm" />} {state === "drafting" ? "Drafting…" : "Draft with agent"}
                  </button>
                  <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
                    <span className={s.composerHint}><kbd className="kbd">⌘</kbd><kbd className="kbd">↵</kbd></span>
                    <button className="btn btn-primary btn-sm" onClick={send} disabled={!draft.trim() || state === "sending" || state === "sent" || state === "drafting"}>
                      {state === "sending" ? <Icon name="loader" size="sm" className="spin" /> : state === "sent" ? <Icon name="check" size="sm" /> : <Icon name="send" size="sm" />} {state === "sent" ? "Sent" : state === "sending" ? "Sending…" : "Send reply"}
                    </button>
                  </div>
                </div>
                {note && <p className="field-error" role="alert" style={{ margin: 0 }}><Icon name="alert" size="sm" />{note}</p>}
              </div>
            </>
          ) : !loading && !error && list.length > 0 && <Empty icon="reply" title="Select a reply">Pick a conversation on the left.</Empty>}
        </div>
      </div>
    </div>
  );
}
