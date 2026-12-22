import { friendlyError, hasClaude, runStructured } from "@/lib/claude";
import { OUTLINES, deckFromAnswers, type Deck } from "@/lib/rooms";
import { BUCKET, loadRoom, newToken, owner } from "@/lib/roomsServer";

type Ctx = { params: Promise<{ id: string }> };
const MAX_FILE = 50 * 1024 * 1024;

export async function GET(_req: Request, { params }: Ctx) {
  const { id } = await params;
  const o = await owner();
  if (!o) return Response.json({ error: "Sign in first." }, { status: 401 });
  const room = await loadRoom(o.db, o.uid, id);
  if (!room) return Response.json({ error: "Room not found." }, { status: 404 });
  return Response.json({ data: room });
}

export async function PATCH(req: Request, { params }: Ctx) {
  const { id } = await params;
  const o = await owner();
  if (!o) return Response.json({ error: "Sign in first." }, { status: 401 });
  const b = (await req.json().catch(() => ({}))) as { name?: string; summary?: string };
  const patch: Record<string, string> = { updated_at: new Date().toISOString() };
  if (typeof b.name === "string" && b.name.trim()) patch.name = b.name.trim().slice(0, 80);
  if (typeof b.summary === "string") patch.summary = b.summary.slice(0, 200);
  await o.db.from("rooms").update(patch).eq("id", id).eq("owner_id", o.uid);
  return Response.json({ data: await loadRoom(o.db, o.uid, id) });
}

export async function DELETE(_req: Request, { params }: Ctx) {
  const { id } = await params;
  const o = await owner();
  if (!o) return Response.json({ error: "Sign in first." }, { status: 401 });
  const { data: files } = await o.db.from("room_items").select("storage_path").eq("room_id", id).eq("owner_id", o.uid);
  const paths = (files ?? []).map((f) => f.storage_path).filter(Boolean) as string[];
  if (paths.length) await o.db.storage.from(BUCKET).remove(paths);
  await o.db.from("rooms").delete().eq("id", id).eq("owner_id", o.uid);
  return Response.json({ ok: true });
}

type Body = {
  op?: string; itemId?: string; linkId?: string; name?: string; folder?: string; mime?: string; size?: number;
  visible?: boolean; deck?: Deck; label?: string; requireEmail?: boolean; allowDownload?: boolean; active?: boolean;
  template?: Deck["template"]; company?: string; tagline?: string; answers?: Record<string, string>;
};

