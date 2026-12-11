import Link from "next/link";

// The mark: an orbit that never quite closes, and a reply landing in the gap.
// The work goes round on its own; what comes back is the one bright thing.
// Solid fills only: a gradient id breaks when the first copy sits inside a hidden element.
export function LogoMark({ size = 24, mono = false }: { size?: number; mono?: boolean }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true" style={{ flex: "none" }}>
      <rect x="0.5" y="0.5" width="31" height="31" rx="8.5" fill={mono ? "currentColor" : "#1b2250"} />
      <path d="M9 1h14a8 8 0 0 1 8 8v4H1V9a8 8 0 0 1 8-8z" fill="#fff" fillOpacity={mono ? 0 : 0.06} />
      <rect x="0.5" y="0.5" width="31" height="31" rx="8.5" fill="none" stroke="#fff" strokeOpacity=".12" />
      <circle cx="16" cy="16" r="7.5" fill="none" stroke="#fff" strokeWidth="3.1" strokeLinecap="round" strokeDasharray="37 10.12" />
      <circle cx="21.83" cy="11.28" r="2.3" fill={mono ? "#fff" : "#f29a63"} />
    </svg>
  );
}

export function Wordmark({ size = 18 }: { size?: number }) {
  return <span style={{ fontWeight: 620, letterSpacing: "-0.035em", fontSize: size, lineHeight: 1, color: "var(--fg)" }}>FreshLien</span>;
}

export function Logo({ href = "/", size = 26 }: { href?: string; size?: number }) {
  return (
    <Link href={href} aria-label="FreshLien home" style={{ display: "inline-flex", alignItems: "center", gap: 9 }}>
      <LogoMark size={size} />
      <Wordmark size={Math.round(size * 0.7)} />
    </Link>
  );
}
