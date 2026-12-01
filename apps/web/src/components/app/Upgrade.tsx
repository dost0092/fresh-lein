"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { Icon } from "@/components/Icon";
import { PLANS, type PlanId } from "@/lib/plans";
import { useWorkspace } from "@/lib/workspace";
import s from "./upgrade.module.css";

type Ctx = { openUpgrade: (reason?: string) => void };
const UpgradeCtx = createContext<Ctx>({ openUpgrade: () => {} });
export const useUpgrade = () => useContext(UpgradeCtx);

export function PlanPicker({ onDone }: { onDone?: () => void }) {
  const ws = useWorkspace();
  const [busy, setBusy] = useState<PlanId | null>(null);
  const [note, setNote] = useState("");
  const [canPreview, setCanPreview] = useState(false);

  async function choose(plan: PlanId) {
    setBusy(plan); setNote("");
    try {
      const res = await fetch("/api/billing/checkout", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ plan }) });
      const json = await res.json();
      if (json.url) { window.location.href = json.url; return; }
      if (json.notConfigured) {
        setCanPreview(true);
        setNote("Payments aren't connected yet. You can preview the plan in this browser — nothing extra is sent until billing is live.");
      } else setNote(json.error ?? "Checkout failed.");
    } catch {
      setNote("Checkout failed. Try again.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className={s.picker}>
      {(["pro", "scale"] as const).map((id) => {
        const p = PLANS[id];
        const current = ws.plan === id;
        return (
          <div key={id} className={`${s.option} ${id === "pro" ? s.optionHot : ""}`}>
            <div className={s.optTop}>
              <span className="label-mono">{p.name}</span>
              {id === "pro" && <span className="badge badge-signal">Most chosen</span>}
            </div>
            <div className={s.optPrice}><b>${p.price}</b><span>/ month</span></div>
            <ul className={s.optList}>
              {p.features.slice(0, 4).map((f) => <li key={f}><Icon name="check" size="sm" /> {f}</li>)}
            </ul>
            {current ? (
              <span className="btn btn-ghost" style={{ width: "100%" }}>Current plan</span>
            ) : (
              <button className={`btn ${id === "pro" ? "btn-signal" : "btn-ghost"}`} style={{ width: "100%" }} onClick={() => choose(id)} disabled={busy !== null}>
                {busy === id ? <Icon name="loader" size="sm" className="spin" /> : <Icon name="upgrade" size="sm" />} Choose {p.name}
              </button>
            )}
            {canPreview && !current && (
              <button className="btn btn-quiet btn-sm" style={{ width: "100%", marginTop: 6 }} onClick={() => { ws.setPlan(id); onDone?.(); }}>
                Preview {p.name} in this browser
              </button>
            )}
          </div>
        );
      })}
      {note && <p className={s.note}>{note}</p>}
    </div>
  );
}

export function UpgradeProvider({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const openUpgrade = useCallback((r?: string) => { setReason(r ?? ""); setOpen(true); }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <UpgradeCtx.Provider value={{ openUpgrade }}>
      {children}
      {open && (
        <div className={s.backdrop} onMouseDown={() => setOpen(false)}>
          <div className={s.sheet} role="dialog" aria-label="Unlock more" onMouseDown={(e) => e.stopPropagation()}>
            <button className={`btn btn-quiet btn-sm btn-icon ${s.close}`} onClick={() => setOpen(false)} aria-label="Close"><Icon name="x" size="md" /></button>
            <div className={s.lockMark}><Icon name="lock" size="lg" /></div>
            <h2 className={s.title}>Unlock the <em>rest of the list.</em></h2>
            <p className="muted" style={{ margin: "0 0 22px" }}>{reason || "Send to every person the agent found, run more campaigns, and export everything."}</p>
            <PlanPicker onDone={() => setOpen(false)} />
          </div>
        </div>
      )}
    </UpgradeCtx.Provider>
  );
}
