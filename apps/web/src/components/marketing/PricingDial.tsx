"use client";

import Link from "next/link";
import { useState } from "react";
import { Icon } from "@/components/Icon";
import { ArrowIcon } from "@/components/ArrowIcon";
import { RollingNumber } from "./RollingNumber";
import { PLAN_ORDER, PLANS, PRICE_PER_EMAIL, quote, usd } from "@/lib/plans";
import styles from "./marketing.module.css";

// Log-ish scale so the dial feels good from 5 to 25,000.
// The plan we'd point most people to. Not a popularity claim: there's no usage data to back one yet.
const RECOMMENDED = "growth";

// Each plan's size gets a labelled stop under the dial.
const TICKS: [number, string][] = [[0, "Free"], [1, "500"], [4, "2,000"], [7, "5,000"], [11, "20,000"]];

// Plan sizes sit on the dial so each plan has a stop where it fits exactly.
const STEPS = [100, 500, 1000, 1500, 2000, 3000, 4000, 5000, 7500, 10000, 15000, 20000];

export function PricingDial() {
  const [i, setI] = useState(4);
  const volume = STEPS[i];
  const q = quote(volume);

  return (
    <div>
      <div className={styles.dial}>
        <div className={styles.dialTop}>
          <div>
            <div className="label-mono" style={{ marginBottom: 10 }}>Emails per month</div>
            <div className={styles.dialNum}><RollingNumber value={volume.toLocaleString()} rank={i} /><small>emails</small></div>
          </div>
          <div className={styles.dialQuote}>
            <div className="label-mono" style={{ marginBottom: 8 }}>{q.total === 0 ? `Free · ${q.plan.emails} emails, once` : q.extra ? `${q.plan.name} + ${q.extra.toLocaleString()} extra emails` : volume < q.plan.emails ? `${q.plan.name} · includes ${q.plan.emails.toLocaleString()}` : q.plan.name}</div>
            <b><RollingNumber value={q.total === 0 ? "Free" : `$${q.total.toLocaleString()}`} rank={q.total} /></b>{q.total > 0 && <span className="muted"> / month</span>}
          </div>
        </div>
        <input className="range" type="range" min={0} max={STEPS.length - 1} value={i} onChange={(e) => setI(Number(e.target.value))} aria-label="Emails per month" aria-valuetext={`${volume.toLocaleString()} emails`} />
        <div className={styles.dialTicks}>
          {TICKS.map(([at, label]) => (
            <button key={at} type="button" onClick={() => setI(at)} data-on={at === i || undefined}
              style={{ left: `${(at / (STEPS.length - 1)) * 100}%` }}>{label}</button>
          ))}
        </div>
        <p className="muted" style={{ margin: 0, fontSize: 13 }}>Each email sent costs {usd(PRICE_PER_EMAIL)}, including follow-ups. Research, writing and reply management are included. Unused paid emails carry over.</p>
      </div>

      <div className={styles.plans} data-reveal-group>
        {PLAN_ORDER.map((id) => {
          const p = PLANS[id];
          const on = q.plan.id === id;
          return (
            <div key={id} className={`${styles.plan} ${on ? styles.planOn : ""} ${id === RECOMMENDED ? styles.planRec : ""}`}>
              <div className={styles.planTop}>
                <span className="label-mono">{p.name}</span>
                <span className={styles.planBadges}>
                  {on && <span className="badge badge-signal">
                    {q.extra ? `+${q.extra.toLocaleString()} extra` : id === "free" ? "One time" : "Your volume"}
                  </span>}
                  {id === RECOMMENDED && <span className={styles.recPill}>Recommended</span>}
                </span>
              </div>
              <div className={styles.price}><b>${p.price}</b><small>{p.price ? "/ month" : `${p.emails} emails`}</small></div>
              <p className="muted" style={{ margin: "0 0 20px", fontSize: 14 }}>{on && q.extra ? `${usd(q.total)} per month with ${q.extra.toLocaleString()} extra emails.` : p.tagline}</p>
              <Link href={`/demo?${new URLSearchParams({ note: id === "free" ? "Interested in the first 100 free emails." : `Interested in the ${p.name} plan (${(on ? volume : p.emails).toLocaleString()} emails a month).` })}`} className={`btn ${on ? "btn-signal" : "btn-ghost"}`} style={{ width: "100%", marginBottom: 22 }}>
                {id === "free" ? "Book a demo" : `Discuss ${p.name}`} <ArrowIcon />
              </Link>
              <ul className={styles.planList}>
                {p.features.map((f) => <li key={f}><Icon name="check" size="xs" />{f}</li>)}
              </ul>
            </div>
          );
        })}
      </div>
    </div>
  );
}
