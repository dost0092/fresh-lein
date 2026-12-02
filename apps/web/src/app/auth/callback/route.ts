import { NextResponse } from "next/server";
import { supabaseServer } from "@/lib/supabase/server";

// Where confirmation and sign-in links land: trade the code for a session, then go on.
export async function GET(req: Request) {
  const url = new URL(req.url);
  const code = url.searchParams.get("code");
  const next = url.searchParams.get("next") ?? "/app/welcome";
  const safeNext = next.startsWith("/") && !next.startsWith("//") ? next : "/app";
  const db = await supabaseServer();
  if (db && code) {
    const { error } = await db.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(new URL(safeNext, url.origin));
  }
  return NextResponse.redirect(new URL("/login?error=link", url.origin));
}
