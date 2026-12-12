"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { Icon } from "@/components/Icon";
import { PAID_PLANS, PLANS, PRICE_PER_EMAIL, TOPUPS, usd, type PlanId, type TopupId } from "@/lib/plans";
import { useAccount } from "./useAccount";
import s from "./upgrade.module.css";

type Ctx = { openUpgrade: (reason?: string) => void };
const UpgradeCtx = createContext<Ctx>({ openUpgrade: () => {} });
export const useUpgrade = () => useContext(UpgradeCtx);

export async function checkout(body: { plan?: PlanId; topup?: TopupId }): Promise<string> {
  try {
    const res = await fetch("/api/billing/checkout", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const json = await res.json();
    if (json.url) { window.location.href = json.url; return ""; }
    return json.notConfigured ? "Payments aren't switched on yet. Try again soon, or book a call and we'll set you up." : json.error ?? "Checkout failed.";
  } catch {
    return "Checkout failed. Try again.";
  }
}

/** Monthly plans. Every plan opens all replies and refills emails each month. */
export function PlanPicker() {
  const { account } = useAccount();
  const [busy, setBusy] = useState<string | null>(null);
  const [note, setNote] = useState("");
  async function choose(plan: PlanId) {
    setBusy(plan); setNote("");
    setNote(await checkout({ plan }));
    setBusy(null);
  }
  return (
    <div className={s.picker}>
      {PAID_PLANS.map((id) => {
        const p = PLANS[id];
        const current = account.plan === id;
        return (
          <div key={id} className={`${s.option} ${p.highlight ? s.optionHot : ""}`}>
            <div className={s.optTop}>
              <span className="label-mono">{p.name}</span>
              {p.highlight && <span className="badge badge-signal">Best value</span>}
            </div>
            <div className={s.optPrice}><b>${p.price}</b><span>/ month</span></div>
            <p className={s.optEmails}><b className="num">{p.emails.toLocaleString()}</b> emails a month · {usd(PRICE_PER_EMAIL)} each</p>
            <ul className={s.optList}>
              {p.features.slice(1).map((f) => <li key={f}><Icon name="check" size="sm" /> {f}</li>)}
            </ul>
            {current ? (
              <span className="btn btn-ghost" style={{ width: "100%" }}>Current plan</span>
            ) : (
              <button className={`btn ${p.highlight ? "btn-signal" : "btn-ghost"}`} style={{ width: "100%" }} onClick={() => choose(id)} disabled={busy !== null}>
                {busy === id ? <Icon name="loader" size="sm" className="spin" /> : <Icon name="upgrade" size="sm" />} Choose {p.name}
              </button>
            )}
          </div>
        );
      })}
      {note && <p className={s.note}>{note}</p>}
    </div>
  );
}

/** One-off email packs at the same price per email. Never expire. */
export function TopupPicker() {
  const [busy, setBusy] = useState<string | null>(null);
  const [note, setNote] = useState("");
  async function buy(topup: TopupId) {
    setBusy(topup); setNote("");
    setNote(await checkout({ topup }));
    setBusy(null);
  }
  return (
    <div className={s.packs}>
      {TOPUPS.map((t) => (
        <button key={t.id} className={s.pack} onClick={() => buy(t.id)} disabled={busy !== null}>
          <span><b className="num">{t.emails.toLocaleString()}</b> emails</span>
          <span className={s.packPrice}>{busy === t.id ? <Icon name="loader" size="sm" className="spin" /> : `$${t.price}`}</span>
        </button>
      ))}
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
            <h2 className={s.title}>Keep it <em>going.</em></h2>
            <p className="muted" style={{ margin: "0 0 22px" }}>{reason || "Any plan or email pack opens every reply and keeps your campaigns sending."}</p>
            <PlanPicker />
            <p className={s.or}>Or add emails, no subscription</p>
            <TopupPicker />
          </div>
        </div>
      )}
    </UpgradeCtx.Provider>
  );
}
