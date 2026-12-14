// Email domains that may not use FreshLien. Checked at sign-in, on every page and API request,
// and in the database itself (supabase/migrations/007_blocked_domains.sql), so an account on one
// of these domains can't be created, can't sign in, and an existing session stops working.
// Subdomains count too: anyone@mail.litehaus.co is blocked like anyone@litehaus.co.
// More can be added without a deploy of code: FRESHLIEN_BLOCKED_DOMAINS="a.com,b.io".

const BUILT_IN = ["litehaus.co"];

function list(): string[] {
  const extra = (process.env.FRESHLIEN_BLOCKED_DOMAINS ?? "").split(",").map((d) => d.trim().toLowerCase()).filter(Boolean);
  return [...BUILT_IN, ...extra];
}

export function isBlockedEmail(email: string | null | undefined): boolean {
  const domain = String(email ?? "").trim().toLowerCase().split("@")[1]?.replace(/\.$/, "");
  if (!domain) return false;
  return list().some((d) => domain === d || domain.endsWith(`.${d}`));
}

/** What a blocked person is told. Plain, no detail about why. */
export const BLOCKED_MESSAGE = "This email can't be used with FreshLien.";

/** Browser side: tell the server, then reload so the closed page shows straight away. */
export async function closeSiteNow(email: string, where: string): Promise<void> {
  await fetch("/api/blocked", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, where }) }).catch(() => {});
  window.location.reload();
}
