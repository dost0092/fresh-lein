"use client";

import { useCallback, useEffect, useState } from "react";
import { FlaskConical } from "lucide-react";
import type { CampaignStatus, Sourced } from "@/lib/types";
import s from "./app.module.css";

export function DemoBanner({ show }: { show: boolean }) {
  if (!show) return null;
  return (
    <div className={s.demoBanner}>
      <FlaskConical size={15} />
      <span><b>Demo data.</b> Connect your sending provider to see live campaigns — nothing here is real.</span>
    </div>
  );
}

export function StatusBadge({ status }: { status: CampaignStatus }) {
  const map: Record<CampaignStatus, [string, string]> = {
    active: ["badge-signal", "Live"],
    launching: ["badge-blue", "Launching"],
    paused: ["", "Paused"],
    stopped: ["", "Stopped"],
    failed: ["badge-red", "Needs attention"],
    draft: ["badge-amber", "Draft"],
  };
  const [cls, label] = map[status];
  return <span className={`badge ${cls}`}>{status === "active" && <span className="dot dot-live" />}{label}</span>;
}

export function useSourced<T>(url: string) {
  const [data, setData] = useState<T | null>(null);
  const [demo, setDemo] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true); setError("");
    try {
      const res = await fetch(url, { cache: "no-store" });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Couldn't load.");
      const src = json as Sourced<T>;
      setData(src.data); setDemo(src.demo);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, [url]);

  useEffect(() => { load(); }, [load]);
  return { data, demo, error, loading, reload: load, setData };
}

export function timeAgo(iso: string) {
  const m = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (m < 1) return "now";
  if (m < 60) return `${m}m`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h}h`;
  return `${Math.round(h / 24)}d`;
}

export function pct(a: number, b: number) {
  return b > 0 ? `${((a / b) * 100).toFixed(1)}%` : "—";
}

export function downloadFile(name: string, content: string, type = "text/csv") {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const a = document.createElement("a");
  a.href = url; a.download = name; a.click();
  URL.revokeObjectURL(url);
}

export function toCsv(head: string[], rows: (string | number | undefined)[][]) {
  const esc = (v: string | number | undefined) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  return [head.map(esc).join(","), ...rows.map((r) => r.map(esc).join(","))].join("\n");
}
