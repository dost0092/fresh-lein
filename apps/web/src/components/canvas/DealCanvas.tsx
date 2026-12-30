"use client";

import "@xyflow/react/dist/base.css";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Background, BackgroundVariant, Handle, Position, ReactFlow, useNodesState, type Edge, type Node, type NodeProps } from "@xyflow/react";
import { Icon } from "@/components/Icon";
import { useUpgrade } from "@/components/app/Upgrade";
import { refreshAccount, useAccount } from "@/components/app/useAccount";
import { useWorkspace } from "@/lib/workspace";
import type { Board, Deal, Dossier, Receipt, ReceiptCheck } from "@/lib/types";
import { DossierPanel } from "./Dossier";
import { HoldToStamp, Seal } from "./Stamp";
import { STATE, initials } from "./state";
import s from "./deal.module.css";

// ── Nodes ───────────────────────────────────────────────────

type AssetData = { board: Board; room?: { url: string; sources: string[] } };
type RadarData = { board: Board };
type DealData = { deal: Deal; drafting: boolean };

function AssetNode({ data }: NodeProps<Node<AssetData>>) {
  const { board, room } = data;
  const a = board.asset;
  return (
    <div className={`${s.node} ${s.assetNode}`}>
      <div className={s.nodeHead}>
        <span className="label-mono">{a.kind === "deck" ? <><Icon name="file" size="xs" /> Deck</> : <><Icon name="research" size="xs" /> Site</>}</span>
        <span className={`num ${s.nodeMeta}`}>{a.label.length > 26 ? `${a.label.slice(0, 24)}…` : a.label}</span>
      </div>
      <h3 className={s.assetTitle}>{a.company}</h3>
      <p className={s.assetLine}>{a.oneLiner}</p>
      <div className={s.health}>
        {room ? (
          <Link href="/app/room" className={`${s.pill} ${s.tone_ok}`}><Icon name="shield" size="xs" />{room.sources.join(" + ")} verified</Link>
        ) : (
          <Link href="/app/room" className={`${s.pill} ${s.tone_warn}`}><Icon name="shield-alert" size="xs" />Numbers unverified</Link>
        )}
        {a.slides.length > 0 && <span className={s.pill}>{a.slides.length} slides</span>}
        <span className={s.pill}>{a.claims.length} {a.claims.length === 1 ? "claim" : "claims"}</span>
      </div>
      <Handle type="source" position={Position.Right} className={s.handle} />
    </div>
  );
}

function RadarNode({ data }: NodeProps<Node<RadarData>>) {
  const b = data.board;
  const [first, ...rest] = b.radar;
  return (
    <div className={`${s.node} ${s.radarNode}`}>
      <Handle type="target" position={Position.Left} className={s.handle} />
      <div className={s.nodeHead}>
        <span className="label-mono"><Icon name="radar" size="xs" /> Audience</span>
        {b.demo ? <span className="badge">Demo data</span> : <span className={`${s.pill} ${s.tone_ok}`}><i />Live</span>}
      </div>
      <div className={s.radarBig}><span className="num">{first?.value ?? b.matched.toLocaleString()}</span><span>people match</span></div>
      <div className={s.readouts}>
        {rest.map((r, i) => <div key={i} className={s.readout}><span>{r.label}</span><span>{r.value}</span></div>)}
      </div>
      <Handle type="source" position={Position.Right} className={s.handle} />
    </div>
  );
}

function DealNode({ data }: NodeProps<Node<DealData>>) {
  const { deal, drafting } = data;
  const st = STATE[deal.state];
  return (
    <div className={`${s.node} ${s.dealNode} ${s[`edge_${st.tone}`]} ${deal.state === "locked" ? s.dealLocked : ""}`}>
      <Handle type="target" position={Position.Left} className={s.handle} />
      <span className={s.avatar}>{initials(deal.person.name)}</span>
      <div className={s.dealMeta}>
        <b>{deal.person.name}</b>
        <span>{[deal.person.title, deal.person.company].filter(Boolean).join(" · ")}</span>
      </div>
      <span className={`${s.pill} ${s[`tone_${st.tone}`]}`}>
        {drafting ? <><Icon name="loader" size="xs" className="spin" />Researching</> : <><i />{st.label}</>}
      </span>
    </div>
  );
}

const nodeTypes = { asset: AssetNode, radar: RadarNode, deal: DealNode };

// ── Canvas ──────────────────────────────────────────────────

