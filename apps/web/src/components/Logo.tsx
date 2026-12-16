import Link from "next/link";

// Use a separate SVG so hidden copies of the logo cannot shadow its gradient IDs.
export function LogoMark({ size = 24, mono = false }: { size?: number; mono?: boolean }) {
  const plane = "url(/freshlien-plane.svg) center / contain no-repeat";
  return (
    <span aria-hidden="true" style={{
      display: "inline-block", width: size, height: size, flex: "none",
      ...(mono ? { backgroundColor: "currentColor", mask: plane, WebkitMask: plane } : { background: plane }),
    }} />
  );
}

export function Wordmark({ size = 18 }: { size?: number }) {
  const mask = "url(/freshlien-word.svg) center / contain no-repeat";
  return (
    <span role="img" aria-label="FreshLien" style={{
      display: "inline-block", width: size * 4.36, height: size, flex: "none",
      backgroundColor: "var(--fg)", mask, WebkitMask: mask,
    }} />
  );
}

export function Logo({ href = "/", size = 26, onNavigate }: { href?: string; size?: number; onNavigate?: () => void }) {
  return (
    <Link href={href} onClick={onNavigate} aria-label="FreshLien home" style={{ display: "inline-flex", alignItems: "center", gap: size * 0.12 }}>
      <LogoMark size={Math.round(size * 1.26)} />
      <Wordmark size={Math.round(size * 0.78)} />
    </Link>
  );
}
