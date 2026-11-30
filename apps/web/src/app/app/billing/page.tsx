"use client";

import { useEffect, useState } from "react";
import { PlanPicker } from "@/components/app/Upgrade";
import { PLANS, type PlanId } from "@/lib/plans";
import { Card, Meter } from "@/components/ui/kit";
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
  const activeCampaigns = ws.campaigns.filter((c) => c.status === "active" || c.status === "launching").length;
  const ratio = allowance ? used / allowance : 0;
  const now = new Date();
  const resets = new Date(now.getFullYear(), now.getMonth() + 1, 1).toLocaleDateString("en-US", { month: "short", day: "numeric" });

  return (
    <div className={a.page}>
      <div className={a.pageHead}>
        <div>
          <h1 className={a.pageTitle}>Billing</h1>
          <p className={a.pageSub}>What you’re on, what you’ve used, and what’s waiting.</p>
        </div>
      </div>
      {upgraded && <div className={s.banner}>You’re on {PLANS[upgraded].name}. Your campaigns can now reach everyone they found.</div>}

      <div className={s.billGrid}>
        <Card title="Current plan" actions={plan.price ? <span className="badge badge-green">Active</span> : <span className="badge">Free</span>}
          footer={<><span>Resets on {resets}</span>{ws.plan !== "scale" && <a href="#upgrade">Compare plans</a>}</>}>
          <div style={{ display: "grid", gap: 8 }}>
            <div className={s.billBig}>{plan.name}<small>{plan.price ? `$${plan.price} / month` : "free forever"}</small></div>
            <p className="muted" style={{ margin: 0, fontSize: 13.5 }}>{plan.tagline}</p>
          </div>
        </Card>
        <Card title="Usage this month" sub="Updates as the agent sends" footer={<><span>Extra volume: $25 per 1,000 emails</span><span className="num">{Math.round(ratio * 100)}% used</span></>}>
          <div style={{ display: "grid", gap: 18 }}>
            <UsageRow label="Emails sent" used={used} max={allowance} />
            <UsageRow label="Active campaigns" used={activeCampaigns} max={plan.campaigns} />
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13.5 }}>
              <span className="muted">People waiting to be emailed</span>
              <span className="num">{locked.toLocaleString()}</span>
            </div>
          </div>
        </Card>
      </div>

      {ws.plan !== "scale" && (
        <>
          <h2 id="upgrade" className="label-mono" style={{ margin: "8px 0 12px", scrollMarginTop: 80 }}>Upgrade</h2>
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

function UsageRow({ label, used, max }: { label: string; used: number; max: number }) {
  const unlimited = !isFinite(max);
  return (
    <div style={{ display: "grid", gap: 8 }}>
      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13.5, gap: 12 }}>
        <span className="muted">{label}</span>
        <span className="num">{used.toLocaleString()} <span className="muted">/ {unlimited ? "∞" : max.toLocaleString()}</span></span>
      </div>
      <Meter value={used} max={unlimited ? Math.max(used, 1) * 4 : max} />
    </div>
  );
}