export function DealCanvas({ board, boards, onSwitch }: { board: Board; boards: Board[]; onSwitch: (id: string) => void }) {
  const ws = useWorkspace();
  const { account, project } = useAccount();
  const { openUpgrade } = useUpgrade();
  const [openId, setOpenId] = useState<string | null>(null);
  const [drafting, setDrafting] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  const [seal, setSeal] = useState<{ count: number; demo: boolean } | null>(null);

  const counts = useMemo(() => {
    const c: Record<string, number> = {};
    for (const d of board.deals) c[d.state] = (c[d.state] ?? 0) + 1;
    return c;
  }, [board.deals]);
  const batch = board.deals.filter((d) => d.state === "approval");
  const undrafted = board.deals.filter((d) => d.state === "found" && !d.dossier);

  const generate = useCallback(async (d: Deal) => {
    setDrafting((x) => new Set(x).add(d.id));
    try {
      const res = await fetch("/api/dossier", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ person: d.person, company: board.asset.company, oneLiner: board.asset.oneLiner, goal: board.asset.goal, claims: board.asset.claims, dealRoomUrl: ws.room?.url }),
      });
      const json = await res.json() as Dossier & { error?: string };
      if (!res.ok) throw new Error(json.error ?? "Couldn't build the dossier.");
      ws.patchDeal(board.id, d.id, { dossier: json, state: d.state === "found" ? "approval" : d.state });
    } finally {
      setDrafting((x) => { const n = new Set(x); n.delete(d.id); return n; });
    }
  }, [board.asset, board.id, ws]);

  async function draftAll() {
    setNote("");
    const queue = [...undrafted];
    const worker = async () => { for (let d = queue.shift(); d; d = queue.shift()) await generate(d).catch((e) => setNote((e as Error).message)); };
    await Promise.all([worker(), worker()]);
  }

  async function stamp() {
    if (!batch.length || busy) return;
    setBusy(true); setNote("");
    const proposal = { ...board.proposal, dealRoomUrl: ws.room?.url };
    const want = account.signedIn ? Math.min(batch.length, account.balance) : batch.length;
    if (want <= 0) { setBusy(false); openUpgrade("You're out of emails. Add more to send these."); return; }
    try {
      const res = await fetch("/api/campaigns", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          proposal, approved: true, projectId: project?.id, autopilot: true, pace: Math.max(5, want),
          messages: batch.filter((d) => d.dossier).map((d) => ({ name: d.person.name, company: d.person.company, email: d.person.email, linkedin: d.person.linkedin, subject: d.dossier!.draft.subject, body: d.dossier!.draft.body })),
        }),
      });
      const json = await res.json() as { campaignId?: string; sending?: number; demo?: boolean; error?: string };
      if (!res.ok || !json.campaignId) throw new Error(json.error ?? "Couldn’t send these. Try again.");
      const sending = Math.min(want, batch.length);
      refreshAccount();
      const sent = batch.slice(0, sending);
      const held = batch.slice(sending);
      const at = new Date().toISOString();

      const mx = await fetch("/api/verify", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ emails: sent.map((d) => d.person.email ?? null) }) })
        .then((r) => r.json()).then((j) => j.results as ReceiptCheck[]).catch(() => [] as ReceiptCheck[]);

      sent.forEach((d, i) => {
        const receipt: Receipt = {
          id: `${json.campaignId}-${i}-${Date.now().toString(36)}`,
          campaignId: json.campaignId!,
          dispatchedAt: at,
          to: d.person.email ?? `${d.person.name} (address resolved at send)`,
          subject: d.dossier?.draft.subject ?? board.proposal.sampleFirstEmail?.subject ?? board.proposal.name,
          demo: Boolean(json.demo),
          checks: [
            { label: "Approved by you", state: "pass", detail: "held to approve" },
            mx[i] ?? { label: "Recipient mail server", state: "pending", detail: "checked at send" },
            d.dossier?.signal.found
              ? { label: "Claim cited", state: "pass", detail: d.dossier.signal.source }
              : { label: "Claim cited", state: "pending", detail: "no public source" },
            ws.room ? { label: "Data Room linked", state: "pass", detail: ws.room.sources.join(" + ") } : { label: "Data Room linked", state: "pending", detail: "not verified yet" },
            json.demo ? { label: "Handed to sender", state: "pending", detail: "demo, not sent" } : { label: "Handed to sender", state: "pass", detail: `campaign ${json.campaignId}` },
            { label: "Bounce check", state: "pending", detail: "reported 24–48h after send" },
          ],
        };
        ws.patchDeal(board.id, d.id, { state: "dispatched", receipt });
      });
      held.forEach((d) => ws.patchDeal(board.id, d.id, { state: "locked" }));
      ws.patchBoard(board.id, { campaignId: json.campaignId });
      ws.addCampaign({
        id: json.campaignId, name: board.proposal.name, goal: board.proposal.goal, status: "launching", dailyBudgetUsd: board.proposal.dailyBudgetUsd,
        contacted: 0, replies: 0, interested: 0, createdAt: at, proposal, volume: batch.length, sending, locked: held.length, demo: Boolean(json.demo), people: sent.map((d) => d.person),
      });
      setSeal({ count: sending, demo: Boolean(json.demo) });
      if (held.length) setNote(`${held.length} held back: you're out of emails. Add more to send them on the same drafts.`);
    } catch (e) {
      setNote((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  // Layout: asset → radar → a column of humans.
  const layout = useMemo(() => {
    const n = board.deals.length;
    const gap = 84;
    const nodes: Node[] = [
      { id: "asset", type: "asset", position: { x: 0, y: -90 }, data: { board, room: ws.room } satisfies AssetData },
      { id: "radar", type: "radar", position: { x: 380, y: -110 }, data: { board } satisfies RadarData },
      ...board.deals.map((deal, i) => ({
        id: deal.id, type: "deal", position: { x: 760, y: (i - (n - 1) / 2) * gap - 30 },
        data: { deal, drafting: drafting.has(deal.id) } satisfies DealData,
      })),
    ];
    const edges: Edge[] = [
      { id: "a-r", source: "asset", target: "radar", className: s.edgeSolid },
      ...board.deals.map((d) => ({
        id: `r-${d.id}`, source: "radar", target: d.id,
        className: d.state === "dispatched" || d.state === "replied" ? s.edgeOk : d.state === "approval" ? s.edgeWarn : s.edgeIdle,
        animated: drafting.has(d.id),
      })),
    ];
    return { nodes, edges };
  }, [board, drafting, ws.room]);

  // Keep React Flow's own node state (measured size, dragged position) and only swap in fresh data.
  // Rebuilding node objects would drop their measurements and leave them hidden.
  const [nodes, setNodes, onNodesChange] = useNodesState<Node>(layout.nodes);
  useEffect(() => {
    setNodes((prev) => layout.nodes.map((n) => {
      const p = prev.find((x) => x.id === n.id);
      return p ? { ...p, data: n.data } : n;
    }));
  }, [layout.nodes, setNodes]);
  const edges = layout.edges;

  const open = board.deals.find((d) => d.id === openId) ?? null;

  return (
    <div className={s.canvasWrap}>
      <div className={s.toolbar}>
        <div className={s.boardSwitch}>
          {boards.slice(0, 4).map((b) => (
            <button key={b.id} className={`${s.boardTab} ${b.id === board.id ? s.boardOn : ""}`} onClick={() => onSwitch(b.id)}>{b.asset.company}</button>
          ))}
          <Link href="/app/canvas?new=1" className={s.boardTab} aria-label="New board"><Icon name="plus" size="sm" /></Link>
        </div>
        <div className={s.tally} aria-label="Batch status">
          <span><i className={s.dotWarn} /><span className="num">{counts.approval ?? 0}</span> need approval</span>
          <span><i className={s.dotOk} /><span className="num">{(counts.dispatched ?? 0) + (counts.replied ?? 0)}</span> sent</span>
          {(counts.locked ?? 0) > 0 && (
            <button className={s.tallyBtn} onClick={() => openUpgrade(`${counts.locked} drafts are approved and waiting. Upgrade to send them.`)}>
              <i className={s.dotNone} /><span className="num">{counts.locked}</span> locked <Icon name="arrow-right" size="xs" />
            </button>
          )}
        </div>
        <div className={s.toolbarRight}>
          {undrafted.length > 0 && (
            <button className="btn btn-ghost btn-sm" onClick={draftAll} disabled={drafting.size > 0}>
              {drafting.size > 0 ? <><Icon name="loader" size="sm" className="spin" /> Researching {drafting.size}…</> : <>Write {undrafted.length} {undrafted.length === 1 ? "email" : "emails"}</>}
            </button>
          )}
          <HoldToStamp count={batch.length} busy={busy} onStamp={stamp} />
        </div>
      </div>
      {note && <div className={s.note} role="status">{note}</div>}

      <div className={s.flow}>
        <div className={s.flowInner}>
        <ReactFlow
          nodes={nodes}
          edges={edges}
          onNodesChange={onNodesChange}
          nodeTypes={nodeTypes}
          onNodeClick={(_, node) => { if (node.type === "deal") setOpenId(node.id); }}
          nodesConnectable={false}
          fitView
          fitViewOptions={{ padding: 0.18, maxZoom: 1 }}
          minZoom={0.3}
          maxZoom={1.6}
        >
          <Background variant={BackgroundVariant.Dots} gap={20} size={1} />
        </ReactFlow>
        </div>
      </div>

      <DossierPanel
        deal={open}
        onClose={() => setOpenId(null)}
        onGenerate={generate}
        onEdit={(d, draft) => d.dossier && ws.patchDeal(board.id, d.id, { dossier: { ...d.dossier, draft } })}
        onState={(d, state) => ws.patchDeal(board.id, d.id, { state })}
      />
      <Seal show={Boolean(seal)} count={seal?.count ?? 0} demo={seal?.demo ?? false} onDone={() => setSeal(null)} />
    </div>
  );
}
