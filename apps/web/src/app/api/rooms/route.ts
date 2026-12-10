import { FOLDERS, type RoomKind } from "@/lib/rooms";
import { owner } from "@/lib/roomsServer";

/** Your rooms, newest first, with counts. */
export async function GET() {
  const o = await owner();
  if (!o) return Response.json({ data: [], connected: false });
  const { data: rooms, error } = await o.db.from("rooms").select("id, name, summary, kind, created_at, updated_at").eq("owner_id", o.uid).order("updated_at", { ascending: false });
  if (error) return Response.json({ data: [], error: "Data Rooms need migration 005. Run supabase/setup.sql." }, { status: 200 });
  const ids = (rooms ?? []).map((r) => r.id);
  const [items, links, visits] = ids.length ? await Promise.all([
    o.db.from("room_items").select("room_id").in("room_id", ids).or("uploaded.eq.true,kind.eq.deck"),
    o.db.from("room_links").select("room_id").in("room_id", ids),
    o.db.from("room_visits").select("room_id").in("room_id", ids),
  ]) : [{ data: [] }, { data: [] }, { data: [] }];
  const count = (rows: { room_id: string }[] | null, id: string) => (rows ?? []).filter((r) => r.room_id === id).length;
  return Response.json({
    data: (rooms ?? []).map((r) => ({ ...r, files: count(items.data, r.id), links: count(links.data, r.id), visits: count(visits.data, r.id) })),
    connected: true,
    folders: FOLDERS,
  });
}

/** Create a room: { name, kind, summary }. */
export async function POST(req: Request) {
  const o = await owner();
  if (!o) return Response.json({ error: "Sign in to create a data room." }, { status: 401 });
  const b = (await req.json().catch(() => ({}))) as { name?: string; kind?: RoomKind; summary?: string };
  const name = (b.name ?? "").trim().slice(0, 80);
  if (!name) return Response.json({ error: "Give the room a name." }, { status: 400 });
  const kind: RoomKind = b.kind && b.kind in FOLDERS ? b.kind : "raise";
  const { data, error } = await o.db.from("rooms").insert({ owner_id: o.uid, name, kind, summary: (b.summary ?? "").slice(0, 200) }).select("id").single();
  if (error) return Response.json({ error: "Couldn't create the room. Has migration 005 been run?" }, { status: 500 });
  return Response.json({ data: { id: data.id } });
}
