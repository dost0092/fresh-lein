import { isBlockedEmail } from "@/lib/blocked";
import { blockedResponse } from "@/lib/siteBlock";
import { supabaseAdmin } from "@/lib/supabase/server";
import { BUCKET, notifyRoomView } from "@/lib/roomsServer";

// The public side of a room link. Everything is checked against the link's token; visitors
// never touch the tables directly.

type Ctx = { params: Promise<{ token: string }> };

async function linkFor(token: string) {
  const db = supabaseAdmin();
  if (!db || !/^[\w-]{8,40}$/.test(token)) return null;
  const { data: link } = await db.from("room_links").select("id, room_id, owner_id, label, require_email, allow_download, active").eq("token", token).maybeSingle();
  if (!link || !link.active) return null;
  const { data: room } = await db.from("rooms").select("id, name, summary, kind").eq("id", link.room_id).maybeSingle();
  return room ? { db, link, room } : null;
}

async function visitFor(db: NonNullable<ReturnType<typeof supabaseAdmin>>, linkId: string, visitId: string) {
  if (!/^[0-9a-f-]{36}$/.test(visitId)) return null;
  const { data } = await db.from("room_visits").select("id, room_id").eq("id", visitId).eq("link_id", linkId).maybeSingle();
  return data;
}

async function contents(db: NonNullable<ReturnType<typeof supabaseAdmin>>, roomId: string) {
  const { data } = await db.from("room_items").select("id, folder, name, kind, mime, size, deck, updated_at").eq("room_id", roomId).eq("visible", true).or("uploaded.eq.true,kind.eq.deck").order("created_at");
  return data ?? [];
}

const device = (ua: string) => `${/mobile|iphone|android/i.test(ua) ? "Mobile" : "Desktop"} · ${/edg\//i.test(ua) ? "Edge" : /chrome/i.test(ua) ? "Chrome" : /safari/i.test(ua) ? "Safari" : /firefox/i.test(ua) ? "Firefox" : "Browser"}`;

/** What the gate needs: the room's name, and whether to ask for an email. */
export async function GET(req: Request, { params }: Ctx) {
  const { token } = await params;
  const l = await linkFor(token);
  if (!l) return Response.json({ error: "This link is no longer active." }, { status: 404 });
  const visit = new URL(req.url).searchParams.get("visit") ?? "";
  const v = visit ? await visitFor(l.db, l.link.id, visit) : null;
  return Response.json({
    data: {
      room: { name: l.room.name, summary: l.room.summary, kind: l.room.kind },
      requireEmail: l.link.require_email, allowDownload: l.link.allow_download,
      items: v ? await contents(l.db, l.room.id) : null,
    },
  });
}

type Body = { op?: string; visit?: string; email?: string; name?: string; item?: string; view?: string; seconds?: number; page?: number };

export async function POST(req: Request, { params }: Ctx) {
  const { token } = await params;
  const l = await linkFor(token);
  if (!l) return Response.json({ error: "This link is no longer active." }, { status: 404 });
  const b = (await req.json().catch(() => ({}))) as Body;
  const now = new Date().toISOString();

  if (b.op === "enter") {
    const email = (b.email ?? "").trim().toLowerCase().slice(0, 160);
    const name = (b.name ?? "").trim().slice(0, 80);
    if (isBlockedEmail(email)) return blockedResponse(req, "data room");
    if (l.link.require_email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return Response.json({ error: "Enter a valid work email." }, { status: 400 });
    const { data: visit, error } = await l.db.from("room_visits").insert({
      link_id: l.link.id, room_id: l.room.id, owner_id: l.link.owner_id, email, name, device: device(req.headers.get("user-agent") ?? ""),
    }).select("id").single();
    if (error) return Response.json({ error: "Couldn't open the room. Try again." }, { status: 500 });
    void notifyRoomView(l.link.owner_id, name || email || "Someone", l.link.label, l.room.name);
    return Response.json({ data: { visit: visit.id, items: await contents(l.db, l.room.id) } });
  }

  const v = await visitFor(l.db, l.link.id, b.visit ?? "");
  if (!v) return Response.json({ error: "Open the room again." }, { status: 401 });

  if (b.op === "open") {
    const { data: it } = await l.db.from("room_items").select("id, kind, storage_path, name").eq("id", b.item ?? "").eq("room_id", l.room.id).eq("visible", true).maybeSingle();
    if (!it) return Response.json({ error: "File not found." }, { status: 404 });
    const { data: view } = await l.db.from("room_item_views").insert({ visit_id: v.id, item_id: it.id, room_id: l.room.id }).select("id").single();
    let url = "";
    if (it.kind === "file" && it.storage_path) {
      const { data } = await l.db.storage.from(BUCKET).createSignedUrl(it.storage_path, 900, l.link.allow_download ? { download: it.name } : undefined);
      url = data?.signedUrl ?? "";
    }
    return Response.json({ data: { view: view?.id ?? "", url } });
  }

  // A heartbeat from an open file or slide: adds a few seconds to the visit and the view.
  if (b.op === "beat") {
    const secs = Math.max(0, Math.min(30, Math.round(Number(b.seconds ?? 0))));
    const viewId = typeof b.view === "string" && /^[0-9a-f-]{36}$/.test(b.view) ? b.view : "";
    const { data: visit } = await l.db.from("room_visits").select("seconds").eq("id", v.id).single();
    await l.db.from("room_visits").update({ seconds: (visit?.seconds ?? 0) + secs, last_seen_at: now }).eq("id", v.id);
    if (viewId) {
      const { data: view } = await l.db.from("room_item_views").select("seconds, pages").eq("id", viewId).eq("visit_id", v.id).maybeSingle();
      if (view) {
        const pages = { ...(view.pages ?? {}) } as Record<string, number>;
        if (typeof b.page === "number" && b.page >= 0 && b.page < 100) pages[String(b.page)] = (pages[String(b.page)] ?? 0) + secs;
        await l.db.from("room_item_views").update({ seconds: view.seconds + secs, pages, last_seen_at: now }).eq("id", viewId);
      }
    }
    return Response.json({ ok: true });
  }

  return Response.json({ error: "Unknown action." }, { status: 400 });
}
