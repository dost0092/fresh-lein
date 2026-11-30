import Link from "next/link";
import { Logo } from "@/components/Logo";

export const metadata = { title: "Not found" };

export default function NotFound() {
  return (
    <main className="dots" style={{ minHeight: "100dvh", display: "grid", placeItems: "center", padding: 24 }}>
      <div style={{ display: "grid", gap: 16, justifyItems: "center", textAlign: "center", maxWidth: 420, background: "var(--bg-2)", border: "1px solid var(--line)", borderRadius: 12, padding: "36px 28px" }}>
        <Logo />
        <span className="label-mono">Error 404</span>
        <h1 style={{ margin: 0, fontSize: 28, letterSpacing: "-0.04em", fontWeight: 600 }}>This page doesn’t exist</h1>
        <p className="muted" style={{ margin: 0, fontSize: 14 }}>The link may be old, or the address has a typo.</p>
        <div style={{ display: "flex", gap: 8 }}>
          <Link href="/app" className="btn btn-signal btn-sm">Open workspace</Link>
          <Link href="/" className="btn btn-ghost btn-sm">Home</Link>
        </div>
      </div>
    </main>
  );
}
