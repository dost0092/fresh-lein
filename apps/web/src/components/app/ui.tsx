"use client";

import { useCallback, useEffect, useState } from "react";
import { Tag, type TagTone } from "@/components/ui/kit";
import { sampleFor } from "@/lib/sample";
import { accountIsEmpty, rememberEmpty, SAMPLE_EVENT, sampleHidden, setSampleHidden, workspaceFetch } from "@/lib/sampleClient";
import { WORK_COOKIE, rememberCookie } from "@/lib/sidebar";
import type { CampaignStatus, Sourced } from "@/lib/types";
import s from "./app.module.css";

/** Marks a screen that is showing the fictional workspace. */
export function DemoBanner({ show, spaced, always }: { show: boolean; /** For pages that don’t space their children. */ spaced?: boolean; /** Also on wide screens, where the top bar already says “Sample data”. */ always?: boolean }) {
  if (!show) return null;
  return (
    <div className={s.demoBanner} data-spaced={spaced || undefined} data-always={always || undefined} role="note">
      <span className={s.demoTag}>Sample</span>
      <span>Made-up people, so you can look around. Nothing here sends.</span>
      <button type="button" className="btn btn-ghost btn-xs" onClick={() => setSampleHidden(true)}>Hide sample</button>
    </div>
  );
}

const STATUS: Record<CampaignStatus, [TagTone, string]> = {
  queued: ["warn", "Warming up"],
  setup: ["warn", "Warming up"],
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

/** Loads a list. An admin with no campaigns sees the labelled sample unless `sample` is false. */
export function useSourced<T>(url: string, { sample = true }: { sample?: boolean } = {}) {
  const [data, setData] = useState<T | null>(null);
  const [demo, setDemo] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true); setError("");
    try {
      const res = await workspaceFetch(url, { cache: "no-store" });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Couldn't load.");
      const src = json as Sourced<T>;
      const isCampaigns = url === "/api/campaigns";
      if (isCampaigns) rememberEmpty(Array.isArray(src.data) && src.data.length === 0);
      const hasOwn = Array.isArray(src.data) ? src.data.length > 0 : Number((src.data as { contacted?: number } | null)?.contacted) > 0;
      const example = sample && !hasOwn && !sampleHidden() ? sampleFor(url) : undefined;
      const shown = example !== undefined && await accountIsEmpty();
      if (isCampaigns) rememberCookie(WORK_COOKIE, hasOwn ? 1 : shown ? 2 : 0);
      if (shown) { setData(example as T); setDemo(true); }
      else { setData(src.data); setDemo(src.demo); }
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, [url, sample]);

  useEffect(() => {
    load();
    window.addEventListener(SAMPLE_EVENT, load);
    return () => window.removeEventListener(SAMPLE_EVENT, load);
  }, [load]);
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
  return b > 0 ? `${((a / b) * 100).toFixed(1)}%` : "None yet";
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
