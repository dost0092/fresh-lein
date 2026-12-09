"use client";

import { useEffect, useState } from "react";
import { PlanPicker, TopupPicker } from "@/components/app/Upgrade";
import { refreshAccount, useAccount } from "@/components/app/useAccount";
import { Card, Meter } from "@/components/ui/kit";
import { FREE_EMAILS, FREE_REPLIES, PLANS, PRICE_PER_EMAIL, usd } from "@/lib/plans";
import a from "@/components/app/app.module.css";
import s from "@/components/app/pages.module.css";

export default function Billing() {
  const { account, loaded, plan } = useAccount();
  const [paid, setPaid] = useState(false);

  // Back from Stripe: the webhook adds the emails, usually within seconds.
  useEffect(() => {
    if (!new URLSearchParams(window.location.search).get("paid")) return;
    setPaid(true);
    const timers = [1500, 4000, 9000].map((ms) => setTimeout(refreshAccount, ms));
    return () => timers.forEach(clearTimeout);
  }, []);

  const renews = account.renewsAt ? new Date(account.renewsAt).toLocaleDateString("en-US", { month: "short", day: "numeric" }) : null;
  const monthly = account.plan === "free" ? FREE_EMAILS : plan.emails;

  return (
    <div className={a.page}>
      <div className={a.pageHead}>
        <div>
          <h1 className={a.pageTitle}>Plan & billing</h1>
          <p className={a.pageSub}>You pay per email sent: {usd(PRICE_PER_EMAIL)} each. Finding people, writing, follow-ups and replies are included.</p>
        </div>
      </div>
      {paid && <div className={s.banner}>Payment received. Your emails are added as soon as the payment confirms, and paused campaigns start again on their own.</div>}

      <div className={s.billGrid}>
        <Card title="Current plan" actions={account.plan !== "free" ? <span className="badge badge-green">Active</span> : <span className="badge">Free</span>}
          footer={<><span>{renews ? `Refills on ${renews}` : account.plan === "free" ? "One-time free emails" : "Refills monthly"}</span><a href="#plans">Compare plans</a></>}>
          <div style={{ display: "grid", gap: 8 }}>
            <div className={s.billBig}>{plan.name}<small>{plan.price ? `$${plan.price} / month` : "no card needed"}</small></div>
            <p className="muted" style={{ margin: 0, fontSize: 13.5 }}>{plan.tagline}</p>
          </div>
        </Card>
        <Card title="Emails" sub="Updated as your campaigns send" footer={<><span>{account.sentThisMonth.toLocaleString()} sent this month</span><span>Unused emails carry over</span></>}>
          <div style={{ display: "grid", gap: 18 }}>
            <div style={{ display: "grid", gap: 8 }}>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13.5, gap: 12 }}>
                <span className="muted">Emails left</span>
                <span className="num"><b>{loaded ? account.balance.toLocaleString() : "…"}</b> <span className="muted">/ {monthly.toLocaleString()}</span></span>
              </div>
              <Meter value={Math.max(0, monthly - account.balance)} max={Math.max(monthly, account.balance)} warnAt={0.85} />
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13.5 }}>
              <span className="muted">Replies you can read</span>
              <span className="num">{account.paid ? "All" : `${account.freeRepliesLeft} of ${FREE_REPLIES} free left`}</span>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13.5 }}>
              <span className="muted">Projects</span>
              <span className="num">{account.projects.length} <span className="muted">/ {Number.isFinite(plan.projects) ? plan.projects : "unlimited"}</span></span>
            </div>
          </div>
        </Card>
      </div>

      <h2 id="emails" className="label-mono" style={{ margin: "12px 0 12px", scrollMarginTop: 24 }}>Add emails</h2>
      <p className="muted" style={{ margin: "-4px 0 14px", fontSize: 13.5 }}>One-off packs, no subscription. Any purchase also opens every reply.</p>
      <TopupPicker />

      <h2 id="plans" className="label-mono" style={{ margin: "32px 0 12px", scrollMarginTop: 24 }}>Monthly plans</h2>
      <PlanPicker />

      <p className="muted" style={{ fontSize: 13, marginTop: 24 }}>
        Cancel any time from the receipt Stripe emails you. Emails you&apos;ve paid for stay on your account. Questions? <a className="link" href="/book">Book a call</a>.
      </p>
      {!account.ready.billing && loaded && (
        <p className="muted" style={{ fontSize: 12.5, marginTop: 8 }}>Payments aren&apos;t switched on for this server yet ({PLANS.free.name} works without them).</p>
      )}
    </div>
  );
}
