import "server-only";

import { canOpenReply } from "./billing";
import { BOOKING } from "./booking";
import { supabaseAdmin } from "./supabase/server";

// Integrations that act on events: Slack alerts and a generic webhook when someone replies.
// Free accounts past their open replies get the alert without who it's from, the same as the inbox.

export type IntegrationKind = "slack" | "webhook" | "booking";
export type IntegrationRow = { kind: IntegrationKind; config: Record<string, string>; enabled: boolean; last_ok_at: string | null; last_error: string | null };

/** Only https URLs on public hosts. Slack must be an incoming-webhook URL. */
export function validUrl(kind: IntegrationKind, raw: string): string | null {
  let u: URL;
  try { u = new URL(raw.trim()); } catch { return null; }
  if (u.protocol !== "https:") return null;
  if (/^(localhost|127\.|10\.|192\.168\.|169\.254\.|0\.)/.test(u.hostname) || u.hostname.endsWith(".local") || u.hostname.endsWith(".internal")) return null;
  if (kind === "slack" && u.hostname !== "hooks.slack.com") return null;
  return u.toString();
}

export async function listIntegrations(ownerId: string): Promise<IntegrationRow[]> {
  const db = supabaseAdmin();
  if (!db) return [];
  const { data } = await db.from("integrations").select("kind, config, enabled, last_ok_at, last_error").eq("owner_id", ownerId);
  return (data ?? []) as IntegrationRow[];
}

export async function bookingLink(ownerId: string): Promise<string> {
  const rows = await listIntegrations(ownerId);
  const b = rows.find((r) => r.kind === "booking" && r.enabled);
  return b?.config.url ?? "";
}

async function post(url: string, body: unknown): Promise<string | null> {
  try {
    const r = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json", "User-Agent": "FreshLien-Webhooks/1" }, body: JSON.stringify(body), signal: AbortSignal.timeout(5000) });
    return r.ok ? null : `HTTP ${r.status}`;
  } catch (e) {
    return (e as Error).message.slice(0, 200);
  }
}

export type ReplyEvent = {
  ownerId: string; campaignId: string; personId: string; hot: boolean; intent?: string;
  name?: string; email?: string; title?: string; company?: string; text?: string;
};

/** Sends the reply to the owner's Slack and webhook, if connected. Never throws. */
export async function notifyReply(e: ReplyEvent, opts: { test?: boolean; only?: IntegrationKind } = {}) {
  const db = supabaseAdmin();
  if (!db) return;
  const rows = (await listIntegrations(e.ownerId)).filter((r) => r.enabled && (r.kind === "slack" || r.kind === "webhook") && (!opts.only || r.kind === opts.only));
  if (!rows.length) return;
  const open = opts.test ? true : await canOpenReply(e.ownerId, e.campaignId, e.personId).catch(() => false);
  const who = open ? [e.name, e.title && e.company ? `${e.title} at ${e.company}` : e.company].filter(Boolean).join(", ") : "Someone";
  const site = process.env.NEXT_PUBLIC_SITE_URL ?? "";
  const label = e.hot ? "is interested" : "replied";

  await Promise.all(rows.map(async (r) => {
    const url = r.config.url;
    if (!url) return;
    const err = r.kind === "slack"
      ? await post(url, {
          text: `${who} ${label}${open && e.text ? `: "${e.text.slice(0, 280)}"` : "."}${open ? "" : " Open FreshLien to read it."}${site ? ` ${site}/app/inbox` : ""}`,
        })
      : await post(url, {
          event: e.hot ? "lead.interested" : "reply.received",
          test: Boolean(opts.test),
          campaign_id: e.campaignId,
          intent: e.intent ?? null,
          person: open ? { name: e.name ?? null, email: e.email ?? null, title: e.title ?? null, company: e.company ?? null } : null,
          text: open ? (e.text ?? null) : null,
          locked: !open,
          at: new Date().toISOString(),
        });
    await db.from("integrations").update(err ? { last_error: err } : { last_ok_at: new Date().toISOString(), last_error: null }).eq("owner_id", e.ownerId).eq("kind", r.kind);
  }));
}

/**
 * Emails the team when a client needs something from them (a campaign to set up, a plan request).
 * Uses the same form-to-email service as demo requests, and Slack when it's set. Replying to the
 * email writes to the client. Never throws, never blocks for long.
 */
export async function alertAdmin(title: string, all: Record<string, string> = {}, { path = "/app/admin", replyTo = "" } = {}) {
  const detail = Object.fromEntries(Object.entries(all).filter(([, v]) => v.trim()));
  const site = (process.env.NEXT_PUBLIC_SITE_URL ?? "").replace(/\/$/, "");
  const slack = process.env.FRESHLIEN_OPS_SLACK_WEBHOOK;
  const jobs: Promise<unknown>[] = [];
  if (slack) jobs.push(post(slack, { text: `${title}\n${Object.entries(detail).map(([k, v]) => `• ${k}: ${v}`).join("\n")}\n${site}${path}` }));
  // Only the live site writes to the real inbox; previews and local runs stay quiet.
  if (process.env.VERCEL_ENV === "production" && site) {
    jobs.push(fetch(`https://formsubmit.co/ajax/${BOOKING.hostEmail}`, {
      method: "POST", signal: AbortSignal.timeout(6000),
      headers: { "Content-Type": "application/json", Accept: "application/json", Origin: site, Referer: `${site}/` },
      body: JSON.stringify({ _subject: `FreshLien: ${title}`, _template: "table", _captcha: "false", ...(replyTo ? { _replyto: replyTo } : {}), ...detail, "Open it": `${site}${path}` }),
    }).then(async (r) => { if (!r.ok) console.error("[alert] email not sent", r.status, (await r.text()).slice(0, 200)); }));
  }
  await Promise.all(jobs.map((j) => j.catch((e) => console.error("[alert]", (e as Error).message))));
}

/**
 * Tells the FreshLien team when a launch or sending step needs a human, the moment it happens
 * (Slack incoming webhook in FRESHLIEN_OPS_SLACK_WEBHOOK). Never shown to customers; never throws.
 */
export async function alertOps(title: string, detail: Record<string, unknown> = {}) {
  console.error(`[ops] ${title}`, detail);
  const url = process.env.FRESHLIEN_OPS_SLACK_WEBHOOK;
  if (!url) return;
  const lines = Object.entries(detail).map(([k, v]) => `• ${k}: ${String(v).slice(0, 300)}`).join("\n");
  await post(url, { text: `:rotating_light: ${title}${lines ? `\n${lines}` : ""}` }).catch(() => {});
}
