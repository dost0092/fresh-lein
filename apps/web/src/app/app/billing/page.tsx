"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Icon } from "@/components/Icon";
import { checkout } from "@/components/app/Upgrade";
import { refreshAccount, useAccount } from "@/components/app/useAccount";
import { Field, Lead, Notice, Panel, Section, Sheet, sheet, type TocItem } from "@/components/app/Sheet";
import { Tag } from "@/components/ui/kit";
import { FREE_EMAILS, FREE_REPLIES, PAID_PLANS, PLANS, PRICE_PER_EMAIL, TOPUPS, usd, type PlanId, type TopupId } from "@/lib/plans";
import b from "@/components/app/billing.module.css";

const TOC: TocItem[] = [
  { id: "plan", label: "Your plan", icon: "billing" },
  { id: "emails", label: "Add emails", icon: "plus" },
  { id: "plans", label: "Monthly plans", icon: "upgrade" },
  { id: "rules", label: "How you pay", icon: "info" },
];

export default function Billing() {
  const { account, loaded, plan } = useAccount();
  const [paid, setPaid] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [note, setNote] = useState("");

  // Back from Stripe: the webhook adds the emails, usually within seconds.
  useEffect(() => {
    if (!new URLSearchParams(window.location.search).get("paid")) return;
    setPaid(true);
    const timers = [1500, 4000, 9000].map((ms) => setTimeout(refreshAccount, ms));
    return () => timers.forEach(clearTimeout);
  }, []);

  async function pay(body: { plan?: PlanId; topup?: TopupId }, key: string) {
    setBusy(key); setNote("");
    setNote(await checkout(body));
    setBusy(null);
  }

  const free = account.plan === "free";
  const renews = account.renewsAt ? new Date(account.renewsAt).toLocaleDateString("en-US", { month: "long", day: "numeric" }) : null;
  const monthly = free ? FREE_EMAILS : plan.emails;
  const of = Math.max(monthly, account.balance, 1);
  const days = account.sentThisMonth > 0 ? Math.round(account.balance / Math.max(1, account.sentThisMonth / Math.max(1, new Date().getDate()))) : null;
  const off = loaded && !account.ready.billing;

  return (
    <Sheet title="Plan & billing" toc={TOC}
      sub={`You pay for emails sent, ${usd(PRICE_PER_EMAIL)} each. Finding people, writing, follow-ups, the inbox and drafted answers are included.`}>

      {paid && <Notice tone="ok" icon="success" onClose={() => setPaid(false)}>Payment received. Your emails are added as soon as it confirms, and paused campaigns start again on their own.</Notice>}
      {note && <Notice tone="warn" icon="alert" onClose={() => setNote("")}>{note}</Notice>}

      <Section id="plan" title="Your plan">
        <Panel>
          <div className={sheet.cardHead}>
            <span className={b.mark} data-plan={account.plan} aria-hidden="true"><Icon name={free ? "billing" : "upgrade"} size="md" /></span>
            <div>
              <b>{plan.name} plan {!free && <Tag tone="ok">Active</Tag>}</b>
              <small>{plan.price ? `$${plan.price} a month` : "$0, no card"} · {renews ? `refills on ${renews}` : free ? `${FREE_EMAILS} emails, once` : "refills every month"}</small>
            </div>
            <a href="#plans" className="btn btn-ghost btn-sm">{free ? "Choose a plan" : "Change plan"}</a>
          </div>
          <Field label="Emails left" help={`${account.sentThisMonth.toLocaleString()} sent this month${days !== null ? ` · about ${days} days left at this pace` : ""}. Unused emails carry over.`}>
            <span className={sheet.meter} aria-hidden="true"><i style={{ width: `${Math.min(100, (account.balance / of) * 100)}%` }} data-low={account.balance < of * 0.15 || undefined} /></span>
            <span className={sheet.value}>{loaded ? account.balance.toLocaleString() : "–"}<small>of {of.toLocaleString()}</small></span>
          </Field>
          <Field label="Replies you can read" help={account.paid ? "Every reply is open." : "Any plan or email pack opens all of them, including ones already in."}>
            <span className={sheet.value}>{account.paid ? "All" : `${account.freeRepliesLeft} of ${FREE_REPLIES} free`}</span>
          </Field>
          <Field label="Projects" help="One per company, fund or listing you run outreach for.">
            <span className={sheet.value}>{account.projects.length}<small>of {Number.isFinite(plan.projects) ? plan.projects : "unlimited"}</small></span>
          </Field>
          <Field label="Price per email" help="The same on every plan and every pack.">
            <span className={sheet.value}>{usd(PRICE_PER_EMAIL)}</span>
          </Field>
        </Panel>
      </Section>

      <Section id="emails" title="Add emails" note="one-off, never expire">
        <Panel>
          {TOPUPS.map((t) => (
            <Field key={t.id} label={`${t.emails.toLocaleString()} emails`} help={`${usd(PRICE_PER_EMAIL)} each · about ${Math.round(t.emails / 30)} a day for a month`}>
              <span className={sheet.value}>${t.price}</span>
              <button className="btn btn-ghost btn-sm" onClick={() => pay({ topup: t.id }, t.id)} disabled={busy !== null || off}>
                {busy === t.id ? <Icon name="loader" size="sm" className="spin" /> : null}Buy
              </button>
            </Field>
          ))}
        </Panel>
      </Section>

      <Section id="plans" title="Monthly plans" note="emails refill every month">
        <div className={b.plans}>
          {PAID_PLANS.map((id) => {
            const p = PLANS[id];
            const current = account.plan === id;
            return (
              <div key={id} className={b.plan} data-current={current || undefined}>
                <Lead icon={id === "starter" ? "user" : id === "growth" ? "launch" : "company"} tone={current ? "ok" : p.highlight ? "signal" : undefined} />
                <div className={b.planText}>
                  <b>{p.name}{p.highlight && !current && <span className={b.best}>Best value</span>}{current && <Tag tone="ok">Current</Tag>}</b>
                  <small>{p.tagline}</small>
                  <ul>{p.features.map((f) => <li key={f}><Icon name="check" size="xs" />{f}</li>)}</ul>
                </div>
                <div className={b.planSide}>
                  <span className={b.price}><b>${p.price}</b> / month</span>
                  {current
                    ? <span className={b.currentNote}>Your plan</span>
                    : <button className={`btn btn-sm ${p.highlight ? "btn-signal" : "btn-ghost"}`} onClick={() => pay({ plan: id }, id)} disabled={busy !== null || off}>
                        {busy === id ? <Icon name="loader" size="sm" className="spin" /> : null}Choose {p.name}
                      </button>}
                </div>
              </div>
            );
          })}
          {off && <div className={sheet.cardFoot}><span>Payments aren&apos;t switched on for this server yet. The free plan works without them.</span></div>}
        </div>
      </Section>

      <Section id="rules" title="How you pay">
        <Panel>
          <Field label="Only sent emails count" help="People found but never emailed cost nothing. Follow-ups are part of the same email." />
          <Field label="Never a surprise" help="At zero, campaigns pause. They resume on their own when you add emails." />
          <Field label="Cancel any time" help="From the receipt Stripe emails you. Emails you've paid for stay on your account.">
            <Link href="/book" className="btn btn-ghost btn-sm">Talk to us</Link>
          </Field>
        </Panel>
      </Section>
    </Sheet>
  );
}
