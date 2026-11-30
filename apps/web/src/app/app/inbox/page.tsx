"use client";

import { useEffect, useMemo, useState } from "react";
import { Inbox as InboxIcon, Loader2, PenLine, Send } from "lucide-react";
import { DemoBanner, timeAgo, useSourced } from "@/components/app/ui";
import { profileText, useProfile } from "@/components/app/useProfile";
import type { Reply } from "@/lib/types";
import { Avatar, Empty, Skeleton, useToast } from "@/components/ui/kit";
import s from "@/components/app/app.module.css";

const filters: { key: "all" | Reply["sentiment"]; label: string }[] = [
  { key: "all", label: "All" },
  { key: "interested", label: "Interested" },
  { key: "question", label: "Questions" },
  { key: "not_now", label: "Not now" },
];

const sentimentBadge: Record<Reply["sentiment"], [string, string]> = {
  interested: ["badge-green", "Interested"],
  question: ["badge-blue", "Question"],
  not_now: ["", "Not now"],
  unsubscribe: ["badge-red", "Unsubscribed"],
  other: ["", "Reply"],
};

export default function InboxPage() {
  const { profile } = useProfile();
  const { data, demo, error, loading } = useSourced<Reply[]>("/api/inbox");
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
        <span className="muted" style={{ fontSize: 12, display: "inline-flex", gap: 6, alignItems: "center" }}><span className="kbd">j</span><span className="kbd">k</span> to move</span>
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
              <div key={i} className={s.inboxItem} style={{ cursor: "default" }}><div style={{ display: "flex", gap: 10 }}><Skeleton w={30} h={30} r={7} /><div style={{ flex: 1, display: "grid", gap: 8 }}><Skeleton w="50%" /><Skeleton h={12} /></div></div></div>
            ))
            : error ? <Empty title="Couldn’t load replies">{error}</Empty>
            : list.length === 0 ? <Empty icon={<InboxIcon size={18} />} title="No replies here yet">They’ll appear as soon as people answer.</Empty>
            : list.map((r) => {
              const [cls, label] = sentimentBadge[r.sentiment];
              return (
                <button key={r.id} className={`${s.inboxItem} ${current?.id === r.id ? s.inboxActive : ""}`} onClick={() => pick(r.id)}>
                  <div style={{ display: "grid", gridTemplateColumns: "30px minmax(0, 1fr)", gap: 10 }}>
                    <Avatar name={r.name} size={30} />
                    <div style={{ display: "grid", gap: 5, minWidth: 0 }}>
                      <div className={s.inboxTop}><b>{r.name}</b><span className="muted num" style={{ fontSize: 11.5 }}>{timeAgo(r.receivedAt)}</span></div>
                      <div style={{ display: "flex", gap: 6, alignItems: "center", minWidth: 0 }}>
                        <span className={`badge ${cls}`}>{label}</span>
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
                <span className="muted num" style={{ marginLeft: "auto", fontSize: 12 }}>{new Date(current.receivedAt).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}</span>
              </div>
              <div className={s.message}>{current.body}</div>
              <div className={s.composer}>
                <textarea className="textarea prose-letter" style={{ fontSize: 16 }} rows={6} placeholder="Write a reply, or let the agent draft one…" value={draft}
                  onChange={(e) => { setDraft(e.target.value); if (state === "sent") setState("idle"); }} />
                <div style={{ display: "flex", gap: 8, justifyContent: "space-between", flexWrap: "wrap", alignItems: "center" }}>
                  <button className="btn btn-ghost btn-sm" onClick={makeDraft} disabled={state === "drafting" || state === "sending"}>
                    {state === "drafting" ? <Loader2 size={13} className="spin" /> : <PenLine size={13} />} Draft with agent
                  </button>
                  <button className="btn btn-primary btn-sm" onClick={send} disabled={!draft.trim() || state === "sending" || state === "sent"}>
                    {state === "sending" ? <Loader2 size={13} className="spin" /> : <Send size={13} />} {state === "sent" ? "Sent" : "Send reply"}
                  </button>
                </div>
                {note && <span className="muted" style={{ fontSize: 13 }}>{note}</span>}
              </div>
            </>
          ) : !loading && <Empty title="Select a reply">Pick a conversation on the left.</Empty>}
        </div>
      </div>
    </div>
  );
}
