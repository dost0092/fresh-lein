import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AccessRequest } from "@/components/auth/AccessRequest";
import { AuthShell } from "@/components/auth/AuthShell";
import { supabaseServer } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "You're on the list", robots: { index: false } };
export const dynamic = "force-dynamic";

// Where a signed-in account waits until it's approved. The middleware sends approved accounts
// on to the app and signed-out visitors to the login page, so only waiting accounts land here.
export default async function AccessPage() {
  const db = await supabaseServer();
  const { data } = (await db?.auth.getClaims()) ?? { data: null };
  const c = data?.claims;
  if (!c?.sub) redirect("/login");
  const meta = (c.user_metadata ?? {}) as Record<string, unknown>;
  const name = String(meta.full_name ?? meta.name ?? "").trim();
  return (
    <AuthShell goal="">
      <AccessRequest email={String(c.email ?? "")} name={name} />
    </AuthShell>
  );
}
