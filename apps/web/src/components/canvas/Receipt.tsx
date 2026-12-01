import { Icon } from "@/components/Icon";
import type { Receipt as R } from "@/lib/types";
import s from "./deal.module.css";

/** Stripe-receipt-style proof of what was checked and sent. */
export function Receipt({ r }: { r: R }) {
  return (
    <div className={s.receipt}>
      <div className={s.rcHead}>
        <span className="label-mono">Receipt</span>
        <span className="num">#{r.id.slice(-8).toUpperCase()}</span>
      </div>
      <div className={s.rcRow}><span>To</span><span className="num">{r.to}</span></div>
      <div className={s.rcRow}><span>Subject</span><span>{r.subject}</span></div>
      <div className={s.rcRow}><span>Approved</span><span className="num">{r.dispatchedAt.replace("T", " ").slice(0, 16)} UTC</span></div>
      <div className={s.rcRule} />
      {r.checks.map((c) => (
        <div key={c.label} className={s.rcCheck}>
          <span className={`${s.rcIcon} ${c.state === "pass" ? s.ok : c.state === "fail" ? s.bad : ""}`}>
            {c.state === "pass" ? <Icon name="check" size="xs" /> : c.state === "fail" ? <Icon name="x" size="xs" /> : <Icon name="circle" size="xs" />}
          </span>
          <span>{c.label}</span>
          <span className="num">{c.detail}</span>
        </div>
      ))}
      <div className={s.rcRule} />
      <div className={s.rcFoot}>{r.demo ? "Demo mode — nothing was sent." : `Campaign ${r.campaignId}`}</div>
    </div>
  );
}
