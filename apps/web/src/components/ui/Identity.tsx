"use client";

import { useState } from "react";
import s from "./identity.module.css";

// Real things, never stand-ins: a company's own logo, a country's flag, a person's photo.
// Each falls back to a quiet monogram when the real thing isn't there.

/** "https://www.acme.com/about" or "jane@acme.com" → "acme.com". */
export function domainOf(input?: string | null): string {
  if (!input) return "";
  const v = input.trim().toLowerCase();
  const at = v.lastIndexOf("@");
  const host = at >= 0 ? v.slice(at + 1) : v.replace(/^[a-z]+:\/\//, "").split(/[/?#]/)[0];
  const d = host.replace(/^www\./, "").replace(/:\d+$/, "");
  return /^[a-z0-9.-]+\.[a-z]{2,}$/.test(d) ? d : "";
}

/** Webmail domains say nothing about where someone works. */
const PERSONAL = new Set(["gmail.com", "googlemail.com", "yahoo.com", "outlook.com", "hotmail.com", "icloud.com", "me.com", "aol.com", "proton.me", "protonmail.com", "live.com", "msn.com"]);
export const workDomain = (email?: string | null) => { const d = domainOf(email); return d && !PERSONAL.has(d) && !d.endsWith(".example") ? d : ""; };

function initials(name: string) {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]?.toUpperCase()).join("") || "?";
}
function tint(name: string) {
  let h = 0;
  for (const c of name) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return String(h % 5);
}

/** A company's logo, from its website or a work email. */
export function CompanyLogo({ domain, name = "", size = 28, square = true }: { domain?: string; name?: string; size?: number; square?: boolean }) {
  // Reserved .example hosts have no logo to look up.
  const d = domainOf(domain).replace(/^.*\.example$/, "");
  const [failed, setFailed] = useState(false);
  const style = { width: size, height: size, borderRadius: square ? Math.round(size * 0.26) : "50%" };
  if (!d || failed) {
    const label = name || domainOf(domain) || "?";
    return <span className={s.mono} data-tint={tint(label)} style={{ ...style, fontSize: Math.round(size * 0.4) }} aria-hidden>{label.replace(/^the\s+/i, "")[0]?.toUpperCase()}</span>;
  }
  return (
    <span className={s.logo} style={style}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={`/api/logo?d=${encodeURIComponent(d)}`} alt="" width={size} height={size} loading="lazy" onError={() => setFailed(true)} />
    </span>
  );
}

/** A person: their photo if we have one, else initials, with their company's logo pinned to the corner. */
export function Person({ name, photo, company, size = 32 }: { name: string; photo?: string; company?: string; size?: number }) {
  const [failed, setFailed] = useState(false);
  const badge = Math.max(14, Math.round(size * 0.46));
  return (
    <span className={s.person} style={{ width: size, height: size }}>
      {photo && !failed
        // eslint-disable-next-line @next/next/no-img-element
        ? <img className={s.photo} src={photo} alt="" width={size} height={size} referrerPolicy="no-referrer" onError={() => setFailed(true)} />
        : <span className={s.ini} data-tint={tint(name)} style={{ fontSize: Math.round(size * 0.36) }} aria-hidden>{initials(name)}</span>}
      {company && <span className={s.badge} style={{ width: badge, height: badge }}><CompanyLogo domain={company} size={badge - 4} /></span>}
    </span>
  );
}

const REGIONS: Record<string, string[]> = {
  gcc: ["ae", "sa", "qa"], europe: ["eu"], worldwide: [],
};

/** A market as its flag(s). Unknown or worldwide markets get a globe. */
export function Flag({ market, size = 18 }: { market: string; size?: number }) {
  const m = market.trim();
  const [failedMarket, setFailedMarket] = useState<string | null>(null);
  const codes = REGIONS[m.toLowerCase()] ?? (/^[a-z]{2}$/i.test(m) ? [m.toLowerCase()] : []);
  const h = Math.round(size * 0.72);
  if (!codes.length || failedMarket === m) {
    return (
      <svg className={s.globe} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden>
        <circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3c2.5 2.6 3.7 5.6 3.7 9s-1.2 6.4-3.7 9c-2.5-2.6-3.7-5.6-3.7-9S9.5 5.6 12 3z" />
      </svg>
    );
  }
  return (
    <span className={s.flags} aria-hidden>
      {codes.map((c) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img key={c} onError={() => setFailedMarket(m)} className={s.flag} src={`https://flagcdn.com/${c}.svg`} alt="" width={size} height={h} style={{ width: size, height: h }} />
      ))}
    </span>
  );
}
