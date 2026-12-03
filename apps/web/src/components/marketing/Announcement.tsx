"use client";

import Link from "next/link";
import { useState } from "react";
import { Icon } from "@/components/Icon";
import { ANNOUNCEMENT } from "@/lib/announce";
import s from "./marketing.module.css";

// Rendered on the server so there's no layout shift. If it was dismissed before, the head
// script puts .fl-announce-off on <html> before paint and CSS collapses it instantly.
export function Announcement() {
  const [closed, setClosed] = useState(false);

  function dismiss() {
    setClosed(true);
    try { localStorage.setItem(ANNOUNCEMENT.key, "1"); } catch { /* storage unavailable */ }
  }

  return (
    <div className={`${s.announce} ${closed ? s.announceClosed : ""}`} role="region" aria-label="Announcement" inert={closed}>
      <div className={s.announceClip}>
        <div className={s.announceInner}>
          <p className={s.announceText}>
            <span>{ANNOUNCEMENT.lead}</span>
            <i aria-hidden="true">|</i>
            <span className={s.announceBody}>{ANNOUNCEMENT.body}</span>
            <i aria-hidden="true" className={s.announceBody}>|</i>
            <Link href={ANNOUNCEMENT.href} className={s.announceLink}>{ANNOUNCEMENT.cta} →</Link>
          </p>
          <button type="button" className={s.announceClose} onClick={dismiss} aria-label="Dismiss announcement">
            <Icon name="x" size="sm" />
          </button>
        </div>
      </div>
    </div>
  );
}
