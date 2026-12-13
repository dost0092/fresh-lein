"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Icon, IconTile } from "@/components/Icon";
import { Tag, type TagTone } from "@/components/ui/kit";
import type { CampaignStatus, Sourced } from "@/lib/types";
import s from "./app.module.css";

export function DemoBanner({ show }: { show: boolean }) {
  if (!show) return null;
  return (
    <div className={s.demoBanner} role="note">
      <IconTile name="info" size="sm" />
      <span><b>Demo data.</b> Nothing here is real until a sending provider is connected.</span>
      <Link href="/app/settings#sending" className="btn btn-ghost btn-xs">Connect sending provider <Icon name="arrow-right" size="sm" /></Link>
    </div>
  );
}

const STATUS: Record<CampaignStatus, [TagTone, string]> = {
  active: ["ok", "Live"],
  launching: ["neutral", "Finding leads"],
  review: ["warn", "Needs your approval"],
  paused: ["neutral", "Paused"],
  stopped: ["neutral", "Stopped"],
  failed: ["danger", "Needs attention"],
  draft: ["warn", "Draft"],
};

export function StatusBadge({ status, automatic }: { status: CampaignStatus; automatic?: boolean }) {
  if (status === "review" && automatic) return <Tag tone="neutral">Autopilot review</Tag>;
  const [tone, label] = STATUS[status];
  return <Tag tone={tone} live={status === "active"}>{label}</Tag>;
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

/** Full date for a title tooltip next to a relative time. */
export function fullDate(iso: string) {
  return new Date(iso).toLocaleString("en-US", { weekday: "short", month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" });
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