/** Everything else, by op: files, decks, links. */
export async function POST(req: Request, { params }: Ctx) {
  const { id } = await params;
  const o = await owner();
  if (!o) return Response.json({ error: "Sign in first." }, { status: 401 });
  const { data: room } = await o.db.from("rooms").select("id, name, kind").eq("id", id).eq("owner_id", o.uid).maybeSingle();
  if (!room) return Response.json({ error: "Room not found." }, { status: 404 });
  const b = (await req.json().catch(() => ({}))) as Body;
  const now = new Date().toISOString();
  const touch = () => o.db.from("rooms").update({ updated_at: now }).eq("id", id);
  const item = (itemId?: string) => o.db.from("room_items").select("id, storage_path, name, kind").eq("id", itemId ?? "").eq("room_id", id).maybeSingle();

  switch (b.op) {
    // 1) Ask for an upload slot; the browser uploads straight to storage; 2) confirm it.
    case "add-file": {
      const name = (b.name ?? "").trim().slice(0, 160);
      const size = Number(b.size ?? 0);
      if (!name) return Response.json({ error: "The file needs a name." }, { status: 400 });
      if (size > MAX_FILE) return Response.json({ error: "Files can be up to 50 MB." }, { status: 400 });
      const path = `${o.uid}/${id}/${crypto.randomUUID()}-${name.replace(/[^\w.\-]+/g, "_")}`;
      const { data: row, error } = await o.db.from("room_items").insert({
        room_id: id, owner_id: o.uid, folder: (b.folder ?? "Pitch materials").slice(0, 60), name, kind: "file", mime: (b.mime ?? "").slice(0, 120), size, storage_path: path,
      }).select("id").single();
      if (error) return Response.json({ error: "Couldn't add the file." }, { status: 500 });
      const { data: slot, error: e2 } = await o.db.storage.from(BUCKET).createSignedUploadUrl(path);
      if (e2 || !slot) return Response.json({ error: "Storage isn't ready. Run migration 005 to create the rooms bucket." }, { status: 500 });
      return Response.json({ data: { id: row.id, upload: slot.signedUrl } });
    }
    case "confirm-file": {
      await o.db.from("room_items").update({ uploaded: true, updated_at: now }).eq("id", b.itemId ?? "").eq("room_id", id);
      await touch();
      break;
    }
    case "update-item": {
      const patch: Record<string, unknown> = { updated_at: now };
      if (typeof b.visible === "boolean") patch.visible = b.visible;
      if (typeof b.folder === "string" && b.folder.trim()) patch.folder = b.folder.trim().slice(0, 60);
      if (typeof b.name === "string" && b.name.trim()) patch.name = b.name.trim().slice(0, 160);
      if (b.deck) patch.deck = b.deck;
      await o.db.from("room_items").update(patch).eq("id", b.itemId ?? "").eq("room_id", id);
      await touch();
      break;
    }
    case "delete-item": {
      const { data: it } = await item(b.itemId);
      if (it?.storage_path) await o.db.storage.from(BUCKET).remove([it.storage_path]);
      await o.db.from("room_items").delete().eq("id", b.itemId ?? "").eq("room_id", id);
      await touch();
      break;
    }
    case "open-item": {
      const { data: it } = await item(b.itemId);
      if (!it?.storage_path) return Response.json({ error: "File not found." }, { status: 404 });
      const { data } = await o.db.storage.from(BUCKET).createSignedUrl(it.storage_path, 600);
      return Response.json({ data: { url: data?.signedUrl ?? "" } });
    }
    // Decks: draft from answers (with the AI when it's connected), then save as a room item.
    case "draft-deck": {
      const template = b.template === "voice" ? "voice" : b.template === "property" ? "property" : "investor";
      const answers = b.answers ?? {};
      const base = deckFromAnswers(template, b.company ?? "", b.tagline ?? "", answers);
      if (!hasClaude()) return Response.json({ data: base, ai: false });
      try {
        const out = await runStructured<{ slides: { kind: string; title: string; lines: string[]; stats: { value: string; label: string }[] }[] }>({
          system: "Write a presentation that follows the supplied template for a busy prospect. For voice demos explain caller requests and staff handoff. Do not invent features. Plain words, specific numbers, no hype, no buzzwords, no emojis. Use only facts the user gave; never invent numbers, customers or names. If a slide has no facts, return a short placeholder line in square brackets telling the user what to add.",
          content: [{ type: "text", text: `Template: ${template}\nCompany or property: ${b.company}\nOne line: ${b.tagline}\n\nAnswers by slide:\n${OUTLINES[template].map((x) => `- ${x.kind} (${x.title}): ${answers[x.kind] ?? ""}`).join("\n")}\n\nWrite one slide per outline entry, same order and kinds. Each slide: a headline title that states the point (max 9 words), 2-4 short lines (max 14 words each), and 0-3 stats (value + short label) only where the user gave numbers.` }],
          submit: {
            name: "submit_deck", description: "The finished slides.", strict: true,
            input_schema: {
              type: "object", additionalProperties: false, required: ["slides"],
              properties: {
                slides: {
                  type: "array",
                  items: {
                    type: "object", additionalProperties: false, required: ["kind", "title", "lines", "stats"],
                    properties: {
                      kind: { type: "string", enum: OUTLINES[template].map((x) => x.kind) },
                      title: { type: "string" },
                      lines: { type: "array", items: { type: "string" } },
                      stats: { type: "array", items: { type: "object", additionalProperties: false, required: ["value", "label"], properties: { value: { type: "string" }, label: { type: "string" } } } },
                    },
                  },
                },
              },
            },
          },
          effort: "low", maxSteps: 2,
        });
        const slides = base.slides.map((s) => {
          const ai = out.slides.find((x) => x.kind === s.kind);
          if (!ai) return s;
          return s.kind === "cover" ? { ...s, lines: ai.lines.slice(0, 1).length ? ai.lines.slice(0, 1) : s.lines } : { ...s, title: ai.title || s.title, lines: ai.lines.slice(0, 4), stats: ai.stats.slice(0, 3) };
        });
        return Response.json({ data: { ...base, slides }, ai: true });
      } catch (e) {
        return Response.json({ data: base, ai: false, warning: friendlyError(e) });
      }
    }
    case "save-deck": {
      if (!b.deck) return Response.json({ error: "Nothing to save." }, { status: 400 });
      const name = (b.name ?? `${b.deck.company} deck`).slice(0, 160);
      if (b.itemId) {
        await o.db.from("room_items").update({ deck: b.deck, name, updated_at: now }).eq("id", b.itemId).eq("room_id", id);
        await touch();
        return Response.json({ data: { id: b.itemId } });
      }
      const { data: row, error } = await o.db.from("room_items").insert({
        room_id: id, owner_id: o.uid, folder: (b.folder ?? (room.kind === "property" ? "Offering" : "Pitch materials")).slice(0, 60), name, kind: "deck", mime: "application/x-freshlien-deck", deck: b.deck, uploaded: true,
      }).select("id").single();
      if (error) return Response.json({ error: "Couldn't save the deck." }, { status: 500 });
      await touch();
      return Response.json({ data: { id: row.id } });
    }
    case "create-link": {
      const label = (b.label ?? "").trim().slice(0, 80);
      if (!label) return Response.json({ error: "Say who the link is for." }, { status: 400 });
      const { error } = await o.db.from("room_links").insert({
        room_id: id, owner_id: o.uid, label, token: newToken(), require_email: b.requireEmail !== false, allow_download: Boolean(b.allowDownload),
      });
      if (error) return Response.json({ error: "Couldn't create the link." }, { status: 500 });
      break;
    }
    case "update-link": {
      const patch: Record<string, boolean | string> = {};
      if (typeof b.label === "string" && b.label.trim()) patch.label = b.label.trim().slice(0, 80);
      if (typeof b.active === "boolean") patch.active = b.active;
      if (typeof b.requireEmail === "boolean") patch.require_email = b.requireEmail;
      if (typeof b.allowDownload === "boolean") patch.allow_download = b.allowDownload;
      await o.db.from("room_links").update(patch).eq("id", b.linkId ?? "").eq("room_id", id);
      break;
    }
    case "delete-link": {
      const { error } = await o.db.from("room_links").delete().eq("id", b.linkId ?? "").eq("room_id", id);
      if (error) return Response.json({ error: "Couldn't delete the link." }, { status: 500 });
      break;
    }
    default:
      return Response.json({ error: "Unknown action." }, { status: 400 });
  }
  return Response.json({ data: await loadRoom(o.db, o.uid, id) });
}
