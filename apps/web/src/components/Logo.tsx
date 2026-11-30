import Link from "next/link";

// The mark: a lit beacon — a solid square with a signal notch, readable at 16px.
export function LogoMark({ size = 22 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <rect x="1" y="1" width="22" height="22" rx="6" fill="var(--fg)" />
      <path d="M7 17V7h6.2a3.3 3.3 0 0 1 0 6.6H10" stroke="var(--bg)" strokeWidth="2.4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="16.6" cy="16.6" r="2.3" fill="var(--signal)" />
    </svg>
  );
}

export function Logo({ href = "/", size = 22 }: { href?: string; size?: number }) {
  return (
    <Link href={href} style={{ display: "inline-flex", alignItems: "center", gap: 9, fontWeight: 600, letterSpacing: "-0.035em", fontSize: 17 }}>
      <LogoMark size={size} />
      FreshLien
    </Link>
  );
}
