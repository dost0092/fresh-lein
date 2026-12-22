"use client";

import Link from "next/link";
import { useEffect } from "react";
import { Icon } from "@/components/Icon";
import s from "./landing.module.css";

export function TryIt() {
  useEffect(() => {
    // Old campaign links used fragments, which never reach server redirects.
    const forward = () => {
      if (location.hash === "#try" || location.hash === "#start") location.replace("/demo");
    };
    forward();
    window.addEventListener("hashchange", forward);
    return () => window.removeEventListener("hashchange", forward);
  }, []);

  return (
    <section className={s.tryBand}>
      <div className={`container ${s.tryGrid}`}>
        <div className={s.tryCopy}>
          <p className={s.tryEyebrow}>Live demo</p>
          <h2 className="h-section">Leave with your first campaign plan.</h2>
          <p>Bring your website or tell us what you sell. In 30 minutes, we’ll choose a buyer group, draft your first email and set a daily limit together.</p>
          <ul className={s.tryFacts}>
            <li><b><Icon name="clock" />30 minutes</b><span>with the founder</span></li>
            <li><b><Icon name="calendar" />Pick a time</b><span>in your time zone</span></li>
            <li><b><Icon name="shield" />Nothing sends</b><span>until you approve</span></li>
          </ul>
          <Link href="/demo" className={`btn ${s.btnInvert} ${s.ctaBtn}`}>Book a demo <Icon name="calendar" /></Link>
        </div>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className={s.demoPhoto} src="/photos/sales.webp" width={1400} height={1050} loading="lazy" alt="A sales professional taking a call at his desk" />
      </div>
    </section>
  );
}
