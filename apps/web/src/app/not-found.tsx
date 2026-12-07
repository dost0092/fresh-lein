import Link from "next/link";
import { ArrowIcon } from "@/components/ArrowIcon";
import { Logo } from "@/components/Logo";

export const metadata = { title: "Not found", robots: { index: false } };

export default function NotFound() {
  return (
    <main className="dots" style={{ minHeight: "100dvh", display: "grid", gridTemplateRows: "auto 1fr", padding: "24px 24px 48px" }}>
      <div style={{ maxWidth: 1200, width: "100%", margin: "0 auto" }}><Logo /></div>
      <div style={{ display: "grid", placeItems: "center", textAlign: "center" }}>
        <div style={{ display: "grid", gap: 20, justifyItems: "center", maxWidth: 520 }}>
          <span className="eyebrow-brand">Error 404</span>
          <h1 style={{ margin: 0, fontFamily: "var(--font-serif)", fontWeight: 400, fontSize: "clamp(96px, 18vw, 200px)", lineHeight: .9, letterSpacing: "-0.05em" }}>Lost.</h1>
          <p className="lead" style={{ maxWidth: 420 }}>This page isn’t on the map. The link may be old, or the address has a typo.</p>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", justifyContent: "center" }}>
            <Link href="/" className="btn btn-signal btn-lg">Back home <ArrowIcon size={11} /></Link>
            <Link href="/app" className="btn btn-outline btn-lg">Open workspace</Link>
          </div>
        </div>
      </div>
    </main>
  );
}
