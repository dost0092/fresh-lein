"use client";

import { useEffect, useState } from "react";
import { PlanPicker } from "@/components/app/Upgrade";
import { PLANS, type PlanId } from "@/lib/plans";
import { useWorkspace } from "@/lib/workspace";
import a from "@/components/app/app.module.css";
import s from "@/components/app/pages.module.css";

export default function Billing() {
  const ws = useWorkspace();
  const [upgraded, setUpgraded] = useState<PlanId | null>(null);
  useEffect(() => {
    const q = new URLSearchParams(window.location.search).get("upgraded");
    if (q === "pro" || q === "scale") { setUpgraded(q); ws.setPlan(q); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const plan = PLANS[ws.plan];
  const used = ws.emailsUsed;
  const allowance = plan.monthlyEmails;
  const locked = ws.campaigns.reduce((n, c) => n + (c.locked ?? 0), 0);

  return (
    <div className={a.page}>
      <div className={a.pageHead}>
        <div>
          <h1 className={a.pageTitle}>Plan & <em>usage</em></h1>
          <p className={a.pageSub}>What you’re on, what you’ve used, and what’s waiting.</p>
        </div>
      </div>
      {upgraded && <div className={s.banner}>You’re on {PLANS[upgraded].name}. Your campaigns can now reach everyone they found.</div>}

      <div className={s.billGrid}>
        <div className={s.billCard}>
          <span className="label-mono">Current plan</span>
          <div className={s.billBig}>{plan.name}<small>{plan.price ? `$${plan.price}/mo` : "free forever"}</small></div>
          <p className="muted" style={{ margin: 0, fontSize: 14 }}>{plan.tagline}</p>
        </div>
        <div className={s.billCard}>
          <span className="label-mono">Emails this month</span>
          <div className={s.billBig}>{used.toLocaleString()}<small>of {allowance.toLocaleString()}</small></div>
          <div className={a.meter} style={{ height: 8 }}><span style={{ width: `${Math.min(100, (used / Math.max(allowance, 1)) * 100)}%` }} /></div>
          <p className="muted" style={{ margin: 0, fontSize: 13 }}>
            {locked > 0 ? `${locked.toLocaleString()} people found across your campaigns are waiting to be emailed.` : "Extra volume beyond your allowance is $25 per 1,000 emails."}
          </p>
        </div>
      </div>

      {ws.plan !== "scale" && (
        <>
          <h2 className="label-mono" style={{ margin: "0 0 12px" }}>Upgrade</h2>
          <PlanPicker />
        </>
      )}
      {ws.plan !== "free" && !upgraded && (
        <p className="muted" style={{ fontSize: 13, marginTop: 20, display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
          Previewing a plan in this browser? Sending stays capped until billing is live.
          <button className="btn btn-quiet btn-sm" onClick={() => ws.setPlan("free")}>Switch back to Free</button>
        </p>
      )}
    </div>
  );
}
