"use client";

import Link from "next/link";
import { useEffect } from "react";
import { Icon } from "@/components/Icon";

// Friendly full-page error for anything that throws while rendering.
export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => { console.error(error); }, [error]);
  return (
    <main style={{ minHeight: "70dvh", display: "grid", placeItems: "center", padding: 24, textAlign: "center" }}>
      <div style={{ display: "grid", gap: 18, justifyItems: "center", maxWidth: 460 }}>
        <span className="icon-tile icon-tile-lg"><Icon name="alert" size="xl" /></span>
        <h1 style={{ margin: 0, fontStretch: "112%", fontWeight: 640, fontSize: 44, lineHeight: 1, letterSpacing: "-0.04em" }}>This page failed to load.</h1>
        <p className="muted" style={{ margin: 0 }}>The problem is on our side. Your work is saved in this browser.</p>
        {error.digest && <code className="muted" style={{ fontSize: 12 }}>ref {error.digest}</code>}
        <div style={{ display: "flex", gap: 8 }}>
          <button className="btn btn-primary" onClick={reset}><Icon name="retry" size="md" /> Try again</button>
          <Link href="/" className="btn btn-outline">Home</Link>
        </div>
      </div>
    </main>
  );
}
