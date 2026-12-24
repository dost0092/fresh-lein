"use client";

import Link from "next/link";
import { useState } from "react";
import { RollingNumber } from "./RollingNumber";
import { FREE_EMAILS, PLAN_ORDER, PLANS, PRICE_PER_EMAIL, quote, usd, type PlanId } from "@/lib/plans";
import type { DoorName } from "@/lib/doorArt";
import s from "./pricing.module.css";

// The plan we'd point most people to. Not a popularity claim: there's no usage data to back one yet.
const RECOMMENDED = "growth";
// Each plan's size gets a labelled stop, and sits on the slider so it fits exactly.
const TICKS: [number, string][] = [[0, "100"], [1, "500"], [4, "2,000"], [7, "5,000"], [11, "20,000"]];
const STEPS = [100, 500, 1000, 1500, 2000, 3000, 4000, 5000, 7500, 10000, 15000, 20000];
const STAMP: Record<PlanId, { door: DoorName; ground: string }> = {
  free: { door: "pink", ground: "#9fd0c4" }, starter: { door: "navy", ground: "#f0b48f" },
  growth: { door: "signal", ground: "#ffd21f" }, scale: { door: "mint", ground: "#24408e" },
};

/** Sending an email costs postage, so each plan is a stamp. The slider postmarks the one that fits. */
export function PricingDial() {
  const [i, setI] = useState(4);
  const volume = STEPS[i];
  const q = quote(volume);
  const cents = Math.round(PRICE_PER_EMAIL * 100);

  return (
    <div className={s.pricing}>
      <div className={`container ${s.top}`}>
        <div>
          <h1>{cents}¢ an email.</h1>
          <p>Finding the person, writing to them and sorting the reply are included. A follow-up counts as an email. Your first {FREE_EMAILS} are free, no card.</p>
        </div>
        <div className={s.dial}>
          <label htmlFor="volume">How many emails a month?</label>
          <div className={s.sum}>
            <b><RollingNumber value={volume.toLocaleString("en-US")} rank={i} /></b>
            <span><RollingNumber value={q.total ? usd(q.total) : "Free"} rank={q.total} />{q.total > 0 && <small>/ month</small>}</span>
          </div>
          <input id="volume" className="range" type="range" min={0} max={STEPS.length - 1} value={i} onChange={e => setI(Number(e.target.value))} aria-valuetext={`${volume.toLocaleString("en-US")} emails, ${q.total ? `${usd(q.total)} a month` : "free"}`} />
          <div className={s.ticks}>
            {TICKS.map(([at, label]) => <button key={at} type="button" onClick={() => setI(at)} data-on={at === i || undefined} aria-label={`${label} emails`} style={{ left: `${(at / (STEPS.length - 1)) * 100}%` }}>{label}</button>)}
          </div>
          <p>{q.extra ? `${q.plan.name} plus ${q.extra.toLocaleString("en-US")} extra emails.` : q.total ? `${q.plan.name} covers it.` : "Free covers it, once."} Unused paid emails carry over.</p>
        </div>
      </div>

      <div className={`container ${s.plans}`}>
        {PLAN_ORDER.map(id => {
          const p = PLANS[id];
          const on = q.plan.id === id;
          return (
            <article key={id} className={s.plan} data-on={on || undefined}>
              <div className={s.stampWrap} aria-hidden="true">
                <div className={s.stamp}>
                  <div className={s.art} style={{ background: STAMP[id].ground, color: id === "scale" ? "#fff" : "#14171c" }}>
                    <b>{p.emails.toLocaleString("en-US")}</b>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={`/photos/doors/${STAMP[id].door}.webp`} alt="" />
                    <span>FreshLien</span>
                  </div>
                </div>
                <svg className={s.mark} viewBox="0 0 210 110" fill="none" stroke="#14171c" strokeWidth="2.6">
                  <circle cx="55" cy="55" r="50" /><circle cx="55" cy="55" r="36" />
                  <path d="M112 22q12-9 24 0t24 0 24 0 24 0M112 44q12-9 24 0t24 0 24 0 24 0M112 66q12-9 24 0t24 0 24 0 24 0M112 88q12-9 24 0t24 0 24 0 24 0" />
                  <text x="55" y="51" textAnchor="middle" fill="#14171c" stroke="none" fontSize="17" fontWeight="650">Your</text>
                  <text x="55" y="70" textAnchor="middle" fill="#14171c" stroke="none" fontSize="17" fontWeight="650">plan</text>
                </svg>
              </div>
              <h2>{p.name}{id === RECOMMENDED && <small>Recommended</small>}</h2>
              <p className={s.price}><b>{usd(p.price)}</b>{p.price ? "a month" : "once"}</p>
              <p className={s.fit}>{p.tagline}</p>
              <Link href={id === "free" ? "/signup" : `/signup?${new URLSearchParams({ next: "/app/billing#plans" })}`} className={`btn btn-lg ${on ? "btn-primary" : "btn-ghost"}`}>{id === "free" ? "Start free" : `Choose ${p.name}`}</Link>
              <ul>{p.features.map(f => <li key={f}>{f}</li>)}</ul>
            </article>
          );
        })}
      </div>
    </div>
  );
}
