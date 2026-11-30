"use client";

import { useMemo, useState } from "react";
import { Inbox as InboxIcon, Loader2, Send, Sparkles } from "lucide-react";
import { DemoBanner, timeAgo, useSourced } from "@/components/app/ui";
import { profileText, useProfile } from "@/components/app/useProfile";
import type { Reply } from "@/lib/types";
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

  const list = useMemo(() => (data ?? []).filter((r) => filter === "all" || r.sentiment === filter), [data, filter]);
  const current = list.find((r) => r.id === selected) ?? list[0];

  function pick(id: string) {
    setSelected(id); setDraft(""); setState("idle"); setNote("");
  }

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
      setNote(json.demo ? "Demo mode: nothing was actually sent." : `Sent to ${current.name}.`);
    } catch (e) {
      setState("idle");
      setNote((e as Error).message);
    }
  }

  return (
    <div className={s.page}>
      <div className={s.pageHead}>
        <div>
          <h1 className={s.pageTitle}>Your <em>inbox</em></h1>
          <p className={s.pageSub}>Replies from every campaign. The agent drafts; you send.</p>
        </div>
      </div>
      <DemoBanner show={demo} />

      <div className={`card ${s.inbox}`}>
        <div className={s.inboxList}>
          <div className={s.inboxFilters}>
            {filters.map((f) => (
              <button key={f.key} className={`${s.chip} ${filter === f.key ? s.chipActive : ""}`} onClick={() => setFilter(f.key)}>{f.label}</button>
            ))}
          </div>
          {loading ? <div className={s.empty}><Loader2 size={18} className="spin" /></div>
            : error ? <div className={s.empty}><h3>Couldn’t load replies</h3><p>{error}</p></div>
            : list.length === 0 ? <div className={s.empty}><InboxIcon size={22} /><h3>No replies here yet</h3><p>They’ll appear as soon as people answer.</p></div>
            : list.map((r) => {
              const [cls, label] = sentimentBadge[r.sentiment];
              return (
                <button key={r.id} className={`${s.inboxItem} ${current?.id === r.id ? s.inboxActive : ""}`} onClick={() => pick(r.id)}>
                  <div className={s.inboxTop}><b>{r.name}</b><span className="muted" style={{ fontSize: 12 }}>{timeAgo(r.receivedAt)}</span></div>
                  <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
                    <span className={`badge ${cls}`}>{label}</span>
                    <span className="muted" style={{ fontSize: 12, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{r.campaignName}</span>
                  </div>
                  <div className={s.inboxSnippet}>{r.snippet}</div>
                </button>
              );
            })}
        </div>

        <div className={s.thread}>
          {current ? (
            <>
              <div>
                <div style={{ fontWeight: 600, fontSize: 17 }}>{current.name}</div>
                <div className="muted" style={{ fontSize: 13 }}>{[current.title, current.company, current.email].filter(Boolean).join(" · ")}</div>
              </div>
              <div className={s.message}>{current.body}</div>
              <div className={s.composer}>
                <textarea className="textarea" rows={6} placeholder="Write a reply, or let the agent draft one…" value={draft}
                  onChange={(e) => { setDraft(e.target.value); if (state === "sent") setState("idle"); }} />
                <div style={{ display: "flex", gap: 8, justifyContent: "space-between", flexWrap: "wrap", alignItems: "center" }}>
                  <button className="btn btn-ghost btn-sm" onClick={makeDraft} disabled={state === "drafting" || state === "sending"}>
                    {state === "drafting" ? <Loader2 size={13} className="spin" /> : <Sparkles size={13} />} Draft with agent
                  </button>
                  <button className="btn btn-primary btn-sm" onClick={send} disabled={!draft.trim() || state === "sending" || state === "sent"}>
                    {state === "sending" ? <Loader2 size={13} className="spin" /> : <Send size={13} />} {state === "sent" ? "Sent" : "Send reply"}
                  </button>
                </div>
                {note && <span className="muted" style={{ fontSize: 13 }}>{note}</span>}
              </div>
            </>
          ) : !loading && <div className={s.empty}><h3>Select a reply</h3></div>}
        </div>
      </div>
    </div>
  );
}
