import Link from "next/link";
import { Stamp, type StampName } from "@/components/post/Post";
import { CUSTOM, FREE_EMAILS, PAID_PLANS, peopleFor, PLANS, PRICE_PER_EMAIL, usd } from "@/lib/plans";
import s from "./pricing.module.css";

// The plan we'd point most people to. Not a popularity claim: there's no usage data to back one yet.
const RECOMMENDED = "growth";
const STAMP: Record<string, StampName> = { starter: "shop", growth: "mailboxes", scale: "office" };
const n = (x: number) => x.toLocaleString("en-US");

/** Sending an email costs postage, so each price is a stamp. */
export function Prices() {
  const cents = Math.round(PRICE_PER_EMAIL * 100);
  const signup = `/signup?${new URLSearchParams({ next: "/app/billing#plans" })}`;
  return (
    <div className={s.pricing}>
      <div className={`container ${s.top}`}>
        <h1>{cents}¢ an email.</h1>
        <div>
          <p>That covers finding the person, writing to them and sorting the reply. Same price on every plan, and unused emails carry over.</p>
          <p className={s.free}><Link href="/signup" className="btn btn-primary btn-lg">Send {FREE_EMAILS} emails free</Link><span>No card needed.</span></p>
        </div>
      </div>
      <div className={`container ${s.plans}`}>
        {PAID_PLANS.map(id => {
          const p = PLANS[id];
          return (
            <article key={id} className={s.plan}>
              <Stamp name={STAMP[id]} value={n(p.emails)} className={s.stamp} />
              <h2>{p.name}{id === RECOMMENDED && <small>Our pick</small>}</h2>
              <p className={s.price}><b>{usd(p.price)}</b>a month</p>
              <p className={s.fit}>{n(p.emails)} emails. Enough to write to about {n(Math.floor(peopleFor(p.emails) / 5) * 5)} people and follow up twice.</p>
              <Link href={signup} className={`btn btn-lg ${id === RECOMMENDED ? "btn-primary" : "btn-ghost"}`}>Choose {p.name}</Link>
              <ul>{p.features.map(f => <li key={f}>{f}</li>)}</ul>
            </article>
          );
        })}
        <article className={s.plan}>
          <Stamp name="keys" value="More" className={s.stamp} />
          <h2>{CUSTOM.name}</h2>
          <p className={s.price}><b>Let’s talk</b></p>
          <p className={s.fit}>{CUSTOM.tagline}</p>
          <Link href="/book" className="btn btn-lg btn-ghost">Book a call</Link>
          <ul>{CUSTOM.features.map(f => <li key={f}>{f}</li>)}</ul>
        </article>
      </div>
    </div>
  );
}
