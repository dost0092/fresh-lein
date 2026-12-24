"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Icon } from "@/components/Icon";
import { checkout, usePlanRequest } from "@/components/app/Upgrade";
import { refreshAccount, useAccount } from "@/components/app/useAccount";
import { Field, Notice, Panel, Section, Sheet, sheet, type TocItem, WaitingRows } from "@/components/app/Sheet";
import { Tag } from "@/components/ui/kit";
import { Stamp, type StampName } from "@/components/post/Post";
import { CUSTOM, FREE_EMAILS, FREE_REPLIES, PAID_PLANS, peopleFor, PLANS, PRICE_PER_EMAIL, TOPUPS, usd, type PlanId, type TopupId } from "@/lib/plans";
import b from "@/components/app/billing.module.css";

const STAMP: Partial<Record<PlanId, StampName>> = { starter: "shop", growth: "mailboxes", scale: "office" };
const TOC: TocItem[] = [
  { id: "plan", label: "Your plan", icon: "billing" },
  { id: "emails", label: "Add emails", icon: "plus" },
  { id: "plans", label: "Monthly plans", icon: "upgrade" },
  { id: "rules", label: "How you pay", icon: "info" },
];

export default function Billing() {
  const { account, loaded, plan } = useAccount();
  const [returned, setReturned] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const [sent, setSent] = useState(false);
  const req = usePlanRequest();

  useEffect(() => {
    if (note) document.getElementById("checkout-error")?.focus();
  }, [note]);

  // Back from Stripe: the webhook adds the emails, usually within seconds.
  useEffect(() => {
    if (!new URLSearchParams(window.location.search).get("paid")) return;
    setReturned(true);
    const timers = [1500, 4000, 9000].map((ms) => setTimeout(refreshAccount, ms));
    return () => timers.forEach(clearTimeout);
  }, []);

  async function pay(body: { plan?: PlanId; topup?: TopupId }, key: string) {
    setBusy(key); setNote(""); setSent(false);
    if (req.on) {
      const problem = await req.ask(body.plan ? "plan" : "topup", (body.plan ?? body.topup)!);
      setBusy(null);
      if (problem) setNote(problem); else setSent(true);
      return;
    }
    const error = await checkout(body);
    if (!error) return; // A Stripe redirect is in progress.
    setNote(error);
    setBusy(null);
  }

  const free = account.plan === "free";
  const renews = account.renewsAt ? new Date(account.renewsAt).toLocaleDateString("en-US", { month: "long", day: "numeric" }) : null;
  // Rollovers and packs make the plan allowance an unreliable denominator.
  // Show the two measured quantities, including credits brought into this month.
  const total = account.sentThisMonth + account.balance;
  const off = !loaded || !account.signedIn || !account.ready.accounts;

  return (
    <Sheet title="Plan & billing" toc={TOC}
      sub={`${usd(PRICE_PER_EMAIL)} an email, on every plan.`}>

      {returned && <Notice onClose={() => setReturned(false)}>Your balance updates when Stripe confirms payment. If it hasn’t changed, check your receipt before paying again.</Notice>}
      {note && <div role="alert" tabIndex={-1} id="checkout-error"><Notice tone="warn" icon="alert" onClose={() => setNote("")}>{note}</Notice></div>}
      {sent && <Notice tone="ok" icon="success" onClose={() => setSent(false)}><b>Request sent.</b> We’ll email {account.email} to arrange payment, then add the emails to your account.</Notice>}
      {!sent && req.asked && req.on && <Notice icon="info">We have your request and will email {account.email} to arrange payment. Changed your mind? Pick another one below.</Notice>}
      {req.on && !req.asked && !sent && <Notice>Pick a plan or an email pack and we’ll email you to arrange payment. You aren’t charged here.</Notice>}
      {loaded && off && <Notice tone="warn" icon="alert">Sign in to change your plan. <Link className={b.contact} href="/book">Contact the team</Link> for help with billing.</Notice>}

      <Section id="plan" title="Your plan">
        {!loaded ? <WaitingRows rows={4} label="Loading your plan" /> : <Panel>
          <div className={b.head}>
            <span className={b.mark} aria-hidden="true"><Icon name={free ? "billing" : "upgrade"} size="md" /></span>
            <div>
              <b>{plan.name} plan</b>
              <small>{free ? `$${plan.price} · ${FREE_EMAILS} emails once` : `$${plan.price} per month · ${plan.emails.toLocaleString()} emails`}
                {!free && renews && ` · Refills ${renews}`}</small>
            </div>
            <a href="#plans" className="btn btn-ghost btn-sm">Compare plans</a>
          </div>
          <div className={b.usage}>
            <div className={b.legend}>
              <span><b>{account.balance.toLocaleString()}</b> emails left</span>
              <span><b>{account.sentThisMonth.toLocaleString()}</b> sent this month</span>
            </div>
            <div className={b.track} aria-hidden="true">
              <span style={{ width: total ? `${100 * account.balance / total}%` : "0%" }} />
            </div>
            <small>{account.balance ? "Unused emails carry over." : "Sending pauses when your balance reaches zero."}</small>
          </div>
          <Field label="Replies you can read" help={account.paid ? "Every reply is open." : "Buying a plan or email pack unlocks all replies."}>
            <span className={sheet.value}>{account.paid ? "All" : `${account.freeRepliesLeft} of ${FREE_REPLIES} free left`}</span>
          </Field>
          <Field label="Projects" help="One for each product, client or offer.">
            <span className={sheet.value}>{account.projects.length}<small>of {Number.isFinite(plan.projects) ? plan.projects : "unlimited"}</small></span>
          </Field>
          <Field label="Price per email" help="Same rate for all plans and packs.">
            <span className={sheet.value}>{usd(PRICE_PER_EMAIL)}</span>
          </Field>
        </Panel>}
      </Section>

      <Section id="emails" title="Add emails" note="One-time purchase">
        <Panel>
          {TOPUPS.map((t) => (
            <Field key={t.id} label={`${t.emails.toLocaleString()} emails`} help={`${usd(PRICE_PER_EMAIL)} each · about ${Math.round(t.emails / 30)} a day for a month`}>
              <span className={sheet.value}>${t.price}</span>
              <button aria-label={`${req.on ? "Request" : "Buy"} ${t.emails.toLocaleString()} emails for $${t.price}`} className="btn btn-ghost btn-sm" onClick={() => pay({ topup: t.id }, t.id)} disabled={busy !== null || off || req.isAsked("topup", t.id)}>
                {busy === t.id ? <Icon name="loader" size="sm" className="spin" /> : null}{req.isAsked("topup", t.id) ? "Requested" : req.on ? "Request" : "Buy"}
              </button>
            </Field>
          ))}
        </Panel>
      </Section>

      <Section id="plans" title="Monthly plans" note="Credits refill each month">
        <div className={b.plans}>
          {PAID_PLANS.map((id) => {
            const p = PLANS[id];
            const current = account.plan === id;
            return (
              <div key={id} className={b.plan} data-current={current || undefined}>
                <Stamp name={STAMP[id]!} className={b.stamp} />
                <div className={b.planText}>
                  <b>{p.name}{current && <Tag tone="ok">Current</Tag>}</b>
                  <small>{p.emails.toLocaleString("en-US")} emails a month, about {(Math.floor(peopleFor(p.emails) / 5) * 5).toLocaleString("en-US")} people with two follow-ups each</small>
                  <ul>{p.features.map((f) => <li key={f}><Icon name="check" size="xs" />{f}</li>)}</ul>
                </div>
                <div className={b.planSide}>
                  <span className={b.price}><b>${p.price}</b> / month</span>
                  {current
                    ? <span className={b.currentNote}>Your plan</span>
                    : !free && !req.on
                      ? <a className="btn btn-ghost btn-sm" href={`mailto:hello@freshlien.com?subject=Change%20my%20FreshLien%20plan%20to%20${p.name}`}>Request {p.name}</a>
                      : <button className={`btn btn-sm ${p.highlight ? "btn-signal" : "btn-ghost"}`} onClick={() => pay({ plan: id }, id)} disabled={busy !== null || off || req.isAsked("plan", id)}>
                        {busy === id ? <Icon name="loader" size="sm" className="spin" /> : null}{req.isAsked("plan", id) ? "Requested" : req.on ? "Request this plan" : `Choose ${p.name}`}
                      </button>}
                </div>
              </div>
            );
          })}
          <div className={b.plan}>
            <Stamp name="keys" className={b.stamp} />
            <div className={b.planText}>
              <b>{CUSTOM.name}</b>
              <small>{CUSTOM.tagline}</small>
              <ul>{CUSTOM.features.map((f) => <li key={f}><Icon name="check" size="xs" />{f}</li>)}</ul>
            </div>
            <div className={b.planSide}><Link href="/book" className="btn btn-ghost btn-sm">Book a call</Link></div>
          </div>
        </div>
      </Section>

      <Section id="rules" title="How you pay">
        <Panel>
          <Field label="Only sent emails count" help="One credit per email sent, follow-ups too. Finding people is free." />
          <Field label="When credits run out" help="Campaigns pause at zero and start again when you add emails." />
          <Field label="Cancel any time" help="Tell us and we stop the monthly refill. You keep what’s left.">
            <Link href="mailto:hello@freshlien.com?subject=FreshLien%20billing" className="btn btn-ghost btn-sm">Contact billing</Link>
          </Field>
        </Panel>
      </Section>
    </Sheet>
  );
}
