import "server-only";

import { randomBytes } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import { currentUser, supabaseAdmin } from "@/lib/supabase/server";
import { listIntegrations } from "@/lib/notify";
import type { RoomFull } from "@/lib/rooms";

export const BUCKET = "rooms";

/** The signed-in owner and the service-role client, or null. */
export async function owner(): Promise<{ uid: string; db: SupabaseClient } | null> {
  const { user } = await currentUser();
  const db = supabaseAdmin();
  return user && db ? { uid: user.id, db } : null;
}

export const newToken = () => randomBytes(12).toString("base64url");

export async function loadRoom(db: SupabaseClient, uid: string, id: string): Promise<RoomFull | null> {
  const { data: room } = await db.from("rooms").select("id, name, summary, kind, created_at, updated_at").eq("id", id).eq("owner_id", uid).maybeSingle();
  if (!room) return null;
  const [items, links, visits, views] = await Promise.all([
    db.from("room_items").select("id, folder, name, kind, mime, size, visible, uploaded, deck, created_at, updated_at").eq("room_id", id).order("created_at"),
    db.from("room_links").select("id, label, token, require_email, allow_download, active, created_at").eq("room_id", id).order("created_at", { ascending: false }),
    db.from("room_visits").select("id, link_id, email, name, device, seconds, created_at, last_seen_at").eq("room_id", id).order("last_seen_at", { ascending: false }).limit(500),
    db.from("room_item_views").select("visit_id, item_id, seconds, pages, last_seen_at").eq("room_id", id).limit(5000),
  ]);
  const byVisit = new Map<string, RoomFull["visits"][number]["views"]>();
  for (const v of views.data ?? []) {
    const list = byVisit.get(v.visit_id) ?? [];
    list.push({ item_id: v.item_id, seconds: v.seconds, pages: v.pages ?? {}, last_seen_at: v.last_seen_at });
    byVisit.set(v.visit_id, list);
  }
  return {
    ...room,
    items: (items.data ?? []).filter((i) => i.kind === "deck" || i.uploaded),
    links: links.data ?? [],
    visits: (visits.data ?? []).map((v) => ({ ...v, views: byVisit.get(v.id) ?? [] })),
  } as RoomFull;
}

/** Tells the owner's Slack that someone opened their room. Never throws. */
export async function notifyRoomView(ownerId: string, who: string, label: string, room: string) {
  try {
    const rows = (await listIntegrations(ownerId)).filter((r) => r.enabled && r.kind === "slack" && r.config.url);
    const site = process.env.NEXT_PUBLIC_SITE_URL ?? "";
    await Promise.all(rows.map((r) => fetch(r.config.url!, {
      method: "POST", headers: { "Content-Type": "application/json" }, signal: AbortSignal.timeout(5000),
      body: JSON.stringify({ text: `${who} opened your data room "${room}" (link: ${label}).${site ? ` ${site}/app/room` : ""}` }),
    }).catch(() => null)));
  } catch { /* alerts are best-effort */ }
}
