"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Icon } from "@/components/Icon";
import { PlanPicker, TopupPicker } from "@/components/app/Upgrade";
import { refreshAccount, useAccount } from "@/components/app/useAccount";
import { Tag } from "@/components/ui/kit";
import { FREE_EMAILS, FREE_REPLIES, PLANS, PRICE_PER_EMAIL, usd } from "@/lib/plans";
import s from "@/components/app/billing.module.css";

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

  const renews = account.renewsAt ? new Date(account.renewsAt).toLocaleDateString("en-US", { month: "long", day: "numeric" }) : null;
  const monthly = account.plan === "free" ? FREE_EMAILS : plan.emails;
  const days = account.sentThisMonth > 0 ? Math.round(account.balance / Math.max(1, account.sentThisMonth / Math.max(1, new Date().getDate()))) : null;

  return (
    <div className={s.page}>
      <header className={s.head}>
        <h1 className={s.title}>Plan &amp; billing</h1>
        <p className={s.sub}>You pay for emails sent, {usd(PRICE_PER_EMAIL)} each. Finding people, writing, follow-ups, the inbox and drafted answers are included.</p>
      </header>

      {paid && <div className={s.banner} role="status"><Icon name="success" size="md" />Payment received. Your emails are added as soon as it confirms, and campaigns paused for emails start again on their own.</div>}

      <section className={s.summary} aria-label="Your plan">
        <div className={s.plan}>
          <p className="ledger-label">Current plan</p>
          <div className={s.planName}><b>{plan.name}</b>{account.plan !== "free" && <Tag tone="ok">Active</Tag>}</div>
          <p className={s.planPrice}>{plan.price ? <><b className="figure">${plan.price}</b> a month</> : <><b className="figure">$0</b> to start</>}</p>
          <p className={s.muted}>{renews ? `Refills on ${renews}.` : account.plan === "free" ? "Your free emails, once." : "Refills every month."} {plan.tagline}</p>
          <a href="#plans" className="btn btn-ghost btn-sm">{account.plan === "free" ? "Choose a plan" : "Change plan"}</a>
        </div>
        <div className={s.usage}>
          <p className="ledger-label">Emails left</p>
          <p className={s.big}><b className="figure">{loaded ? account.balance.toLocaleString() : "–"}</b><span>of {Math.max(monthly, account.balance).toLocaleString()}</span></p>
          <div className={s.bar} aria-hidden="true"><span style={{ width: `${Math.min(100, Math.round((account.balance / Math.max(1, monthly, account.balance)) * 100))}%` }} data-low={account.balance < Math.max(monthly, account.balance) * 0.15 || undefined} /></div>
          <p className={s.muted}>{account.sentThisMonth.toLocaleString()} sent this month{days !== null ? ` · about ${days} days left at this pace` : ""}. Unused emails carry over.</p>
          <a href="#emails" className="btn btn-signal btn-sm"><Icon name="plus" size="sm" />Add emails</a>
        </div>
        <dl className={s.facts}>
          <div><dt>Replies you can read</dt><dd>{account.paid ? "All of them" : `${account.freeRepliesLeft} of ${FREE_REPLIES} free left`}</dd></div>
          <div><dt>Projects</dt><dd>{account.projects.length} of {Number.isFinite(plan.projects) ? plan.projects : "unlimited"}</dd></div>
          <div><dt>Price per email</dt><dd>{usd(PRICE_PER_EMAIL)}</dd></div>
        </dl>
      </section>

      <ul className={s.how}>
        <li><Icon name="send" size="sm" /><span><b>Only sent emails count.</b> People found but never emailed cost nothing.</span></li>
        <li><Icon name="pause" size="sm" /><span><b>Never a surprise.</b> At zero, campaigns pause. They resume when you add emails.</span></li>
        <li><Icon name="lock" size="sm" /><span><b>Any purchase opens every reply,</b> including ones that already arrived.</span></li>
      </ul>

      <section id="emails" className={s.section}>
        <div className={s.sectionHead}><h2>Add emails</h2><p>One-off packs, no subscription.</p></div>
        <TopupPicker />
      </section>

      <section id="plans" className={s.section}>
        <div className={s.sectionHead}><h2>Monthly plans</h2><p>Emails refilled every month and more projects, at the same price per email.</p></div>
        <PlanPicker />
      </section>

      <p className={s.foot}>
        Cancel any time from the receipt Stripe emails you; emails you&apos;ve paid for stay on your account. Questions about billing? <Link className="link" href="/book">Talk to us</Link>.
        {!account.ready.billing && loaded && <> Payments aren&apos;t switched on for this server yet ({PLANS.free.name} works without them).</>}
      </p>
    </div>
  );
}
