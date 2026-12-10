import Link from "next/link";

// The mark: an F whose middle stroke ends in a dot, a reply landing. Brand indigo, reply orange.
export function LogoMark({ size = 24 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true" style={{ flex: "none" }}>
      <defs>
        <linearGradient id="fl-mark" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#5468bd" />
          <stop offset="1" stopColor="#2c3a80" />
        </linearGradient>
      </defs>
      <rect x="1" y="1" width="30" height="30" rx="9" fill="url(#fl-mark)" />
      <path d="M10 23.5V9h11" fill="none" stroke="#fff" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M10 16.2h6" fill="none" stroke="#fff" strokeWidth="3.4" strokeLinecap="round" />
      <circle cx="21.4" cy="16.2" r="2.5" fill="#f29a63" />
    </svg>
  );
}

export function Logo({ href = "/", size = 26 }: { href?: string; size?: number }) {
  return (
    <Link href={href} aria-label="FreshLien home" style={{ display: "inline-flex", alignItems: "center", gap: 10, fontWeight: 650, letterSpacing: "-0.045em", fontSize: 19, lineHeight: 1, color: "var(--fg)" }}>
      <LogoMark size={size} />
      <span>Fresh<span style={{ color: "var(--signal)" }}>Lien</span></span>
    </Link>
  );
}
