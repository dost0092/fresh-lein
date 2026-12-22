"use client";

import { SETUP_PROMISE, dueWord, overdue } from "@/lib/setup";
import type { Campaign } from "@/lib/types";
import { useAccount } from "./useAccount";
import { useSourced } from "./ui";
import type { TagTone } from "@/components/ui/kit";

/** Where this account's mailboxes stand, in one place, so Settings, Sending and Overview agree. */
export function useSetup(): { loading: boolean; tone: TagTone; tag: string; text: string } {
  const { account, loaded } = useAccount();
  const { data, loading } = useSourced<Campaign[]>("/api/campaigns", { sample: false });
  const list = data ?? [];
  const waiting = list.filter((c) => c.status === "queued" || c.status === "setup").sort((a, b) => (a.intake?.dueAt ?? "").localeCompare(b.intake?.dueAt ?? ""));
  if (!loaded || loading) return { loading: true, tone: "neutral", tag: "", text: "Checking…" };
  if (list.some((c) => c.status === "active") || account.ready.sending) return { loading: false, tone: "ok", tag: "Ready", text: "Your campaigns send from mailboxes we run and warm up for you." };
  if (waiting.length) return { loading: false, tone: "warn", tag: "Setting up", text: overdue(waiting[0].intake?.dueAt) ? "We are setting up your mailboxes. It’s taking a little longer than planned." : `We are setting up your mailboxes. Ready by ${dueWord(waiting[0].intake?.dueAt)}.` };
  return { loading: false, tone: "neutral", tag: "Not started", text: `We set up your mailboxes with your first campaign, ${SETUP_PROMISE}. Nothing for you to connect.` };
}
