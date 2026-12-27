import { NextResponse } from "next/server";
import { supabaseServer } from "@/lib/supabase/server";

export async function POST(req: Request) {
  const db = await supabaseServer();
  // One device unless they ask for all of them. Without a scope this would end every session.
  const everywhere = (await req.formData().catch(() => null))?.get("scope") === "everywhere";
  await db?.auth.signOut({ scope: everywhere ? "global" : "local" });
  return NextResponse.redirect(new URL("/login", req.url), { status: 303 });
}
